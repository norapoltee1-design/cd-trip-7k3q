-- Wanla: คิว AI ของสมาชิก (ประมวลผลบนคอมแอดมิน ไม่ใช้ API แบบเสียเงิน)
--   kind 'clip' = สมาชิกอัปคลิป → อ่านเสียง+ภาพ → รายชื่อสถานที่ → ลบคลิปทันที
--   kind 'text' = สมาชิกวางข้อความรีวิว → ดึงชื่อสถานที่ → ลบข้อความทิ้ง (body = null)
-- วิธีใช้: Supabase Dashboard > SQL Editor > วางทั้งไฟล์แล้วกด Run (รันซ้ำได้) · ต้องรัน ai.sql มาก่อน
-- ตัวประมวลผล: tools/clip-reader/worker.py บนคอมแอดมิน (ใช้ service_role key ใน .env ของคอมนั้นเท่านั้น)

-- 1) ที่เก็บคลิปชั่วคราว (private) จำกัด 50MB/ไฟล์ เฉพาะวิดีโอ
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clips', 'clips', false, 52428800, array['video/mp4','video/quicktime','video/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- สมาชิกอัปโหลด/ลบได้เฉพาะโฟลเดอร์ของตัวเอง: clips/<user_id>/<ไฟล์>
drop policy if exists "clips own insert" on storage.objects;
drop policy if exists "clips own delete" on storage.objects;
create policy "clips own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "clips own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);

-- 2) ตารางงาน
create table if not exists public.clip_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'clip',
  path text,                                  -- clip: <user_id>/<ชื่อไฟล์> ใน bucket clips
  body text,                                  -- text: ข้อความที่วาง (ล้างเป็น null เมื่อเสร็จ)
  status text not null default 'queued' check (status in ('queued','processing','done','error')),
  result jsonb,                               -- {"city","cityZh","places":[{zh,en,source,tag,known}]}
  error text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);
-- อัปเกรดตารางเวอร์ชันแรก (มีแต่ clip)
alter table public.clip_jobs add column if not exists kind text not null default 'clip';
alter table public.clip_jobs add column if not exists body text;
alter table public.clip_jobs alter column path drop not null;
alter table public.clip_jobs drop constraint if exists clip_jobs_kind_check;
alter table public.clip_jobs add constraint clip_jobs_kind_check check (kind in ('clip','text'));
alter table public.clip_jobs drop constraint if exists clip_jobs_payload_check;
alter table public.clip_jobs add constraint clip_jobs_payload_check check (
  (kind = 'clip' and path is not null) or (kind = 'text' and (body is not null or status in ('done','error'))));

create index if not exists clip_jobs_queue on public.clip_jobs (status, created_at);
alter table public.clip_jobs enable row level security;
revoke all on public.clip_jobs from anon, authenticated;
grant select, delete on public.clip_jobs to authenticated;
drop policy if exists "own select" on public.clip_jobs;
drop policy if exists "own delete" on public.clip_jobs;
create policy "own select" on public.clip_jobs for select to authenticated using (auth.uid() = user_id);
create policy "own delete" on public.clip_jobs for delete to authenticated using (auth.uid() = user_id);

-- 3) ตัวช่วยร่วม: ตรวจล็อกอิน + งานค้าง ≤ 3 + โควตาต่อ kind แล้วนับ 1 ครั้ง
create or replace function public._ai_job_take(p_kind text, p_day_limit int, p_month_limit int)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'Asia/Bangkok')::date;
        used_day int; used_month int;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if (select count(*) from clip_jobs where user_id = uid and status in ('queued','processing')) >= 3 then
    raise exception 'too_many_pending' using errcode = 'P0001'; end if;
  select coalesce(sum(n) filter (where day = today), 0), coalesce(sum(n), 0) into used_day, used_month
    from ai_usage where user_id = uid and kind = p_kind and day >= date_trunc('month', today)::date;
  if used_day >= p_day_limit then raise exception 'quota_day' using errcode = 'P0001'; end if;
  if used_month >= p_month_limit then raise exception 'quota_month' using errcode = 'P0001'; end if;
  insert into ai_usage (user_id, day, kind, n) values (uid, today, p_kind, 1)
    on conflict (user_id, day, kind) do update set n = ai_usage.n + 1;
  return uid;
end; $$;
revoke all on function public._ai_job_take(text, int, int) from public, anon, authenticated;

-- 4) สมาชิกส่งคลิป (อัปไฟล์ขึ้น clips/<uid>/... ก่อน แล้วเรียกฟังก์ชันนี้)
create or replace function public.clip_submit(p_path text, p_day_limit int default 3, p_month_limit int default 30)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid; jid uuid;
begin
  if auth.uid() is null or split_part(p_path, '/', 1) <> auth.uid()::text then raise exception 'bad path'; end if;
  uid := _ai_job_take('clip', p_day_limit, p_month_limit);
  insert into clip_jobs (user_id, kind, path) values (uid, 'clip', p_path) returning id into jid;
  return jid;
end; $$;
revoke all on function public.clip_submit(text, int, int) from public, anon;
grant execute on function public.clip_submit(text, int, int) to authenticated;

-- 5) สมาชิกส่งข้อความรีวิวที่วางเอง (4–6000 ตัวอักษร)
create or replace function public.text_submit(p_text text, p_day_limit int default 10, p_month_limit int default 60)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid; jid uuid; t text := btrim(coalesce(p_text, ''));
begin
  if char_length(t) < 4 or char_length(t) > 6000 then raise exception 'bad_text' using errcode = 'P0001'; end if;
  uid := _ai_job_take('text', p_day_limit, p_month_limit);
  insert into clip_jobs (user_id, kind, body) values (uid, 'text', t) returning id into jid;
  return jid;
end; $$;
revoke all on function public.text_submit(text, int, int) from public, anon;
grant execute on function public.text_submit(text, int, int) to authenticated;

-- 6) สำหรับคอมแอดมินเท่านั้น (service_role): หยิบงานถัดไปแบบไม่ชนกัน (งานค้าง processing เกิน 30 นาทีหยิบใหม่)
create or replace function public.clip_claim()
returns setof public.clip_jobs language sql security definer set search_path = public as $$
  update clip_jobs set status = 'processing', started_at = now()
   where id = (select id from clip_jobs
                where status = 'queued' or (status = 'processing' and started_at < now() - interval '30 minutes')
                order by created_at limit 1 for update skip locked)
  returning *;
$$;
revoke all on function public.clip_claim() from public, anon, authenticated;
grant execute on function public.clip_claim() to service_role;
