/* ===== ปฏิทินวันหยุด: ไทย + จีน (เลี่ยงวันคนล้น) + วันหยุดประจำปีที่เพิ่มเอง · แนะนำเมืองตามช่วงเวลา =====
   วันหยุดจีน 2027: ตามประกาศสำนักงานคณะรัฐมนตรีจีน ฉบับ 国办发明电〔2026〕10号 (ประกาศ 5 พ.ย. 2026)
   วันหยุดไทยที่เป็นวันตายตัว (ตรงทุกปี) + วันพุทธ 2027 โดยประมาณ (ตรวจกับประกาศ ครม. อีกครั้ง) · ปี 2028 จีนยังไม่ประกาศ */
const CN_HOL = [
  { n: "วันขึ้นปีใหม่ (元旦)", a: "2027-01-01", b: "2027-01-03", lv: 2 },
  { n: "ตรุษจีน (春节)", a: "2027-02-05", b: "2027-02-13", lv: 3 },
  { n: "เช็งเม้ง (清明节)", a: "2027-04-03", b: "2027-04-05", lv: 2 },
  { n: "วันแรงงาน (劳动节)", a: "2027-05-01", b: "2027-05-05", lv: 3 },
  { n: "วันไหว้บะจ่าง (端午节)", a: "2027-06-09", b: "2027-06-09", lv: 1 },
  { n: "วันไหว้พระจันทร์ (中秋节)", a: "2027-09-15", b: "2027-09-15", lv: 1 },
  { n: "วันชาติจีน (国庆节)", a: "2027-10-01", b: "2027-10-07", lv: 3 }
];
const CN_WORK = ["2027-01-31", "2027-02-14", "2027-05-08", "2027-09-26", "2027-10-09"];   // เสาร์/อาทิตย์ที่ต้องไปทำงานชดเชย
const TH_FIXED = [["01-01", "วันขึ้นปีใหม่"], ["04-06", "วันจักรี"], ["04-13", "วันสงกรานต์"], ["04-14", "วันสงกรานต์"], ["04-15", "วันสงกรานต์"], ["05-01", "วันแรงงานแห่งชาติ"], ["05-04", "วันฉัตรมงคล"], ["06-03", "วันเฉลิมพระชนมพรรษา พระราชินี"], ["07-28", "วันเฉลิมพระชนมพรรษา ร.10"], ["08-12", "วันแม่แห่งชาติ"], ["10-13", "วันคล้ายวันสวรรคต ร.9"], ["10-23", "วันปิยมหาราช"], ["12-05", "วันพ่อแห่งชาติ"], ["12-10", "วันรัฐธรรมนูญ"], ["12-31", "วันสิ้นปี"]];
const TH_BUDDHA = { "2027-02-21": "วันมาฆบูชา", "2027-05-20": "วันวิสาขบูชา", "2027-07-18": "วันอาสาฬหบูชา", "2027-07-19": "วันเข้าพรรษา" };
const CN_LV = { 3: "คนล้นสุดๆ ตั๋วและห้องพักแพงมาก คิวที่เที่ยวยาว", 2: "คนเยอะกว่าปกติ ควรจองล่วงหน้า", 1: "วันหยุดสั้น คนเยอะเฉพาะที่เที่ยวในเมือง" };

const iso2n = s => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const n2iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
const thaiDate = iso => { const [y, m, d] = iso.split("-").map(Number); return d + " " + TH_MON[m - 1] + (y !== new Date().getFullYear() ? " " + y : ""); };

function cnHolOn(iso) { return CN_HOL.find(h => iso >= h.a && iso <= h.b) || null; }
/* ระดับความหนาแน่นของวันนั้นในจีน: {lv, txt} หรือ null */
function cnCrowd(iso) {
  const h = cnHolOn(iso); if (h) return { lv: h.lv, kind: "hol", txt: "🇨🇳 " + h.n + " · " + CN_LV[h.lv] };
  const n = iso2n(iso);
  const nxt = CN_HOL.find(x => iso2n(x.a) - n === 1), prv = CN_HOL.find(x => n - iso2n(x.b) === 1);
  if (nxt) return { lv: Math.max(1, nxt.lv - 1), kind: "pre", txt: "🇨🇳 วันก่อน" + nxt.n + " คนเริ่มเดินทางกลับบ้าน สถานีรถไฟและสนามบินแน่น" };
  if (prv) return { lv: Math.max(1, prv.lv - 1), kind: "post", txt: "🇨🇳 วันหลัง" + prv.n + " คนเดินทางกลับ สถานีรถไฟและสนามบินแน่น" };
  if (CN_WORK.includes(iso)) return { lv: 0, kind: "work", txt: "🇨🇳 วันทำงานชดเชย (คนจีนต้องไปทำงาน) ที่เที่ยวโล่งกว่าปกติ" };
  return null;
}
function thHolOn(iso) {
  const md = iso.slice(5), f = TH_FIXED.find(x => x[0] === md);
  return f ? f[1] : TH_BUDDHA[iso] || null;
}
const myHols = () => (typeof ALL !== "undefined" && ALL && Array.isArray(ALL.myHol)) ? ALL.myHol : [];
function myHolOn(iso) { const m = myHols().find(h => h.date ? h.date === iso : h.md === iso.slice(5)); return m ? m.name : null; }

