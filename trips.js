/* ===== หลายทริป (แบบ Wanderlog): สถานะ, หน้าเลือกทริป, ฟอร์มทริป/วัน =====
   S = ข้อมูลของทริปที่เปิดอยู่ (อ้างอิงเดียวกับ ALL.trips[i].data) โค้ดส่วนอื่นใช้ S เหมือนเดิม */
const KEY2 = typeof acctKey === "function" ? acctKey("cd-trips-v1") : "cd-trips-v1", OLDKEY = "cd-trip-v1";   // ผู้ล็อกอินมีที่เก็บข้อมูลแยกต่อบัญชี (accounts.js)
const clone = o => JSON.parse(JSON.stringify(o));
const PALETTE = ["#3F5FA8", "#D63A2F", "#C98A1B", "#0F7A70", "#7A4FB5", "#E0638A", "#2E8B57", "#B5651D"];
const TH_DOW = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัส", "ศุกร์", "เสาร์"];
const TH_MON = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

const BOOKINGS = [
  ["31 ธ.ค.", "CZ5096 BKK → CAN (ออก 15:05 ถึง 19:00)"],
  ["31 ธ.ค.", "CZ3413 CAN → CTU (ออก 20:30 ถึงราว 23:00)"],
  ["31 ธ.ค. – 2 ม.ค.", "โรงแรม 鑫源酒店 (春熙路太古里店) 2 คืน"],
  ["2 – 3 ม.ค.", "Beautiful Scenery Hotel ปี้เผิงโกว 1 คืน"],
  ["3 – 4 ม.ค.", "โรงแรม 鑫源酒店 1 คืน"],
  ["4 ม.ค.", "CZ5794 CTU → SZX (ออก 19:35 ถึง 22:10)"],
  ["5 ม.ค.", "CZ8075 SZX → BKK (ออก 09:10 ถึง 11:10)"]
];
/* เที่ยวบินของทริปตัวอย่าง (ตรงกับ BOOKINGS) */
const SEED_FLIGHTS = [
  { no: "CZ5096", date: "2026-12-31", from: "BKK", to: "CAN", dep: "15:05", arr: "19:00" },
  { no: "CZ3413", date: "2026-12-31", from: "CAN", to: "CTU", dep: "20:30", arr: "23:00" },
  { no: "CZ5794", date: "2027-01-04", from: "CTU", to: "SZX", dep: "19:35", arr: "22:10" },
  { no: "CZ8075", date: "2027-01-05", from: "SZX", to: "BKK", dep: "09:10", arr: "11:10" }
];
const CHECKLIST = [
  "ติดตั้ง Alipay และผูกบัตรต่างประเทศ (ตรวจวิธีล่าสุดก่อนไป)",
  "เตรียม eSIM/ซิมต่างประเทศหรือ VPN (เผื่อใช้ Google Maps, LINE)",
  "ดาวน์โหลดแผนที่ออฟไลน์ของเมืองที่จะไปใน Amap",
  "ติดตั้งแอปนี้ลงหน้าจอโฮม และทดสอบในโหมดเครื่องบิน",
  "พาสปอร์ต และตรวจเงื่อนไขวีซ่า/เข้าเมืองล่าสุดจากแหล่งทางการ",
  "เงินสดหยวนสำรองจำนวนหนึ่ง",
  "พาวเวอร์แบงก์ในกระเป๋าถือ (ห้ามเช็กอินใต้ท้องเครื่อง)",
  "เก็บหลักฐานจองตั๋วเครื่องบินและที่พักไว้ในเครื่อง",
  "เตรียมเสื้อผ้าให้เหมาะกับอากาศปลายทาง"
];

