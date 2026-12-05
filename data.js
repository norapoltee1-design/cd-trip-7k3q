const enc = encodeURIComponent;
const place = id => "https://www.amap.com/place/" + id;
const markerUrl = (ll, name) => `https://uri.amap.com/marker?position=${ll[0]},${ll[1]}&name=${enc(name)}&coordinate=gaode&callnative=1`;
const navUrl = (a, b, mode) => `https://uri.amap.com/navigation?from=${a.ll[0]},${a.ll[1]},${enc(a.zh)}&to=${b.ll[0]},${b.ll[1]},${enc(b.zh)}&mode=${mode}&policy=1&coordinate=gaode&callnative=1`;
const allUrl = pts => "https://uri.amap.com/marker?markers=" + pts.map(p => `${p.ll[0]},${p.ll[1]},${enc(p.zh)}`).join("|") + "&coordinate=gaode&callnative=1";

const HOTEL_CD = { kind: "hotel", name: "鑫源酒店 · ที่พักในเมือง", zh: "成都鑫源酒店(春熙路太古里店)", ll: [104.079016, 30.653487], desc: "ใกล้ Chunxi Road / Taikoo Li", link: place("B0FFF67WC6") };
const HOTEL_BPG = { kind: "hotel", name: "Beautiful Scenery Hotel", zh: "毕棚沟 Beautiful Scenery Hotel", ll: [102.98461, 31.40999], desc: "ที่พักหน้าเขตชมวิวปี้เผิงโกว 1 คืน (2–3 ม.ค.)" };
HOTEL_BPG.link = markerUrl(HOTEL_BPG.ll, "Beautiful Scenery Hotel");