/* ป้ายวันหยุดของวันที่ n ของทริป (แสดงในหัวการ์ดวัน) */
function holidayDayHTML(di) {
  let iso; try { iso = tripISO(di); } catch (e) { return ""; }
  if (!iso) return "";
  const out = [], c = cnCrowd(iso), th = thHolOn(iso), my = myHolOn(iso);
  if (c) out.push(`<div class="hol-chip c${c.lv}">${esc(c.txt)}</div>`);
  if (th) out.push(`<div class="hol-chip th">🇹🇭 ${esc(th)} (วันหยุดไทย)</div>`);
  if (my) out.push(`<div class="hol-chip my">⭐ ${esc(my)}</div>`);
  return out.length ? `<div class="hol-box">${out.join("")}</div>` : "";
}

/* ---------- แนะนำเมืองตามช่วงเวลา ---------- */
/* คะแนนรายเดือน ม.ค.–ธ.ค. (0 แย่ … 3 ดีที่สุด) จากภูมิอากาศทั่วไป ไม่ใช่การรับประกัน */
const CITY_SEASON = {
  chengdu: { s: [1, 1, 3, 3, 2, 1, 1, 1, 2, 3, 2, 2], n: "ฤดูใบไม้ผลิและใบไม้ร่วงอากาศดีที่สุด ร้อนชื้นช่วง มิ.ย.–ส.ค. ช่วงหนาวมีหมอก" },
  beijing: { s: [1, 1, 2, 3, 3, 1, 1, 1, 3, 3, 2, 1], n: "เม.ย.–พ.ค. และ ก.ย.–ต.ค. สวยสุด หนาวจัดแห้งช่วง ธ.ค.–ก.พ. ร้อนฝนตกช่วง ก.ค.–ส.ค." },
  shanghai: { s: [1, 1, 3, 3, 2, 1, 1, 1, 2, 3, 3, 2], n: "มี.ค.–เม.ย. และ ต.ค.–พ.ย. สบายสุด ฝนพรำ มิ.ย. ร้อนชื้นและมีพายุ ก.ค.–ก.ย." },
  harbin: { s: [3, 3, 1, 1, 1, 2, 2, 2, 2, 1, 1, 3], n: "ธ.ค.–ก.พ. เทศกาลน้ำแข็ง (หนาวจัด −20°C) ฤดูร้อนอากาศเย็นสบาย" },
  chongqing: { s: [1, 1, 3, 3, 2, 1, 0, 0, 2, 2, 3, 2], n: "มี.ค.–เม.ย. และ พ.ย. สบาย ร้อนจัดมาก ก.ค.–ส.ค. (40°C)" },
  guangzhou: { s: [2, 2, 2, 1, 1, 1, 0, 0, 2, 3, 3, 3], n: "ต.ค.–ธ.ค. อากาศดี แห้ง ไม่หนาว ฝนและร้อนชื้นช่วง เม.ย.–ก.ย." },
  shenzhen: { s: [2, 2, 2, 1, 1, 1, 0, 0, 2, 3, 3, 3], n: "ต.ค.–ธ.ค. อากาศดี ฤดูพายุไต้ฝุ่นช่วง ก.ค.–ก.ย." },
  xian: { s: [1, 1, 2, 3, 2, 1, 1, 1, 3, 3, 2, 1], n: "เม.ย. และ ก.ย.–ต.ค. อากาศดี หนาวแห้งช่วง ธ.ค.–ก.พ." },
  hangzhou: { s: [1, 1, 3, 3, 2, 1, 0, 0, 2, 3, 3, 1], n: "มี.ค.–เม.ย. (ซากุระ/ชา) และ ต.ค.–พ.ย. (ดอกหอมหมื่นลี้) ฝนพรำ มิ.ย. ร้อนชื้น ก.ค.–ส.ค." }
};
function recommendCities(a, b) {
  const n0 = iso2n(a), n1 = Math.max(n0, iso2n(b)), days = n1 - n0 + 1;
  return Object.keys(CITY_SEASON).map(k => {
    let sum = 0, crowd = 0, hol = 0;
    for (let n = n0; n <= n1; n++) { const iso = n2iso(n), c = cnCrowd(iso); sum += CITY_SEASON[k].s[+iso.slice(5, 7) - 1]; if (c && c.lv >= 2) crowd++; if (c && c.kind === "hol") hol++; }
    const score = sum / days - crowd / days * 1.2;
    return { k, score, crowd, hol, avg: sum / days, name: (CITIES[k] || {}).th || k, note: CITY_SEASON[k].n };
  }).sort((x, y) => y.score - x.score);
}
function recommendDialog() {
  const a0 = typeof tripISO === "function" ? tripISO(0) : "2027-01-01", b0 = typeof tripISO === "function" ? tripISO(S.days.length - 1) : a0;
  dlg(`<h3 style="margin-top:0">🧭 ไปช่วงไหน ควรไปเมืองไหน</h3>
    <div class="row2"><div><label class="lbl" for="rc-a">วันไป</label><input class="fld" id="rc-a" type="date" value="${a0}"></div><div><label class="lbl" for="rc-b">วันกลับ</label><input class="fld" id="rc-b" type="date" value="${b0}"></div></div>
    <div id="rc-out"></div>
    <p class="mut" style="font-size:12px;margin:10px 0">คะแนนจากภูมิอากาศทั่วไปและวันหยุดจีนที่ประกาศแล้ว เป็นแนวทางเท่านั้น ตรวจพยากรณ์อากาศจริงก่อนไปอีกครั้ง</p>
    <div class="acts"><button class="btn" id="rc-x">ปิด</button></div>`);
  const draw = () => {
    const a = $("#rc-a").value, b = $("#rc-b").value; if (!a || !b) return;
    const L = recommendCities(a, b), top = L[0].score;
    $("#rc-out").innerHTML = L.map((c, i) => `<div class="rc-row${i === 0 ? " best" : ""}"><div><b>${i === 0 ? "👍 " : ""}${esc(c.name)}</b>${c.hol ? `<span class="hol-chip c3" style="display:inline-block;margin-left:6px">มีวันหยุดจีน ${c.hol} วัน</span>` : c.crowd ? `<span class="hol-chip c2" style="display:inline-block;margin-left:6px">คนเยอะ ${c.crowd} วัน</span>` : ""}</div><div class="mut" style="font-size:12.5px">${esc(c.note)}</div><div class="rc-bar"><i style="width:${Math.max(6, Math.round(Math.max(0, c.score) / 3 * 100))}%"></i></div></div>`).join("");
  };
  $("#rc-a").onchange = $("#rc-b").onchange = draw; draw();
  $("#rc-x").onclick = () => $("#dlg").close();
}

