/* ===== ความสามารถของเครื่อง: ใช้ได้ทั้งเว็บ (PWA) และแอปจริงที่ห่อด้วย Capacitor =====
   ในแอปจริงใช้ปลั๊กอินของเครื่อง (Geolocation, LocalNotifications, Share, Haptics, Preferences, AppLauncher)
   บนเว็บใช้ความสามารถของเบราว์เซอร์แทนเท่าที่มี */
const APP_VERSION = "1.0.0-beta (v37)";
const CAP = window.Capacitor;
const isNative = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
const plug = n => (isNative && CAP.Plugins && CAP.Plugins[n]) || null;
if (isNative) document.documentElement.classList.add("native");

/* ---------- สั่นตอบรับ ---------- */
function haptic(kind) {
  try { const H = plug("Haptics"); if (H) H.impact({ style: kind === "heavy" ? "HEAVY" : "LIGHT" }); else if (navigator.vibrate) navigator.vibrate(kind === "heavy" ? 20 : 8); } catch (e) { }
}

/* ---------- ตำแหน่งฉัน (GPS ให้พิกัด WGS-84 ตรงกับแผนที่ OSM) ---------- */
async function getMyPos() {
  const G = plug("Geolocation");
  if (G) {
    try { await G.requestPermissions(); } catch (e) { }
    const p = await G.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
    return [p.coords.longitude, p.coords.latitude, p.coords.accuracy];
  }
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error("ไม่รองรับ"));
    navigator.geolocation.getCurrentPosition(p => res([p.coords.longitude, p.coords.latitude, p.coords.accuracy]), rej, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  });
}
const geoErrText = e => e && (e.code === 1 || /denied|permission/i.test(e.message || "")) ? "ยังไม่ได้อนุญาตตำแหน่ง เปิดได้ในการตั้งค่าของเครื่อง > แอปนี้ > ตำแหน่ง" : "หาตำแหน่งไม่ได้ ลองไปที่โล่งหรือเปิด GPS";
/* ปุ่ม 📍 บนแผนที่ (MapLibre) แสดงจุดสีฟ้าที่ตำแหน่งปัจจุบัน */
function addLocateButton(o) {
  if (!o || !o.el || o.el.querySelector(".locate-btn")) return;
  const b = document.createElement("button");
  b.className = "locate-btn"; b.type = "button"; b.setAttribute("aria-label", "ตำแหน่งของฉัน"); b.textContent = "📍";
  b.onclick = async e => {
    e.stopPropagation(); b.classList.add("busy");
    try {
      const [lng, lat, acc] = await getMyPos();
      if (!o.me) { const el = document.createElement("div"); el.className = "me-dot"; o.me = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(o.map); }
      else o.me.setLngLat([lng, lat]);
      o.map.easeTo({ center: [lng, lat], zoom: Math.max(o.map.getZoom(), 15), duration: 600 });
      if (acc > 200) toast("ตำแหน่งคลาดเคลื่อน ~" + Math.round(acc) + " ม.");
    } catch (err) { toast(geoErrText(err)); }
    b.classList.remove("busy");
  };
  o.el.appendChild(b);
}

/* ---------- แชร์แผนของวัน ---------- */
function dayShareText(di) {
  const day = S.days[di], seq = sequence(day), TL = dayTimeline(day, di);
  const lines = [`🗓️ DAY ${day.no} · ${day.title} (${day.date})`];
  seq.forEach((p, i) => {
    const r = TL[i], t = r ? (p.kind === "hotel" && r.dep != null ? "ออก " + hhmm(r.dep) : hhmm(r.arr ?? r.dep)) : "";
    const n = String(p.name).split(" · ")[0], lab = p.kind === "stop" ? p.no + "." : p.kind === "hotel" ? "🏨" : "✈";
    lines.push(`${lab} ${t ? t + " " : ""}${n}${p.zh && p.zh !== n ? " · " + p.zh : ""}`);
  });
  const ll = seq.filter(p => p.ll);
  if (ll.length) lines.push("", "เปิดทั้งวันใน Amap: https://uri.amap.com/marker?markers=" + ll.map(p => `${p.ll[0]},${p.ll[1]},${enc(p.zh)}`).join("|") + "&coordinate=gaode");
  return lines.join("\n");
}
async function shareDay(di) {
  const text = dayShareText(di), title = "แผนเที่ยว DAY " + S.days[di].no;
  try {
    const Sh = plug("Share");
    if (Sh) await Sh.share({ title, text, dialogTitle: "แชร์แผนวันนี้" });
    else if (navigator.share) await navigator.share({ title, text });
    else copy(text);
  } catch (e) { if (!/abort|cancel/i.test(e && (e.name + e.message) || "")) copy(text); }
}

