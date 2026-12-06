# เปิดระบบบัญชีออนไลน์ (Supabase)

ผู้ใช้ต้องทำเองในบัญชีของตัวเอง (สร้างโปรเจกต์ ตั้งค่าล็อกอิน) แล้วนำ 2 ค่ามาใส่ใน `config.js`

1. สมัคร https://supabase.com แล้วสร้างโปรเจกต์ (แนะนำภูมิภาค Singapore)
2. SQL Editor > วางไฟล์ `schema.sql` > Run
3. Project Settings > API: คัดลอก **Project URL** กับ **anon public key** ใส่ `supabaseUrl` และ `supabaseAnonKey` ใน `config.js` (ห้ามใช้ service_role key)
4. Authentication > URL Configuration: ตั้ง Site URL เป็น `https://norapoltee1-design.github.io/cd-trip-7k3q/` (ลิงก์ในอีเมลยืนยันจะกลับมาที่แอป)
5. Authentication > Providers: เปิด Email (เปิด "Confirm email" ไว้ได้)
6. (ภายหลัง) Google: ตั้ง OAuth client ที่ Google Cloud แล้วใส่ใน Providers > Google · Apple: ต้องมีบัญชี Apple Developer แล้วตั้ง Sign in with Apple ใน Providers > Apple จากนั้นใส่ `oauth: ["google","apple"]` ใน `config.js` (ใช้ได้บนเว็บก่อน แอปมือถือต้องเพิ่ม deep link อีกขั้น)
7. ก่อนขายจริง: ย้ายไปแพ็กเกจ Pro, ตั้ง SMTP ของตัวเอง (อีเมลยืนยันของ Supabase มีโควตาจำกัด), เปิดการสำรองข้อมูล

ต้นทุนโดยประมาณ (ตรวจราคาล่าสุดที่ supabase.com/pricing): ฟรี = ผู้ใช้ 50,000 MAU, ฐานข้อมูล 500 MB, โปรเจกต์ถูกพักหากไม่มีการใช้งาน 1 สัปดาห์ · Pro = $25/เดือน