/* ข้อมูลรถไฟฟ้าเฉิงตู (เฉพาะส่วนที่เกี่ยวกับทริปนี้)
   status:
     "src"     = พบในแหล่งข้อมูลสาธารณะ (Wikipedia / เว็บคู่มือท่องเที่ยว) แต่ยังไม่ได้ตรวจกับ Amap
     "unknown" = ยังไม่ตรวจ ห้ามใช้เป็นข้อมูลยืนยัน ให้กดดูเส้นทางใน Amap แทน */
const METRO_LINES = [
  { id: "L1", c: "#1E4FA3", name: "สาย 1", stations: [
    { zh: "天府广场", th: "เทียนฝู่กว่างฉ่าง", en: "Tianfu Square", x: 0.5, y: 0.5, xfer: ["L2"] },
  ] },
  { id: "L2", c: "#E8731A", name: "สาย 2", stations: [
    { zh: "人民公园", th: "เหรินหมินกงหยวน", en: "People's Park", x: 0.18, y: 0.5 },
    { zh: "天府广场", th: "เทียนฝู่กว่างฉ่าง", en: "Tianfu Square", x: 0.5, y: 0.5, xfer: ["L1"] },
    { zh: "春熙路", th: "ชุนซีลู่", en: "Chunxi Road", x: 0.82, y: 0.5, xfer: ["L3"] },
  ] },
  { id: "L3", c: "#D4A000", name: "สาย 3", stations: [
    { zh: "春熙路", th: "ชุนซีลู่", en: "Chunxi Road", x: 0.82, y: 0.5, xfer: ["L2"] },
    { zh: "高升桥", th: "เกาเซิงเฉียว", en: "Gaoshengqiao", x: 0.5, y: 0.85 },
  ] },
];

const METRO_SRC = [
  { label: "Wikipedia · Tianfu Square station", url: "https://en.wikipedia.org/wiki/Tianfu_Square_station" },
  { label: "Wikipedia · Chunxi Road station", url: "https://en.wikipedia.org/wiki/Chunxi_Road_station" },
  { label: "Wikipedia · People's Park station", url: "https://en.wikipedia.org/wiki/People%27s_Park_station_(Chengdu_Metro)" },
];

/* สถานีใกล้สถานที่ ตามคำค้นชื่อจีน (match จาก zh ของสถานที่) */
const METRO_HINTS = [
  { match: "天府广场", st: "天府广场", lines: "สาย 1 / 2", status: "src", note: "จัตุรัสอยู่ติดสถานี" },
  { match: "成都博物馆", st: "天府广场", lines: "สาย 1 / 2", status: "unknown", note: "อยู่ฝั่งตะวันตกของจัตุรัส ยังไม่ตรวจทางออก" },
  { match: "人民公园", st: "人民公园", lines: "สาย 2", status: "src", note: "สถานีอยู่มุมตะวันตกเฉียงเหนือของสวน" },
  { match: "鹤鸣茶社", st: "人民公园", lines: "สาย 2", status: "unknown", note: "อยู่ในสวน ยังไม่ตรวจทางออก" },
  { match: "何觅咖啡", st: "人民公园", lines: "สาย 2", status: "unknown", note: "โน้ตเดิมระบุทางออก F ยังไม่ตรวจ" },
  { match: "春熙路", st: "春熙路", lines: "สาย 2 / 3", status: "src", note: "สถานีเปลี่ยนสายใกล้ย่านช้อป" },
  { match: "成都太古里", st: "春熙路", lines: "สาย 2 / 3", status: "unknown", note: "เดินต่อจากสถานีชุนซีลู่ ยังไม่ตรวจทางออก" },
  { match: "大慈寺", st: "春熙路", lines: "สาย 2 / 3", status: "unknown", note: "ยังไม่ตรวจ" },
  { match: "武侯祠", st: "高升桥", lines: "สาย 3", status: "unknown", note: "เว็บคู่มือระบุทางออก C สำหรับวัดอู่โหว ยังไม่ตรวจกับ Amap" },
  { match: "锦里", st: "高升桥", lines: "สาย 3", status: "unknown", note: "ติดวัดอู่โหว ยังไม่ตรวจ" },
];

function metroHintFor(p) {
  const z = p.zh || "";
  const h = METRO_HINTS.find(h => z.includes(h.match));
  if (!h) return null;
  // ชื่อโรงแรมมีคำว่า 春熙路 แต่ไม่ได้แปลว่าอยู่ติดสถานี จึงลดเป็น "ยังไม่ตรวจ"
  return p.kind === "hotel" ? Object.assign({}, h, { status: "unknown", note: "ย่านเดียวกับที่พัก ยังไม่ตรวจระยะเดินและทางออก" }) : h;
}