const DAYS = [
  { id: "d0", c: "#3F5FA8", label: "DAY", no: "0", short: "31 ธ.ค.", date: "พฤหัส 31 ธ.ค.", title: "บินเข้าเฉิงตู",
    sum: "กรุงเทพฯ → กว่างโจว → เฉิงตู ถึงดึก เข้าที่พักแล้วนอน", flightMap: true,
    points: [
      { kind: "air", code: "BKK", name: "สุวรรณภูมิ", zh: "Suvarnabhumi Airport", ll: [100.74687, 13.6819], desc: "ออก 15:05" },
      { kind: "air", code: "CAN", name: "กว่างโจว ไป๋หยุน", zh: "广州白云国际机场", ll: [113.30797, 23.39591], desc: "ถึง 19:00 · ต่อเครื่อง 20:30", leg: "flight", legText: "CZ5096 · BKK → CAN" },
      { kind: "air", code: "CTU", name: "เฉิงตู ซวงหลิว", zh: "成都双流国际机场", ll: [103.94628, 30.56103], desc: "ถึงราว 23:00", leg: "flight", legText: "CZ3413 · CAN 20:30 → CTU" },
    ],
    after: [ Object.assign({}, HOTEL_CD, { desc: "เช็กอิน 31 ธ.ค. – 2 ม.ค. (2 คืน) · จากสนามบิน ~15 กม." }) ] },
  { id: "d1", c: "#D63A2F", label: "DAY", no: "1", short: "1 ม.ค.", date: "ศุกร์ 1 ม.ค.", title: "ใจกลางเฉิงตู",
    sum: "ช้อป หม้อไฟ จิบชาในพีเพิลส์พาร์ค เดินตรอกเก่า แล้วจบด้วยอาหารไทยใกล้ที่พัก",
    start: HOTEL_CD, end: HOTEL_CD,
    points: [
      { tag: "shop", name: "UNIQLO (IFS)", zh: "优衣库(IFS国际金融中心店)", ll: [104.081424, 30.655453], desc: "ห้าง IFS ชั้น 6", link: place("B001C7Y5HW") },
      { tag: "eat", name: "Shudaxia Hot Pot · Luomashi", zh: "蜀大侠火锅(西玉龙创始店)", ll: [104.067712, 30.668279], desc: "หม้อไฟเสฉวน สาขาแรก ถนน 西玉龙街", link: place("B0FFJMAG32") },
      { tag: "see", name: "People's Park", zh: "人民公园", ll: [104.057319, 30.657915], desc: "สวนสาธารณะกลางเมือง", link: place("B001C7X8QA") },
      { tag: "eat", name: "Heming Tea House", zh: "鹤鸣茶社", ll: [104.057735, 30.657372], desc: "โรงน้ำชาเก่าในสวน เปิด 10:00–22:00", link: place("B0FFH4YYGC") },
      { tag: "see", name: "Tianfu Square", zh: "天府广场", ll: [104.065225, 30.656818], desc: "จัตุรัสใจกลางเมือง", link: place("B001C7WEYU") },
      { tag: "see", name: "Chengdu Museum", zh: "成都博物馆", ll: [104.064462, 30.656641], desc: "พิพิธภัณฑ์เมือง ฝั่งตะวันตกของจัตุรัส", link: place("B001C8SBG2") },
      { tag: "see", name: "Kuan & Zhai Alley", zh: "宽窄巷子景区", ll: [104.053614, 30.664581], desc: "ตรอกกว้าง-ตรอกแคบ ย่านบ้านเก่า", link: place("B001C7YCM4") },
      { tag: "see", name: "Jinli Ancient Street", zh: "锦里古街", ll: [104.050368, 30.646934], desc: "ถนนโบราณข้างวัดอู่โหว เปิดตลอดวัน", link: place("B0FFFD3P2C") },
      { tag: "eat", name: "Zhongshuijiao", zh: "钟水饺(武侯旗舰分店)", ll: [104.057564, 30.645576], desc: "เกี๊ยวน้ำเสฉวน ร้านดั้งเดิม", link: place("B001C7WR7S") },
      { tag: "shop", name: "Xinxihui · New Plaza", zh: "新熙汇(新建广场)", ll: [104.074435, 30.653701], desc: "ช้อปเสื้อผ้าราคาถูก (จาก TikTok)", link: place("B0FFIK7C3G") },
      { tag: "eat", name: "Anan ARNan · อาหารไทย", zh: "阿南ARNan泰式板前料理", ll: [104.080227, 30.647794], desc: "อาหารไทยแบบเคาน์เตอร์ ~¥38/คน", link: place("B0M2Z73O2Y") },
    ],
    extra: [
      { kind: "extra", tag: "cafe", name: "hermit cafe · 何觅咖啡", zh: "何觅咖啡(hermit cafe)", ll: [104.054535, 30.658761], desc: "★4.5 Amap · ชั้น 8 ใกล้สถานีพีเพิลส์พาร์ค ทางออก F", link: place("B0KGYRSAJC") },
      { kind: "extra", tag: "cafe", name: "奂山市集 คาเฟ่ขนมในลานบ้านเก่า", zh: "奂山市集咖啡甜品(桐林苑小院店)", ll: [104.054895, 30.665845], desc: "★4.5 Amap · ลาน 桐林苑 ใกล้ควานไจ่", link: place("B0JD654K09") },
      { kind: "extra", tag: "cafe", name: "几旬 · คาเฟ่ลานบ้าน", zh: "几旬(桐林苑小院店)", ll: [104.052951, 30.66635], desc: "★4.4 Amap · ลานเดียวกับ 奂山市集", link: place("B0FFKXLT5R") },
      { kind: "extra", tag: "cafe", name: "丞相咖啡 · ในวัดอู่โหว", zh: "丞相咖啡(武侯祠博物馆店)", ll: [104.048611, 30.644487], desc: "★4.3 Amap · อยู่ในศาลเจ้าอู่โหว ติดจิ่นหลี่ (ต้องซื้อตั๋ว)", link: place("B0KUZCOWCC") },
    ] },
  { id: "d2", c: "#C98A1B", label: "DAY", no: "2", short: "2 ม.ค.", date: "เสาร์ 2 ม.ค.", title: "ต้าฉือซื่อ แล้วขึ้นเขา",
    sum: "เช้าเดินวัด ไท่กู่หลี่ ขนมปัง ช้อปสกินแคร์กับของฝาก กินหม้อดิน แล้วนั่งรถไปปี้เผิงโกว ~202 กม. ราว 2 ชม. 20 นาที แวะ Nobu ก่อนเข้าที่พัก",
    start: HOTEL_CD, end: HOTEL_BPG,
    points: [
      { tag: "see", name: "Daci Temple", zh: "大慈寺", ll: [104.084422, 30.653867], desc: "วัดพุทธเก่าแก่กลางเมือง", link: place("B001C00869") },
      { tag: "shop", name: "Taikoo Li", zh: "成都太古里", ll: [104.083262, 30.652514], desc: "ย่านช้อปปิ้งติดวัด", link: place("B0FFF6X49V") },
      { tag: "cafe", name: "TRUFFE BOULANGERIE by B&C", zh: "TRUFFE BOULANGERIE by B&C松露与面包(四川旗舰店)", ll: [104.084041, 30.651839], desc: "★4.7 · เบเกอรี่ฝรั่งเศส ครัวซองต์ทรัฟเฟิล พายพิสตาชิโอ คิวยาว · ตึก 15 ชั้น 1", link: place("B0IKFRFNZ5") },
      { tag: "shop", name: "HARMAY 話梅", zh: "HARMAY 話梅(晶融汇店)", ll: [104.080759, 30.651637], desc: "★4.6 · สกินแคร์/เครื่องสำอางแบรนด์ราคาถูก มีไซส์ทดลอง · ห้างจิงร่งฮุ้ย ชั้น 1", link: place("B0K375RYWE") },
      { tag: "shop", name: "Times Plaza A · ตึกของฝาก", zh: "时代广场A座", ll: [104.080743, 30.65539], desc: "ของฝากราคาส่ง ตุ๊กตาแพนด้า แม่เหล็ก ขนม · ชั้น 20, 22, 28 เยื้องแพนด้า IFS", link: place("B001C8UADS") },
      { tag: "eat", name: "Taode Casserole · หม้อดิน", zh: "陶德砂锅(春熙路店)", ll: [104.080078, 30.65699], desc: "★4.7 · อาหารเสฉวนหม้อดิน จานใหญ่ ราว 700 บาท/มื้อ · 总府路8号 ชั้น 2–5", link: place("B0ID4ANUW0") },
      { tag: "cafe", name: "Nobu Coffee · ร้านกาแฟ/อาหารทิเบต", zh: "诺布咖啡·藏餐厅(毕棚沟店)", ll: [102.980651, 31.411258], desc: "★4.5 · กาแฟ ชาเนยจามรี เนื้อจามรี · ห่างที่พัก ~400 ม.", link: place("B0LUFD1IWF"), leg: "drive", legText: "รถ ~202 กม. · ~2 ชม. 20 นาที" },
    ],
    extra: [
      { kind: "extra", tag: "cafe", name: "song cafe", zh: "song cafe(成都太古里)", ll: [104.082924, 30.652634], desc: "★4.5 Amap · ตึก 8 ไท่กู่หลี่ ใกล้วัด", link: place("B0K22HJXPV") },
    ] },
  { id: "d3", c: "#0F7A70", label: "DAY", no: "3", short: "3 ม.ค.", date: "อาทิตย์ 3 ม.ค.", title: "ปี้เผิงโกว แล้วกลับเมือง",
    sum: "เที่ยวหุบเขาหิมะ แล้วกลับเฉิงตู ~217 กม. ราว 3 ชม. หามื้อดึกที่ชุนซีลู่",
    start: HOTEL_BPG, end: Object.assign({}, HOTEL_CD, { desc: "เช็กอิน 3–4 ม.ค. (1 คืน)" }),
    points: [
      { tag: "see", name: "Bipenggou Scenic Area", zh: "毕棚沟景区", ll: [102.995, 31.379736], desc: "หุบเขาหิมะ ทะเลสาบ ป่าสน", link: place("B0FFF5N2SG") },
      { tag: "eat", name: "Chunxi Road · มื้อดึก", zh: "春熙路步行街", ll: [104.078073, 30.655195], desc: "ถนนคนเดิน ร้านกินเปิดดึก", link: place("B0FFH6JD44"), leg: "drive", legText: "รถ ~217 กม. · ~3 ชม." },
      { tag: "see", name: "Dongda Street", zh: "东大街(锦江区)", ll: [104.081008, 30.651258], desc: "ช่วงใต้ไท่กู่หลี่ เดินจาก Chunxi Road ได้", link: place("B0HGTS9NIH") },
      { tag: "eat", name: "Xiaolongkan Hot Pot", zh: "小龙坎火锅(春熙太古里店)", ll: [104.079811, 30.651694], desc: "★4.5 · หม้อไฟเสฉวนเชนดัง เปิด 10:00–22:00 (ไปถึงก่อน 4 ทุ่ม)", link: place("B0FFJNEEZV") },
    ],
    extra: [
      { kind: "extra", tag: "cafe", name: "Meet旅行咖啡", zh: "Meet旅行咖啡(毕棚沟店)", ll: [102.993344, 31.416593], desc: "★4.0 Amap · ข้างทางเข้าลานจอดรถปี้เผิงโกว", link: place("B0JABUTPE5") },
    ] },
  { id: "d4", c: "#7A4FB5", label: "DAY", no: "4", short: "4 ม.ค.", date: "จันทร์ 4 ม.ค.", title: "เอาต์เล็ต แล้วบินออก",
    sum: "เช็กเอาต์ ช้อปที่ Florentia Village ย่านผีตู แล้วไปสนามบินซวงหลิว บิน 19:35",
    start: HOTEL_CD,
    end: { kind: "air", code: "CTU", name: "สนามบินเฉิงตู ซวงหลิว", zh: "成都双流国际机场", ll: [103.94628, 30.56103], desc: "CZ5794 ออก 19:35 → เซินเจิ้น ถึง 22:10", leg: "drive" },
    points: [
      { tag: "shop", name: "Florentia Village Chengdu", zh: "佛罗伦萨小镇(成都名品奥特莱斯)", ll: [103.838773, 30.809374], desc: "เอาต์เล็ตแบรนด์เนม เขตผีตู", link: place("B0H2C7SVGZ"), leg: "drive" },
    ],
    note: "คืนนี้ยังไม่มีที่พักในเซินเจิ้น" },
  { id: "d5", c: "#3F5FA8", label: "DAY", no: "5", short: "5 ม.ค.", date: "อังคาร 5 ม.ค.", title: "กลับกรุงเทพฯ",
    sum: "บินตรงเซินเจิ้น → กรุงเทพฯ", flightMap: true,
    points: [
      { kind: "air", code: "SZX", name: "เซินเจิ้น เป่าอัน", zh: "深圳宝安国际机场", ll: [113.81461, 22.63683], desc: "ออก 09:10" },
      { kind: "air", code: "BKK", name: "สุวรรณภูมิ", zh: "Suvarnabhumi Airport", ll: [100.74687, 13.6819], desc: "ถึง 11:10", leg: "flight", legText: "CZ8075 · SZX → BKK" },
    ] },
];
