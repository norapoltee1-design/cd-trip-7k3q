-- Wanla AI: นับจำนวนครั้งที่ใช้ AI ต่อบัญชี (กันค่าใช้จ่ายบานปลาย)
-- วิธีใช้: Supabase Dashboard > SQL Editor > วางทั้งไฟล์แล้วกด Run (รันซ้ำได้)
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default (now() at time zone 'Asia/Bangkok')::date,
  kind text not null,
  n int not null default 0,
  primary key (user_id, day, kind)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;   -- อ่าน/เขียนผ่านฟังก์ชันด้านล่างเท่านั้น

-- ขอใช้ AI 1 ครั้ง: ถ้ายังไม่เกินโควตาวันนี้/เดือนนี้ จะนับเพิ่มแล้วคืนจำนวนที่เหลือ ถ้าเกินจะ error
create or replace function public.ai_take(p_kind text, p_day_limit int, p_month_limit int)
returns json language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Bangkok')::date;
  used_day int; used_month int;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_kind not in ('plan', 'review') then raise exception 'bad kind'; end if;
  select coalesce(sum(n) filter (where day = today), 0), coalesce(sum(n), 0)
    into used_day, used_month
    from ai_usage where user_id = uid and kind = p_kind and day >= date_trunc('month', today)::date;
  if used_day >= p_day_limit then raise exception 'quota_day' using errcode = 'P0001'; end if;
  if used_month >= p_month_limit then raise exception 'quota_month' using errcode = 'P0001'; end if;
  insert into ai_usage (user_id, day, kind, n) values (uid, today, p_kind, 1)
    on conflict (user_id, day, kind) do update set n = ai_usage.n + 1;
  return json_build_object('day_left', p_day_limit - used_day - 1, 'month_left', p_month_limit - used_month - 1);
end; $$;

-- คืนโควตา 1 ครั้งเมื่อ AI ทำงานไม่สำเร็จ (ไม่ให้ผู้ใช้เสียสิทธิ์ฟรี)
create or replace function public.ai_refund(p_kind text)
returns void language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Bangkok')::date;
begin
  if auth.uid() is null then return; end if;
  update ai_usage set n = greatest(n - 1, 0) where user_id = auth.uid() and day = today and kind = p_kind;
end; $$;

revoke all on function public.ai_take(text, int, int) from public, anon;
revoke all on function public.ai_refund(text) from public, anon;
grant execute on function public.ai_take(text, int, int) to authenticated;
grant execute on function public.ai_refund(text) to authenticated;