function parseISO(s) { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); }
function isoOf(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function dayLabels(startISO, i) { const d = parseISO(startISO); d.setDate(d.getDate() + i); return { short: d.getDate() + " " + TH_MON[d.getMonth()], date: TH_DOW[d.getDay()] + " " + d.getDate() + " " + TH_MON[d.getMonth()] }; }
function rangeText(startISO, n) { const a = parseISO(startISO), b = parseISO(startISO); b.setDate(b.getDate() + n - 1); return a.getDate() + " " + TH_MON[a.getMonth()] + (a.getFullYear() !== b.getFullYear() ? " " + a.getFullYear() : "") + " – " + b.getDate() + " " + TH_MON[b.getMonth()] + " " + b.getFullYear(); }
let _uid = 0; const uid = p => p + Date.now().toString(36) + (_uid++).toString(36);
function newDay(startISO, i) { return Object.assign({ id: uid("d"), c: PALETTE[i % PALETTE.length], label: "DAY", no: String(i + 1), title: "วันที่ " + (i + 1), sum: "", points: [], extra: [] }, dayLabels(startISO, i)); }
const blankData = (startISO, n) => ({ days: Array.from({ length: n }, (_, i) => newDay(startISO, i)), notes: {}, expenses: [], checks: {}, emg: "", bookings: [], shows: [] });
const seedData = () => ({ days: clone(DAYS), notes: {}, expenses: [], checks: {}, emg: "", bookings: BOOKINGS.map(b => ({ d: b[0], t: b[1] })), shows: [], flights: clone(SEED_FLIGHTS) });
function normalize(d) { d.notes = d.notes || {}; d.expenses = d.expenses || []; d.checks = d.checks || {}; d.bookings = d.bookings || []; d.shows = d.shows || []; d.flights = d.flights || []; return d; }

let ALL = null;
try { ALL = JSON.parse(localStorage.getItem(KEY2)); } catch (e) { ALL = null; }
if (!ALL || !Array.isArray(ALL.trips) || !ALL.trips.length) {
  let old = null; try { old = JSON.parse(localStorage.getItem(OLDKEY)); } catch (e) { old = null; }
  const data = old && Array.isArray(old.days) && old.days.length === DAYS.length ? Object.assign(seedData(), old, { bookings: old.bookings || seedData().bookings }) : seedData();
  ALL = { active: "t1", trips: [{ id: "t1", name: "เฉิงตู ทริปปีใหม่", start: "2026-12-31", seed: true, data }] };
}
ALL.trips.forEach(t => { if (t.seed && t.data && !t.data.flights) t.data.flights = clone(SEED_FLIGHTS); });   // ทริปตัวอย่างที่สร้างก่อนมีการ์ดไฟลต์
const activeTrip = () => ALL.trips.find(t => t.id === ALL.active) || ALL.trips[0];
/* ทริปที่ตั้งเป็น "เมืองอื่น" แต่สถานที่ส่วนใหญ่อยู่ในเมืองที่รองรับ ให้ถือเป็นเมืองนั้น (ได้แผนที่ถนน/รถไฟฟ้า/ที่เที่ยวแนะนำ) */
function guessCity(data) {
  const cnt = {};
  ((data && data.days) || []).forEach(d => (d.points || []).forEach(p => { if (p && p.ll) for (const k in CITIES) if (inBBox(p.ll, CITIES[k].bbox)) cnt[k] = (cnt[k] || 0) + 1; }));
  let best = null; for (const k in cnt) if (!best || cnt[k] > cnt[best]) best = k;
  return best;
}
const cityOf = t => t.city && t.city !== "other" ? t.city : t.seed ? "chengdu" : guessCity(t.data) || "other";
/* ทริปหลายเมือง: แต่ละวันมี city ของตัวเอง (วันที่เปิดอยู่เป็นตัวกำหนดแผนที่/ค้นหา/รถไฟฟ้า) ไม่มี = ใช้เมืองหลักของทริป */
const tripCity = () => { try { const dd = S && S.days && S.days[cur]; if (dd && dd.city && CITIES[dd.city]) return dd.city; } catch (e) { } return cityOf(activeTrip()); };
const CITY_LABEL = Object.assign(Object.fromEntries(Object.entries(CITIES).map(([k, c]) => [k, c.th + " (มีแผนที่ถนนและรถไฟฟ้า)"])), { other: "เมืองอื่น (ใส่สถานที่ด้วยลิงก์/พิกัด)" });
let S = normalize(activeTrip().data);
let storageOK = true;
function save() { try { localStorage.setItem(KEY2, JSON.stringify(ALL)); } catch (e) { storageOK = false; toast("บันทึกในเครื่องไม่ได้"); } }
function setActiveData(d) { activeTrip().data = d; S = normalize(d); }

/* ที่พักของทริป (ดึงจาก start/end/after ของแต่ละวัน) */
function tripHotels() {
  const seen = new Set(), out = [];
  S.days.forEach(d => [d.start, d.end].concat(d.after || []).forEach(p => { if (p && p.kind === "hotel" && !seen.has(p.zh)) { seen.add(p.zh); out.push(p); } }));
  return out;
}
const base = () => tripHotels().find(h => h.ll) || null;

function tripDayIndex() {
  const t = activeTrip(), t0 = parseISO(t.start), n = new Date(), t1 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.round((t1 - t0) / 86400000);
}

/* ===== หน้าเลือกทริป ===== */
function renderTrips() {
  const cards = ALL.trips.map(t => {
    const stops = t.data.days.reduce((a, d) => a + d.points.length, 0), on = t.id === ALL.active;
    const di = Math.round((new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - parseISO(t.start)) / 86400000);
    const st = di < 0 ? `อีก ${-di} วันออกเดินทาง` : di < t.data.days.length ? `กำลังเดินทาง · DAY ${di + 1}` : "จบแล้ว";
    return `<div class="card tripcard ${on ? "on" : ""}"><div class="panel"><div class="top-row"><span class="name" style="font-size:18px">${esc(t.name)}</span>${on ? `<span class="tag see">เปิดอยู่</span>` : ""}</div>
      <div class="mut" style="margin-top:2px">${esc(rangeText(t.start, t.data.days.length))} · ${t.data.days.length} วัน · ${stops} จุด</div><div class="mut">${esc(st)} · ${esc(tripCities(t).map(c => cityName(c.city)).filter((x, i, a) => a.indexOf(x) === i).join(" → "))}</div>
      <div class="acts" style="margin-top:10px"><button class="btn primary" data-t="open" data-id="${t.id}" style="--c:var(--accent)">เปิดทริปนี้</button><button class="btn" data-t="edit" data-id="${t.id}">✏️ แก้ไข</button><button class="btn ghost" data-t="dup" data-id="${t.id}">ทำสำเนา</button></div></div></div>`;
  }).join("");
  $("#v-trips").innerHTML = `<div class="section-title" style="margin-top:4px">ทริปของฉัน (${ALL.trips.length})</div>${cards}
    <button class="btn primary" id="trip-new" style="--c:var(--accent);width:100%;justify-content:center;margin-top:6px">+ สร้างทริปใหม่</button>
    <button class="btn ghost" id="trip-start" style="width:100%;justify-content:center;margin-top:6px">🏠 หน้าเริ่มต้น</button>
    <p class="mut" style="margin:12px 4px 0;font-size:12px">แต่ละทริปมีวัน สถานที่ โน้ต ค่าใช้จ่าย และเช็กลิสต์เป็นของตัวเอง ข้อมูลเก็บในเครื่อง รถไฟฟ้าและแผนที่ถนนออฟไลน์มีของ ${esc(cityNames())} ทริปที่ไปเมืองอื่นยังใส่สถานที่ได้ แต่จะแสดงเป็นผังเส้นตรงแบบย่อ</p>`;
}
function openTrip(id) {
  ALL.active = id; save(); setActiveData(activeTrip().data);
  cur = 0; { const di = tripDayIndex(); if (di >= 0 && di < S.days.length) cur = di; }
  editing = false; langPlace = "";
  show("days");   // เปลี่ยนหน้าก่อน เผื่อส่วนใดส่วนหนึ่ง render ผิดพลาด ผู้ใช้จะยังเห็นทริปที่เปิด
  try { renderAll(); } catch (err) { console.warn("render", err); toast("แสดงผลบางส่วนไม่ได้ ลองเปิดทริปใหม่อีกครั้ง"); }
  window.scrollTo(0, 0);
}
function tripForm(id) {
  if (!id) return tripWizard();   // สร้างทริปใหม่ใช้ตัวช่วยสร้าง (เลือกวันไป-กลับ + หลายเมือง) ใน start.js
  const t = ALL.trips.find(x => x.id === id);
  const today = isoOf(new Date());
  dlg(`<h3 style="margin-top:0">${t ? "แก้ไขทริป" : "สร้างทริปใหม่"}</h3>
    <label class="flab">ชื่อทริป</label><input class="fld" id="t-n" value="${esc(t ? t.name : "")}" placeholder="เช่น ปักกิ่ง 5 วัน">
    <label class="flab">วันเริ่มเดินทาง</label>${dateInputHTML("t-s", t ? t.start : today, "วันเริ่มเดินทาง")}
    ${t ? "" : `<label class="flab">จำนวนวัน</label><input class="fld" id="t-d" type="number" inputmode="numeric" min="1" max="30" value="5">`}
    ${t.cities && t.cities.length > 1 ? `<label class="flab">เมือง (หลายเมือง)</label><p class="mut" style="margin:0 0 10px;font-size:14px">${esc(t.cities.map(c => cityName(c.city) + " " + c.days + " วัน").join(" → "))}<br>เมืองของแต่ละวันตั้งตอนสร้างทริป หากต้องการเปลี่ยน ให้สร้างทริปใหม่</p>` : `<label class="flab">เมือง</label><select class="fld" id="t-c">${Object.keys(CITY_LABEL).map(k => `<option value="${k}" ${cityOf(t) === k ? "selected" : ""}>${CITY_LABEL[k]}</option>`).join("")}</select>`}
    <div class="acts"><button class="btn primary" id="t-ok" style="--c:var(--accent)">${t ? "บันทึก" : "สร้างทริป"}</button><button class="btn" id="t-x">ยกเลิก</button>${t ? `<button class="btn ghost" id="t-del" style="color:#B8261D">ลบทริปนี้</button>` : ""}</div>`);
  $("#t-x").onclick = () => $("#dlg").close();
  if (t) $("#t-del").onclick = async () => {
    if (ALL.trips.length < 2) return toast("ต้องมีอย่างน้อย 1 ทริป");
    if (!(await askYes("ลบทริป \"" + t.name + "\" และข้อมูลทั้งหมดของทริปนี้? ย้อนกลับไม่ได้", "ลบทริป", "ยกเลิก", true))) return;
    ALL.trips = ALL.trips.filter(x => x.id !== t.id);
    if (ALL.active === t.id) { ALL.active = ALL.trips[0].id; setActiveData(activeTrip().data); cur = 0; }
    save(); $("#dlg").close(); renderAll(); renderTrips(); toast("ลบทริปแล้ว");
  };
  $("#t-ok").onclick = () => {
    const name = $("#t-n").value.trim(), start = dmyToISO($("#t-s").value), city = $("#t-c") ? $("#t-c").value : t.city;
    if (!name) return toast("ใส่ชื่อทริป");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return toast("ใส่วันเริ่มเดินทางเป็น วว/ดด/ปปปป");
    if (t) {
      t.name = name; t.start = start; t.city = city; if (!(t.cities && t.cities.length > 1)) { t.cities = [{ city, days: t.data.days.length }]; t.data.days.forEach(d => { delete d.city; }); }
      t.data.days.forEach((d, i) => Object.assign(d, dayLabels(start, i)));
      save(); $("#dlg").close(); renderAll(); renderTrips(); return;
    }
    const n = Math.max(1, Math.min(30, parseInt($("#t-d").value, 10) || 1));
    const nt = { id: uid("t"), name, start, city, data: blankData(start, n) };
    ALL.trips.push(nt); save(); $("#dlg").close(); openTrip(nt.id); toast("สร้างทริปแล้ว กด \"+ เพิ่มสถานที่\" เพื่อเริ่มใส่ข้อมูล");
  };
}
function dupTrip(id) {
  const t = ALL.trips.find(x => x.id === id); if (!t) return;
  ALL.trips.push({ id: uid("t"), name: t.name + " (สำเนา)", start: t.start, city: cityOf(t), data: clone(t.data) });
  save(); renderTrips(); toast("ทำสำเนาแล้ว");
}

/* ===== เพิ่ม/แก้ไข/ลบวัน ===== */
function addDay() {
  const t = activeTrip(); { const nd = newDay(t.start, S.days.length), lastD = S.days[S.days.length - 1]; if (lastD && lastD.city) nd.city = lastD.city; S.days.push(nd); } save();
  cur = S.days.length - 1; editing = false; renderChips(); renderDays(); renderHero(); window.scrollTo(0, 0);
}
function dayForm() {
  const d = S.days[cur];
  dlg(`<h3 style="margin-top:0">แก้ไขวัน · DAY ${esc(d.no)}</h3>
    <label class="flab">ชื่อวัน</label><input class="fld" id="y-t" value="${esc(d.title)}">
    <label class="flab">สรุปสั้นๆ</label><input class="fld" id="y-s" value="${esc(d.sum || "")}" placeholder="เช่น เดินตลาด ช้อปปิ้ง">
    <div class="acts"><button class="btn primary" id="y-ok" style="--c:var(--accent)">บันทึก</button><button class="btn" id="y-x">ยกเลิก</button>${S.days.length > 1 ? `<button class="btn ghost" id="y-del" style="color:#B8261D">ลบวันนี้</button>` : ""}</div>`);
  $("#y-x").onclick = () => $("#dlg").close();
  $("#y-ok").onclick = () => { d.title = $("#y-t").value.trim() || d.title; d.sum = $("#y-s").value.trim(); save(); $("#dlg").close(); renderChips(); renderDays(); };
  const del = $("#y-del");
  if (del) del.onclick = async () => {
    if (!(await askYes("ลบ DAY " + d.no + " พร้อมสถานที่ทั้งหมดในวันนี้? ย้อนกลับไม่ได้", "ลบวันนี้", "ยกเลิก", true))) return;
    S.days.splice(cur, 1);
    S.days.forEach((x, i) => { x.no = String(i + 1); Object.assign(x, dayLabels(activeTrip().start, i)); });
    if (cur >= S.days.length) cur = S.days.length - 1;
    save(); $("#dlg").close(); renderAll();
  };
}

document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "hero-trips") { renderTrips(); return show("trips"); }
  if (b.id === "trip-new") return tripWizard();
  if (b.id === "trip-start") return startScreen();
  if (b.dataset.t === "open") return openTrip(b.dataset.id);
  if (b.dataset.t === "edit") return tripForm(b.dataset.id);
  if (b.dataset.t === "dup") return dupTrip(b.dataset.id);
  if (b.dataset.addday !== undefined) return addDay();
  if (b.id === "b-editday") return dayForm();
});
