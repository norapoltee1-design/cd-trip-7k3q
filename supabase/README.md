# เปิดระบบบัญชีออนไลน์ (Supabase)

ผู้ใช้ต้องทำเองในบัญชีของตัวเอง (สร้างโปรเจกต์ ตั้งค่าล็อกอิน) แล้วนำ 2 ค่ามาใส่ใน `config.js`

1. สมัคร https://supabase.com แล้วสร้างโปรเจกต์ (แนะนำภูมิภาค Singapore)
2. SQL Editor > วางไฟล์ `schema.sql` > Run
3. Project Settings > API: คัดลอก **Project URL** กับ **anon public key** ใส่ `supabaseUrl` และ `supabaseAnonKey` ใน `config.js` (ห้ามใช้ service_role key)
4. Authentication > URL Configuration: ตั้ง Site URL เป็น `https://norapoltee1-design.github.io/cd-trip-7k3q/` (ลิงก์ในอีเมลยืนยันจะกลับมาที่แอป)
5. Authentication > Providers: เปิด Email (เปิด "Confirm email" ไว้ได้)
6. (ภายหลัง) Google: ตั้ง OAuth client ที่ Google Cloud แล้วใส่ใน Providers > Google · Apple: ต้องมีบัญชี Apple Developer แล้วตั้ง Sign in with Apple ใน Providers > Apple จากนั้นใส่ `oauth: ["google","apple"]` ใน `config.js` (ใช้ได้บนเว็บก่อน แอปมือถือต้องเพิ่ม deep link อีกขั้น)
7. ก่อนขายจริง: ย้ายไปแพ็กเกจ Pro, ตั้ง SMTP ของตัวเอง (อีเมลยืนยันของ Supabase มีโควตาจำกัด), เปิดการสำรองข้อมูล

## เปิดใช้ AI จริง (Claude)

แอปเรียก AI ผ่านฟังก์ชันบนเซิร์ฟเวอร์ชื่อ `ai` (โค้ดอยู่ที่ `functions/ai/index.ts`) คีย์ AI เก็บที่ Supabase เท่านั้น ไม่อยู่ในแอป ผู้ใช้ต้องทำเองทั้งหมด:

1. **สร้างคีย์ AI:** สมัคร https://platform.claude.com เติมเครดิต (เริ่ม $5–10) > API Keys > Create Key แล้วคัดลอกไว้ (อย่าส่งคีย์ให้ใคร รวมถึงในแชท)
2. **ใส่คีย์ที่ Supabase:** Dashboard > Edge Functions > Secrets > Add new secret ชื่อ `ANTHROPIC_API_KEY` ค่า = คีย์ที่คัดลอกมา > Save
3. **สร้างตารางนับโควตา:** SQL Editor > วางไฟล์ `ai.sql` > Run
4. **ติดตั้งฟังก์ชัน:** Dashboard > Edge Functions > Deploy a new function > Via Editor > ตั้งชื่อ `ai` (ตัวเล็ก) > ลบโค้ดตัวอย่าง วางโค้ดทั้งไฟล์ `functions/ai/index.ts` > Deploy
5. ลองในแอป: เข้าสู่ระบบ > แท็บทริป > ✨ AI & สมาชิก > "ให้ AI จัดแผนทริปนี้"

ค่าเสริม (ใส่เป็น Secret เพิ่มได้ ไม่ใส่ก็ได้):
- `AI_MODEL` โมเดลที่ใช้ ค่าเริ่มต้น `claude-opus-5-5` (เก่งสุด) · `claude-sonnet-5-5` ถูกลงครึ่งหนึ่ง · `claude-haiku-5-5` ถูกกว่าราว 40 เท่า แต่จัดแผนละเอียดน้อยกว่า
- `AI_PLAN_DAY` / `AI_PLAN_MONTH` จำนวนครั้งจัดแผนต่อคน ต่อวัน/เดือน (ค่าเริ่มต้น 3 / 10)
- `AI_REVIEW_DAY` / `AI_REVIEW_MONTH` จำนวนครั้งอ่านรีวิว (ค่าเริ่มต้น 10 / 30)

ค่าใช้จ่าย AI โดยประมาณ (Opus 5.5: $4 ต่อล้านโทเคนขาเข้า, $20 ขาออก · ตรวจราคาล่าสุดที่ platform.claude.com):
จัดแผน 1 ครั้ง ≈ $0.05–0.20 · อ่านรีวิว 1 ครั้ง ≈ $0.02–0.05 · สมาชิกที่ใช้ครบโควตาทั้งเดือน ≈ $2–3.5 (≈ 70–120 บาท) แต่ส่วนใหญ่ใช้น้อยกว่ามาก
ดูยอดใช้จริงได้ที่ platform.claude.com > Usage และตั้งวงเงินสูงสุดต่อเดือนที่ Settings > Limits เพื่อกันบิลบาน

หมายเหตุ: สถานะสมาชิกตอนนี้ยังเป็นแบบทดลองในเครื่อง (ยังไม่มีระบบจ่ายเงินจริง) เซิร์ฟเวอร์จึงจำกัดด้วยการล็อกอิน + โควตาต่อบัญชี เมื่อมีระบบจ่ายเงินผ่าน App Store/Google Play ค่อยเพิ่มการตรวจสมาชิกที่เซิร์ฟเวอร์

ต้นทุนโดยประมาณ (ตรวจราคาล่าสุดที่ supabase.com/pricing): ฟรี = ผู้ใช้ 50,000 MAU, ฐานข้อมูล 500 MB, โปรเจกต์ถูกพักหากไม่มีการใช้งาน 1 สัปดาห์ · Pro = $25/เดือน