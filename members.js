/* ===== หน้าสมาชิก "✨ AI & สมาชิก" (แถบหมวดในแท็บทริป) =====
   ฟีเจอร์ที่ต้องต่อบริการภายนอก (AI ของ Anthropic, API ของ Amap) ยังไม่เชื่อมจริง: กดแล้วบอกว่ากำลังเตรียม
   ส่วนที่ทำได้ในเครื่องโดยไม่ต้องใช้ AI/API ใช้ได้จริงแล้ว: เวลาพระอาทิตย์ขึ้น-ตก/แสงสวย, หาชื่อสถานที่จากข้อความรีวิวที่วาง, ระยะทางและเวลาโดยประมาณ */

/* พระอาทิตย์ขึ้น-ตก (สูตรประมาณของ NOAA) คืนค่าเป็นนาทีตามเวลาจีน (UTC+8) */
function sunTimes(iso, lng, lat) {
  const [y, m, d] = iso.split("-").map(Number), N = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5);
  const gm = 2 * Math.PI / 365 * (N - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(gm) - 0.032077 * Math.sin(gm) - 0.014615 * Math.cos(2 * gm) - 0.040849 * Math.sin(2 * gm));
  const de = 0.006918 - 0.399912 * Math.cos(gm) + 0.070257 * Math.sin(gm) - 0.006758 * Math.cos(2 * gm) + 0.000907 * Math.sin(2 * gm) - 0.002697 * Math.cos(3 * gm) + 0.00148 * Math.sin(3 * gm);
  const la = lat * Math.PI / 180, c = (Math.cos(90.833 * Math.PI / 180) / (Math.cos(la) * Math.cos(de))) - Math.tan(la) * Math.tan(de);
  if (c < -1 || c > 1) return null;
  const ha = Math.acos(c) * 180 / Math.PI, utc = mins => mins + 8 * 60;
  return { rise: utc(720 - 4 * (lng + ha) - eq), set: utc(720 - 4 * (lng - ha) - eq) };
}
const mm2 = n => { n = Math.round(n); return String(Math.floor(n / 60) % 24).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0"); };
const dayCity = di => { const d = S.days[di]; return d && d.city && CITIES[d.city] ? d.city : cityOf(activeTrip()); };

const AI_PREFS = [["photo", "📸 เน้นถ่ายรูปสวย"], ["crowd", "👥 เลี่ยงคนเยอะ"], ["walk", "🚶 เดินน้อย"], ["food", "🍜 เน้นของกิน"], ["kids", "🧒 มีเด็ก/ผู้สูงอายุ"]];
function aiPrefs() { ALL.aiPrefs = ALL.aiPrefs || { pace: "normal", tags: ["photo"] }; return ALL.aiPrefs; }
function soonDialog(title, body) {
  dlg(`<h3 style="margin-top:0">${title}</h3><div class="pw-lock" style="margin-bottom:10px">⏳ กำลังเตรียมเปิดใช้</div><p style="margin:0 0 10px;line-height:1.6">${body}</p><div class="acts"><button class="btn" id="sn-x">เข้าใจแล้ว</button></div>`);
  document.getElementById("sn-x").onclick = () => document.getElementById("dlg").close();
}

function renderAI() {
  const el = document.getElementById("v-ai"); if (!el) return;
  const p = aiPrefs(), days = S.days.map((d, di) => {
    let iso = ""; try { iso = tripISO(di); } catch (e) { }
    const ci = CITIES[dayCity(di)], st = iso && ci ? sunTimes(iso, ci.center[0], ci.center[1]) : null, cr = iso ? cnCrowd(iso) : null;
    return `<div class="ai-day"><b>DAY ${esc(d.no)}</b> <span class="mut">${esc(iso ? thaiDate(iso) : "")} · ${esc(ci ? ci.th : "เมืองอื่น")}</span>
      <div class="ai-line">${st ? `🌅 ขึ้น ${mm2(st.rise)} · แสงเช้าสวย ${mm2(st.rise)}–${mm2(st.rise + 60)} · 🌇 แสงเย็น ${mm2(st.set - 60)}–${mm2(st.set)} · ตก ${mm2(st.set)}` : "ไม่มีข้อมูลเวลาแสงของเมืองนี้"}</div>
      <div class="ai-line">${typeof wxIcon === "function" && wxIcon(di) ? "อากาศ " + wxIcon(di) + " · " : ""}${d.points.length} จุด${cr ? ` · <span class="hol-chip c${cr.lv}" style="display:inline-block;padding:1px 8px">👥 ${esc(cr.txt.replace(/^🇨🇳 /, ""))}</span>` : ""}</div></div>`;
  }).join("");
  el.innerHTML = `<div class="page-h" style="padding-top:4px"><h1 style="font-size:22px">✨ AI & สมาชิก</h1><p class="mut">ส่วนที่มี ⏳ กำลังเตรียมเปิดใช้ ส่วนที่มี ✅ ใช้ได้แล้วในเครื่อง</p></div>
  <div class="card"><div class="panel">
    <h3 style="margin-top:0">🤖 AI จัดเวลาและเส้นทาง <span class="ai-soon">⏳ เร็วๆ นี้</span></h3>
    <p class="mut" style="margin:0 0 8px;font-size:14px">AI จะจัดลำดับสถานที่ให้เดินทางสะดวก เลือกช่วงเวลาถ่ายรูปที่แสงสวย เลี่ยงวันและช่วงคนเยอะ และแนะนำตามอากาศของแต่ละวัน พร้อมรูปตัวอย่าง</p>
    <label class="flab">สไตล์ทริปของคุณ (บันทึกไว้ใช้ตอนเปิดใช้)</label>
    <div class="ai-tags">${AI_PREFS.map(([k, l]) => `<button class="${p.tags.includes(k) ? "on" : ""}" data-aitag="${k}">${l}</button>`).join("")}</div>
    <label class="flab">จังหวะ</label><div class="ai-tags">${[["slow", "สบายๆ"], ["normal", "ปกติ"], ["fast", "แน่นๆ"]].map(([k, l]) => `<button class="${p.pace === k ? "on" : ""}" data-aipace="${k}">${l}</button>`).join("")}</div>
    <div class="acts" style="margin-top:10px"><button class="btn primary" id="ai-plan" style="--c:var(--accent)">🤖 ให้ AI จัดแผนทริปนี้</button></div>
    <h3>✅ ข้อมูลที่ AI จะใช้ (ดูได้แล้วตอนนี้)</h3>
    <p class="mut" style="font-size:12.5px;margin:0 0 6px">เวลาพระอาทิตย์คำนวณจากใจกลางเมือง เป็นค่าประมาณ ใช้วางแผนถ่ายรูปช่วงแสงเช้า-เย็นได้</p>
    ${days}</div></div>
  <div class="card"><div class="panel">
    <h3 style="margin-top:0">🎬 อ่านรีวิวจาก TikTok / 小红书</h3>
    <p class="mut" style="margin:0 0 8px;font-size:14px">วางลิงก์พร้อมข้อความใต้คลิปหรือในโพสต์ที่คุณอ่าน แอปจะหาชื่อสถานที่ที่รู้จักในข้อความให้ แล้วเพิ่มเข้าแผนได้ (แอปไม่ได้ดึงข้อมูลจากลิงก์เอง)</p>
    <textarea class="note-box" id="tk-t" placeholder="วางลิงก์ + ข้อความรีวิว เช่น 成都必去：宽窄巷子、锦里、大熊猫基地…"></textarea>
    <div class="acts" style="margin-top:8px"><button class="btn primary" id="tk-find" style="--c:var(--accent)">✅ หาชื่อสถานที่ในข้อความ</button><button class="btn" id="tk-ai">🤖 ให้ AI อ่านละเอียด ⏳</button></div>
    <div id="tk-out"></div></div></div>
  <div class="card"><div class="panel">
    <h3 style="margin-top:0">🧭 นำทางในแอป <span class="ai-soon">⏳ รอเชื่อม Amap</span></h3>
    <p class="mut" style="margin:0 0 8px;font-size:14px">ดูเส้นทางตามถนนจริง เดิน รถไฟฟ้า แท็กซี่ ในแอปโดยไม่ต้องสลับไป Amap ตอนนี้แสดงระยะเส้นตรงและเวลาโดยประมาณของวันที่เปิดอยู่</p>
    <div id="nv-out">${navEstimateHTML(cur)}</div>
    <div class="acts" style="margin-top:8px"><button class="btn" id="nv-soon">🧭 เปิดนำทางในแอป ⏳</button></div></div></div>
  <div class="card"><div class="panel">
    <h3 style="margin-top:0">🔎 ค้นจาก Amap (คะแนน รีวิว รูป) <span class="ai-soon">⏳ รอเชื่อม Amap</span></h3>
    <p class="mut" style="margin:0 0 8px;font-size:14px">ค้นร้านและที่เที่ยวจากฐานข้อมูล Amap พร้อมคะแนนและรูป ตอนนี้ใช้การค้นในเครื่องและปุ่ม "ค้นใน Amap" ในหน้าเพิ่มสถานที่ได้</p>
    <div class="acts"><button class="btn" id="am-soon">🔎 ค้นจาก Amap ⏳</button><button class="btn ghost" id="am-local">ใช้การค้นในเครื่อง</button></div></div></div>`;
  bindAI();
}
function navEstimateHTML(di) {
  const day = S.days[di]; if (!day) return "";
  const seq = typeof sequence === "function" ? sequence(day).filter(p => p.ll && p.kind !== "air") : [];
  if (seq.length < 2) return `<p class="mut" style="margin:0">วันนี้ยังมีจุดที่มีพิกัดไม่ถึง 2 จุด</p>`;
  const rows = []; for (let i = 1; i < seq.length; i++) {
    const a = seq[i - 1], b = seq[i], d = km(a.ll, b.ll); if (d < .03) continue;
    const walk = Math.round(d * 1.3 / 4.5 * 60), taxi = Math.round(d * 1.3 / 25 * 60 + 5);
    rows.push(`<div class="nv-row"><b>${esc(String(a.name).split(" · ")[0])} → ${esc(String(b.name).split(" · ")[0])}</b><span class="mut">${d.toFixed(1)} กม. (เส้นตรง) · 🚶 ~${walk} นาที · 🚕 ~${taxi} นาที</span></div>`);
  }
  return `<div class="mut" style="font-size:12.5px;margin-bottom:4px">DAY ${esc(day.no)} · เวลาประมาณจากระยะเส้นตรง x1.3 ไม่ใช่เส้นทางจริง</div>${rows.join("")}`;
}
/* หาชื่อสถานที่ที่แอปรู้จักในข้อความที่วาง (ไม่ใช้ AI ไม่ส่งข้อมูลออกนอกเครื่อง) */
function findPlacesInText(text) {
  const t = String(text || ""), tl = t.toLowerCase(), out = [], seen = new Set();
  const push = x => { if (!x.zh || seen.has(x.zh)) return; seen.add(x.zh); out.push(x); };
  /* ชื่อย่อที่คนเขียนในโพสต์: ตัดชื่อเมืองนำหน้า และคำท้ายอย่าง 古街 古镇 景区 (锦里古街→锦里, 成都大熊猫繁育研究基地→大熊猫基地) */
  const zhAliases = zh => {
    const out = new Set([zh]); let a = zh;
    Object.values(CITIES).forEach(c => { if (c.zh && a.startsWith(c.zh) && a.length > c.zh.length + 1) a = a.slice(c.zh.length); });
    out.add(a); out.add(a.replace(/繁育研究基地$/, "基地"));
    [/古街$/, /古镇$/, /风景区$/, /景区$/].forEach(re => { if (re.test(a)) out.add(a.replace(re, "")); });
    const generic = /^(博物馆|博物院|美术馆|公园|广场|大剧院|剧院|图书馆|动物园|植物园|火车站|大学|体育场|古城|古镇|老街|步行街|大街|寺|塔|站)$/;
    return [...out].filter(x => x.length >= 2 && !generic.test(x));
  };
  Object.keys(SUGGEST).forEach(c => SUGGEST[c].forEach(s => {
    const th = String(s.name).split(" (")[0];
    if ((s.zh && zhAliases(s.zh).some(a => t.includes(a))) || (s.en && s.en.length >= 5 && tl.includes(s.en.toLowerCase())) || (th.length >= 4 && t.includes(th)))
      push({ city: c, tag: s.tag, name: s.name, zh: s.zh, en: s.en || "", desc: s.desc || "", ll: suggestLL(s) });
  }));
  Object.keys(typeof POI !== "undefined" ? POI : {}).forEach(c => POI[c].forEach(r => {
    if (r[2] && r[2].length >= 3 && t.includes(r[2])) push({ city: c, tag: "see", name: r[4] || r[3] || r[2], zh: r[2], en: r[3] || "", desc: "", ll: GEO.wgs2gcj([r[0], r[1]]) });
  }));
  return out.slice(0, 40);
}
function bindAI() {
  const g = id => document.getElementById(id), p = aiPrefs();
  document.querySelectorAll("[data-aitag]").forEach(b => b.onclick = () => { const k = b.dataset.aitag, i = p.tags.indexOf(k); if (i >= 0) p.tags.splice(i, 1); else p.tags.push(k); save(); renderAI(); });
  document.querySelectorAll("[data-aipace]").forEach(b => b.onclick = () => { p.pace = b.dataset.aipace; save(); renderAI(); });
  g("ai-plan").onclick = () => soonDialog("🤖 AI จัดแผนทริป", "ฟีเจอร์นี้ต้องเชื่อมบริการ AI ผ่านเซิร์ฟเวอร์ของ Wanla ซึ่งกำลังเตรียม สไตล์ทริปที่เลือกไว้ถูกบันทึกแล้ว และจะใช้ทันทีเมื่อเปิดใช้ ระหว่างนี้ดูเวลาแสงสวยและวันคนเยอะได้ในหน้านี้");
  g("tk-ai").onclick = () => soonDialog("🤖 ให้ AI อ่านรีวิว", "AI จะอ่านข้อความรีวิวที่คุณวาง แล้วสรุปที่เที่ยว ร้าน และเคล็ดลับให้ ฟีเจอร์นี้ต้องเชื่อมบริการ AI ซึ่งกำลังเตรียม ตอนนี้ใช้ปุ่ม \"หาชื่อสถานที่ในข้อความ\" ได้ก่อน (ทำงานในเครื่อง)");
  g("nv-soon").onclick = () => soonDialog("🧭 นำทางในแอป", "จะเปิดใช้หลังเชื่อมต่อ API เส้นทางของ Amap (กำลังติดต่อ Alibaba Cloud) ระหว่างนี้กด \"พาไปเลย\" ที่การ์ดสถานที่เพื่อเปิดแอป Amap หรือใช้รถไฟฟ้าในแอปได้");
  g("am-soon").onclick = () => soonDialog("🔎 ค้นจาก Amap", "จะเปิดใช้หลังเชื่อมต่อ API ค้นหาสถานที่ของ Amap ระหว่างนี้ในหน้าเพิ่มสถานที่ มีปุ่ม \"ค้นใน Amap\" ที่เปิดแอป Amap ค้นให้");
  g("am-local").onclick = () => { show("days"); placeForm(null); };
  g("tk-find").onclick = () => {
    const txt = g("tk-t").value.trim(); if (!txt) return toast("วางข้อความรีวิวก่อน");
    const list = findPlacesInText(txt), links = (txt.match(/https?:\/\/\S+/g) || []).length;
    g("tk-out").innerHTML = `${links ? `<p class="mut" style="font-size:12.5px;margin:8px 0 4px">พบลิงก์ ${links} ลิงก์ (แอปไม่ได้เปิดอ่านลิงก์)</p>` : ""}${list.length ? list.map((x, i) => `<div class="nv-row"><b>${esc(String(x.name).split(" (")[0])}</b><span class="mut">${esc(x.zh)} · ${esc((CITIES[x.city] || {}).th || "")}${x.ll ? "" : " · ไม่มีพิกัด (Amap หาให้ตอนนำทาง)"}</span><button class="btn sm" data-tkadd="${i}">+ เพิ่มเข้า DAY ${esc(S.days[cur].no)}</button></div>`).join("") : `<p class="mut" style="margin:8px 0 0">ไม่พบชื่อสถานที่ที่แอปรู้จัก ลองวางชื่อภาษาจีนของสถานที่ (เช่น 宽窄巷子)</p>`}`;
    g("tk-out").querySelectorAll("[data-tkadd]").forEach(b => b.onclick = () => { const x = list[+b.dataset.tkadd]; S.days[cur].points.push({ tag: x.tag, name: x.name, zh: x.zh, en: x.en, desc: x.desc, ll: x.ll || undefined }); save(); renderDays(); renderHero(); b.disabled = true; b.textContent = "✓ เพิ่มแล้ว"; toast("เพิ่ม " + String(x.name).split(" (")[0] + " แล้ว"); });
  };
}
/* เมนู ⋯ ของสถานที่: นำทางในแอป (ตัวอย่างระยะและเวลาโดยประมาณ จนกว่าจะเชื่อม Amap) */
document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("[data-navin]"); if (!b) return;
  const i = +b.dataset.navin, s = SHEETS[i]; if (!s || !s.prev || !s.prev.ll || !s.p.ll) return;
  const d = km(s.prev.ll, s.p.ll), walk = Math.round(d * 1.3 / 4.5 * 60), taxi = Math.round(d * 1.3 / 25 * 60 + 5);
  DLG_NEXT = () => openSheet(i);
  soonDialog("🧭 นำทางในแอป", `จาก <b>${esc(String(s.prev.name).split(" · ")[0])}</b> ไป <b>${esc(String(s.p.name).split(" · ")[0])}</b><br>ระยะเส้นตรง ${d.toFixed(1)} กม. · เดินราว ${walk} นาที · แท็กซี่ราว ${taxi} นาที (ประมาณ)<br><br>นำทางตามถนนจริงในแอปสำหรับสมาชิกจะเปิดใช้หลังเชื่อมต่อ Amap ระหว่างนี้กด "พาไปเลย" เพื่อเปิดแอป Amap`);
});