/* ---------- แจ้งเตือนตามแผน (เฉพาะแอปจริง) ---------- */
const NOTI_KEY = "cd-noti-v1";
const notiOn = () => { try { return localStorage.getItem(NOTI_KEY) === "1"; } catch (e) { return false; } };
const canNotify = () => !!plug("LocalNotifications");
/* เวลาในแผนเป็นเวลาท้องถิ่นของที่นั้น: จีน UTC+8, ไทย UTC+7 */
const tzOffset = ll => ll && ll[0] > 97 && ll[0] < 106 && ll[1] > 5 && ll[1] < 21 ? 7 : 8;
function localToDate(iso, min, ll) { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d, 0, 0) + (min - tzOffset(ll) * 60) * 60e3); }
async function scheduleNotis() {
  const L = plug("LocalNotifications"); if (!L) return 0;
  try { const pend = await L.getPending(); if (pend.notifications && pend.notifications.length) await L.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) }); } catch (e) { }
  if (!notiOn()) return 0;
  const list = [], now = Date.now(); let id = 1;
  // ไม่ขอสิทธิ์ exact alarm (Google Play จำกัด) เวลาแจ้งเตือนอาจคลาดเคลื่อนไม่กี่นาที
  const push = (date, title, body) => { if (date.getTime() > now + 60e3) list.push({ id: id++, title, body, schedule: { at: date } }); };
  S.days.forEach((day, di) => {
    const iso = tripISO(di), seq = sequence(day), TL = dayTimeline(day, di), nm = p => String(p.name).split(" · ")[0];
    const fi = TL.findIndex(r => r.dep != null || r.arr != null);
    if (fi >= 0 && !hasFlight(seq)) {
      const first = TL[fi], st = first.dep ?? first.arr, nextStop = seq.find(p => p.kind === "stop");
      push(localToDate(iso, st - 30, seq[fi].ll), `DAY ${day.no} · ${day.title}`, `อีก 30 นาทีเริ่มวัน (${hhmm(st)})${nextStop ? " · จุดแรก " + nm(nextStop) : ""}`);
    }
    seq.forEach((p, i) => {
      const r = TL[i];
      if (p.kind === "stop" && p.at) push(localToDate(iso, toMin(p.at) - 45, p.ll), "⏰ นัด " + p.at + " · " + nm(p), "อีก 45 นาที เผื่อเวลาเดินทาง");
      if (p.kind === "air" && r && r.fdep && p.leg !== "flight") {   // สนามบินขาออก (ไม่เตือนตอนต่อเครื่อง เพราะอยู่บนเครื่อง)
        push(localToDate(iso, toMin(r.fdep) - 180, p.ll), `✈ เครื่องออก ${r.fdep} (${p.code})`, "อีก 3 ชม. เครื่องออก ควรออกไปสนามบินหรืออยู่ที่สนามบินแล้ว เช็กเกตในแท็บกระเป๋า");
      }
    });
  });
  if (list.length) await L.schedule({ notifications: list.slice(0, 60) });
  return list.length;
}
async function setNoti(on) {
  const L = plug("LocalNotifications"); if (!L) return toast("แจ้งเตือนใช้ได้ในแอปที่ติดตั้งจาก App Store / Google Play");
  if (on) { const p = await L.requestPermissions().catch(() => ({})); if (p.display !== "granted") { toast("ยังไม่ได้อนุญาตการแจ้งเตือน เปิดได้ในการตั้งค่าของเครื่อง"); on = false; } }
  try { localStorage.setItem(NOTI_KEY, on ? "1" : "0"); } catch (e) { }
  const n = await scheduleNotis(); if (on) toast(`ตั้งแจ้งเตือน ${n} รายการตามแผนแล้ว`); renderNotes();
}
function notiCardHTML() {
  return `<div class="card"><div class="panel"><h3 style="margin-top:0">🔔 แจ้งเตือนตามแผน</h3>
    <p class="mut" style="margin:0 0 8px;font-size:14px">เตือนก่อนเริ่มวัน 30 นาที ก่อนเวลานัด 45 นาที และก่อนเครื่องออก 3 ชม. (ตามไทม์ไลน์ อัปเดตเองเมื่อแก้แผน)</p>
    ${canNotify() ? `<label class="chk" style="border:0"><input type="checkbox" id="noti-on" ${notiOn() ? "checked" : ""}><span>เปิดการแจ้งเตือน</span></label>` : `<p class="mut" style="margin:0;font-size:13px">ใช้ได้ในแอปที่ติดตั้งจาก App Store / Google Play</p>`}</div></div>`;
}

/* ---------- ในแอปจริง: สำรองข้อมูลทริปไว้ในที่เก็บของแอปด้วย (กันข้อมูลเว็บวิวหาย) + แจ้งเตือนตามแผนใหม่หลังแก้ ---------- */
let _nativeTimer = 0;
if (typeof save === "function") {
  const _save = save;
  save = function () {
    _save.apply(this, arguments);
    clearTimeout(_nativeTimer);
    _nativeTimer = setTimeout(() => {
      const P = plug("Preferences"); if (P) { try { P.set({ key: KEY2, value: JSON.stringify(ALL) }); } catch (e) { } }
      if (notiOn()) scheduleNotis().catch(() => { });
    }, 1500);
  };
}
(async function restoreNative() {   // เปิดแอปแล้วข้อมูลหาย แต่มีสำรองในที่เก็บของแอป = กู้คืน
  const P = plug("Preferences"); if (!P) return;
  try {
    const cur = localStorage.getItem(KEY2), r = await P.get({ key: KEY2 });
    if (!cur && r && r.value) { localStorage.setItem(KEY2, r.value); location.reload(); }
  } catch (e) { }
})();

/* ---------- ในแอปจริง: ลิงก์ภายนอก (Amap, Trip.com, FlightAware) เปิดด้วยแอป/เบราว์เซอร์ของเครื่อง ---------- */
if (isNative) document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
  const url = a.href; if (!/^https?:/i.test(url) || url.startsWith(location.origin)) return;
  e.preventDefault();
  const AL = plug("AppLauncher"), B = plug("Browser");
  if (AL) AL.openUrl({ url }).catch(() => B ? B.open({ url }) : window.open(url, "_blank"));
  else if (B) B.open({ url }); else window.open(url, "_blank");
}, true);