/* ---------- การ์ดปฏิทินวันหยุด (แท็บกระเป๋า) ---------- */
function holidayCardHTML() {
  let a = "", b = ""; try { a = tripISO(0); b = tripISO(S.days.length - 1); } catch (e) { }
  const hits = [];
  if (a) for (let n = iso2n(a); n <= iso2n(b); n++) { const iso = n2iso(n), c = cnCrowd(iso), th = thHolOn(iso), my = myHolOn(iso); if (c || th || my) hits.push({ iso, c, th, my }); }
  const today = n2iso(Math.floor(Date.now() / 864e5)), from = a && a > today ? a : today;
  const upTh = []; for (let n = iso2n(from), k = 0; k < 400 && upTh.length < 6; n++, k++) { const iso = n2iso(n), t = thHolOn(iso); if (t && !(upTh.length && upTh[upTh.length - 1].t === t && iso2n(iso) - iso2n(upTh[upTh.length - 1].iso) < 3)) upTh.push({ iso, t }); }
  const cn = CN_HOL.filter(h => h.b >= from);
  const mine = myHols();
  return `<div class="section-title">ปฏิทินวันหยุด</div><div class="card"><div class="panel">
    <h3 style="margin-top:0">ในทริปนี้${a ? ` <span style="font-weight:400;font-size:14px;color:var(--muted)">${esc(thaiDate(a))} – ${esc(thaiDate(b))}</span>` : ""}</h3>
    ${hits.length ? hits.map(h => `<div class="hol-row"><b>${esc(thaiDate(h.iso))}</b><div>${h.c ? `<div class="hol-chip c${h.c.lv}">${esc(h.c.txt)}</div>` : ""}${h.th ? `<div class="hol-chip th">🇹🇭 ${esc(h.th)}</div>` : ""}${h.my ? `<div class="hol-chip my">⭐ ${esc(h.my)}</div>` : ""}</div></div>`).join("") : `<p class="mut" style="margin:0 0 6px">ไม่มีวันหยุดไทย/จีนหรือวันสำคัญของคุณในช่วงทริปนี้</p>`}
    <div class="acts" style="margin-top:10px"><button class="btn" id="hol-rec">🧭 ไปช่วงไหน ควรไปเมืองไหน</button></div>
    <h3>วันหยุดจีนที่ควรเลี่ยง <span style="font-weight:400;font-size:13px;color:var(--muted)">ปี 2027 ตามประกาศทางการ</span></h3>
    ${cn.length ? cn.map(h => `<div class="hol-row"><b>${esc(thaiDate(h.a))}${h.a !== h.b ? " – " + esc(thaiDate(h.b)) : ""}</b><div>${esc(h.n)}<div class="hol-chip c${h.lv}">${esc(CN_LV[h.lv])}</div></div></div>`).join("") + `<p class="mut" style="font-size:12.5px;margin:6px 0 0">วันเสาร์-อาทิตย์ที่คนจีนต้องไปทำงานชดเชย (ที่เที่ยวโล่งกว่า): ${CN_WORK.filter(d => d >= from).map(thaiDate).join(", ") || "-"}<br>ปี 2028 จีนยังไม่ประกาศ</p>` : `<p class="mut" style="margin:0">ไม่มีวันหยุดจีนที่ประกาศไว้หลังจากนี้</p>`}
    <h3>วันหยุดไทยที่จะมาถึง</h3>
    ${upTh.map(h => `<div class="hol-row"><b>${esc(thaiDate(h.iso))}</b><div>${esc(h.t)}</div></div>`).join("")}
    <p class="mut" style="font-size:12.5px;margin:6px 0 0">วันพุทธและวันชดเชยอาจต่างจากนี้เล็กน้อย ตรวจกับประกาศ ครม. อีกครั้ง</p>
    <h3>วันหยุดประจำปีของฉัน</h3>
    ${mine.length ? mine.map((h, i) => `<div class="hol-row"><b>${esc(h.date ? thaiDate(h.date) : thaiDate("2027-" + h.md))}${h.date ? "" : " (ทุกปี)"}</b><div>${esc(h.name)} <button class="btn sm ghost" data-hdel="${i}" aria-label="ลบ">✕</button></div></div>`).join("") : `<p class="mut" style="margin:0 0 8px">เพิ่มวันสำคัญของคุณ เช่น วันเกิด วันครบรอบ วันลาพักร้อนประจำปี</p>`}
    <div class="row2" style="margin-top:8px"><input class="fld" id="mh-d" type="date" aria-label="วันที่"><input class="fld" id="mh-n" maxlength="40" placeholder="ชื่อวัน เช่น วันเกิดแม่"></div>
    <label class="chk" style="border:0;min-height:0;padding:2px 0 8px"><input type="checkbox" id="mh-y" checked><span>ซ้ำทุกปี</span></label>
    <button class="btn" id="mh-add">+ เพิ่มวันหยุดของฉัน</button></div></div>`;
}
function bindHolidayCard() {
  const g = id => document.getElementById(id);
  if (g("hol-rec")) g("hol-rec").onclick = recommendDialog;
  if (g("mh-add")) g("mh-add").onclick = () => {
    const d = g("mh-d").value, n = g("mh-n").value.trim(); if (!d || !n) return toast("เลือกวันที่และใส่ชื่อ");
    ALL.myHol = myHols(); ALL.myHol.push(g("mh-y").checked ? { md: d.slice(5), name: n } : { date: d, name: n });
    save(); renderNotes(); if (typeof renderDays === "function") try { renderDays(); } catch (e) { }
  };
  document.querySelectorAll("[data-hdel]").forEach(b => b.onclick = () => { ALL.myHol = myHols(); ALL.myHol.splice(+b.dataset.hdel, 1); save(); renderNotes(); });
}
