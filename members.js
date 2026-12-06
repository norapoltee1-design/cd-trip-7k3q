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
let AI_UNDO = null;   // แผนก่อนให้ AI จัด (กดย้อนกลับได้จนกว่าจะปิดแอป)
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
    <h3 style="margin-top:0">🤖 AI จัดเวลาและเส้นทาง</h3>
    <p class="mut" style="margin:0 0 8px;font-size:14px">AI จัดลำดับสถานที่ให้เดินทางสะดวก วางจุดถ่ายรูปช่วงแสงสวย เลี่ยงช่วงคนเยอะ แนะนำเวลาอยู่แต่ละที่ และย้ายที่ข้ามวันได้ถ้าคุ้มกว่า ดูแผนก่อนแล้วค่อยกดใช้</p>
    <label class="flab">สไตล์ทริปของคุณ</label>
    <div class="ai-tags">${AI_PREFS.map(([k, l]) => `<button class="${p.tags.includes(k) ? "on" : ""}" data-aitag="${k}">${l}</button>`).join("")}</div>
    <label class="flab">จังหวะ</label><div class="ai-tags">${[["slow", "สบายๆ"], ["normal", "ปกติ"], ["fast", "แน่นๆ"]].map(([k, l]) => `<button class="${p.pace === k ? "on" : ""}" data-aipace="${k}">${l}</button>`).join("")}</div>
    <div class="acts" style="margin-top:10px;flex-wrap:wrap"><button class="btn primary" id="ai-plan" style="--c:var(--accent)">🤖 ให้ AI จัดแผนทริปนี้</button>${AI_UNDO ? `<button class="btn" id="ai-undo">↩ ย้อนเป็นแผนเดิม</button>` : ""}</div>
    <p class="mut" style="font-size:12px;margin:6px 0 0">ส่งชื่อสถานที่ วันที่ และเมืองของทริปไปให้ AI (Claude ของ Anthropic) ประมวลผล ไม่ส่งอีเมลหรือข้อมูลส่วนตัว · ต้องเข้าสู่ระบบ · จำกัดจำนวนครั้งต่อวัน/เดือน</p>
    <h3>✅ ข้อมูลที่ AI จะใช้ (ดูได้แล้วตอนนี้)</h3>
    <p class="mut" style="font-size:12.5px;margin:0 0 6px">เวลาพระอาทิตย์คำนวณจากใจกลางเมือง เป็นค่าประมาณ ใช้วางแผนถ่ายรูปช่วงแสงเช้า-เย็นได้</p>
    ${days}</div></div>
  <div class="card"><div class="panel">
    <h3 style="margin-top:0">🎬 อ่านรีวิวจาก TikTok / 小红书</h3>
    <p class="mut" style="margin:0 0 8px;font-size:14px">วางลิงก์พร้อมข้อความใต้คลิปหรือในโพสต์ที่คุณอ่าน แอปจะหาชื่อสถานที่ที่รู้จักในข้อความให้ แล้วเพิ่มเข้าแผนได้ (แอปไม่ได้ดึงข้อมูลจากลิงก์เอง)</p>
    <textarea class="note-box" id="tk-t" placeholder="วางลิงก์ + ข้อความรีวิว เช่น 成都必去：宽窄巷子、锦里、大熊猫基地…"></textarea>
    <div class="acts" style="margin-top:8px"><button class="btn primary" id="tk-find" style="--c:var(--accent)">✅ หาชื่อสถานที่ในข้อความ</button><button class="btn" id="tk-ai">🤖 ให้ AI อ่านละเอียด</button></div>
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
  g("ai-plan").onclick = aiPlanStart;
  if (g("ai-undo")) g("ai-undo").onclick = aiUndo;
  g("tk-ai").onclick = () => aiReviewStart(g("tk-t").value.trim());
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

/* ===== AI จริง: Claude ผ่าน Supabase Edge Function "ai" (supabase/functions/ai) =====
   คีย์ Anthropic อยู่ที่เซิร์ฟเวอร์เท่านั้น แอปส่งแค่โทเคนล็อกอิน + ข้อมูลทริป/ข้อความที่ผู้ใช้วาง
   เซิร์ฟเวอร์นับโควตาต่อบัญชี (supabase/ai.sql) */
const AI_ERR = {
  sign_in: "ต้องเข้าสู่ระบบบัญชีออนไลน์ก่อน (แท็บบัญชี)",
  quota_day: "วันนี้ใช้ AI ครบโควตาแล้ว ลองใหม่พรุ่งนี้",
  quota_month: "เดือนนี้ใช้ AI ครบโควตาแล้ว",
  not_configured: "ระบบ AI ยังไม่ได้ตั้งค่าที่เซิร์ฟเวอร์ (ยังไม่ได้ใส่คีย์ AI)",
  not_deployed: "ยังไม่ได้ติดตั้งระบบ AI ที่เซิร์ฟเวอร์",
  quota_check: "ระบบนับโควตายังไม่พร้อม (ยังไม่ได้รัน ai.sql)",
  busy: "AI มีคนใช้เยอะ ลองใหม่อีกสักครู่",
  refusal: "AI ไม่รับคำขอนี้ ลองแก้ข้อความแล้วส่งใหม่",
  too_long: "ข้อมูลยาวเกินไป ลองแบ่งให้สั้นลง",
  too_few_places: "ต้องมีสถานที่ในทริปอย่างน้อย 2 ที่",
  empty_text: "วางข้อความรีวิวก่อน",
  net: "เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ต (ในจีนอาจต้องใช้ eSIM/VPN)",
  timeout: "AI ใช้เวลานานเกินไป ลองใหม่อีกครั้ง"
};
const aiErrText = c => AI_ERR[c] || "AI ทำงานไม่สำเร็จ (" + c + ")";
async function aiCall(payload) {
  if (!cloudOn() || !ACCT || ACCT.demo) throw { code: "sign_in" };
  let tok; try { tok = await acctToken(); } catch (e) { throw { code: e && e.net ? "net" : "sign_in" }; }
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 170000);
  let r;
  try {
    r = await fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/functions/v1/ai", {
      method: "POST", signal: ctl.signal,
      headers: { Authorization: "Bearer " + tok, apikey: CFG.supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
  } catch (e) { throw { code: e && e.name === "AbortError" ? "timeout" : "net" }; }
  finally { clearTimeout(t); }
  let j = null; try { j = await r.json(); } catch (e) { }
  if (r.status === 404) throw { code: "not_deployed" };
  if (!r.ok || !j || !j.ok) throw { code: (j && j.error) || (r.status === 401 ? "sign_in" : "http_" + r.status) };
  return j;
}
function aiWait(title, sub) {
  dlg(`<h3 style="margin-top:0">${title}</h3><div class="ai-wait"><span class="ai-spin" aria-hidden="true"></span><span>${sub}</span></div><p class="mut" style="font-size:12.5px;margin:10px 0 0">ปิดหน้าต่างนี้ได้ ผลจะขึ้นเมื่อเสร็จ</p>`);
}
function aiFail(title, e) {
  const c = (e && e.code) || "ai_failed";
  dlg(`<h3 style="margin-top:0">${title}</h3><p style="line-height:1.6;margin:0 0 12px">${esc(aiErrText(c))}</p><div class="acts">${c === "sign_in" ? `<button class="btn primary" id="ai-go-acct" style="--c:var(--accent)">ไปหน้าบัญชี</button>` : ""}<button class="btn" id="ai-x">ปิด</button></div>`);
  const d = document.getElementById("dlg");
  document.getElementById("ai-x").onclick = () => d.close();
  const ga = document.getElementById("ai-go-acct"); if (ga) ga.onclick = () => { d.close(); show("acct"); };
}
const aiLeftText = l => l && l.day_left != null ? `เหลือใช้วันนี้ ${l.day_left} ครั้ง · เดือนนี้ ${l.month_left} ครั้ง` : "";
const aiLL = ll => Array.isArray(ll) ? [+(+ll[0]).toFixed(5), +(+ll[1]).toFixed(5)] : null;
const aiName = p => String(p.name || p.zh || "").split(" · ")[0].split(" (")[0];

/* ----- AI จัดแผนทริป ----- */
function aiTripPayload() {
  const ids = {};
  const days = S.days.map((d, di) => {
    let iso = ""; try { iso = tripISO(di); } catch (e) { }
    const key = dayCity(di), ci = CITIES[key], st = iso && ci ? sunTimes(iso, ci.center[0], ci.center[1]) : null, cr = iso && typeof cnCrowd === "function" ? cnCrowd(iso) : null;
    const hotel = [d.start, d.end].find(h => h && h.kind === "hotel");
    return {
      day: di, date: iso, city: ci ? key + " " + ci.zh : (d.title || ""), start: d.startTime || "09:00",
      hotel: hotel ? { name: hotel.zh || aiName(hotel), ll: aiLL(hotel.ll) } : null,
      sun: st ? { rise: mm2(st.rise), set: mm2(st.set) } : null, crowd: cr ? cr.txt : "",
      places: d.points.map((p, pi) => ({ p, pi })).filter(x => !x.p.kind || x.p.kind === "stop").map(({ p, pi }) => {
        const id = "d" + di + "p" + pi; ids[id] = { di, pi, p };
        return { id, name: aiName(p), zh: p.zh || "", type: p.tag || "", ll: aiLL(p.ll), stay: p.stay != null && p.stay !== "" ? +p.stay : null, fixed: p.at || null };
      })
    };
  });
  return { trip: { title: (activeTrip() && activeTrip().name) || "", days }, ids };
}
/* ตรวจผลจาก AI: ทุก id ต้องอยู่ครั้งเดียว id ที่ไม่รู้จักทิ้ง id ที่หายไปคืนวันเดิมท้ายรายการ */
function aiCheckPlan(res, ids) {
  const seen = new Set(), days = S.days.map(() => ({ items: [], tips: [] }));
  (res.days || []).forEach(d => {
    const di = +d.day; if (!days[di]) return;
    days[di].tips = (d.tips || []).map(String).slice(0, 3);
    (d.items || []).forEach(it => { if (ids[it.id] && !seen.has(it.id)) { seen.add(it.id); days[di].items.push({ id: it.id, stay: Math.max(10, Math.min(300, Math.round(+it.stay || 0))) || null, why: String(it.why || "").slice(0, 80) }); } });
  });
  Object.keys(ids).forEach(id => { if (!seen.has(id)) days[ids[id].di].items.push({ id, stay: null, why: "" }); });
  return { summary: String(res.summary || ""), days };
}
async function aiPlanStart() {
  if (gated("ai")) { show("ai"); return; }
  const { trip, ids } = aiTripPayload();
  if (Object.keys(ids).length < 2) return aiFail("🤖 AI จัดแผนทริป", { code: "too_few_places" });
  aiWait("🤖 AI กำลังจัดแผน…", "ดูระยะทาง แสง และวันคนเยอะ ใช้เวลาราว 30–90 วินาที");
  let j; try { j = await aiCall({ mode: "plan", trip, prefs: aiPrefs() }); } catch (e) { return aiFail("🤖 AI จัดแผนทริป", e); }
  aiPlanPreview(aiCheckPlan(j.result || {}, ids), ids, j.left);
}
function aiPlanPreview(plan, ids, left) {
  const body = plan.days.map((d, di) => {
    if (!d.items.length && !d.tips.length) return "";
    const rows = d.items.map((it, n) => { const x = ids[it.id]; return `<li><b>${n + 1}. ${esc(aiName(x.p))}</b>${x.di !== di ? ` <span class="ai-mv">↪ ย้ายจาก DAY ${esc(S.days[x.di].no)}</span>` : ""}<br><span class="mut">${esc(it.why)}${it.stay ? ` · อยู่ ~${fmtMin(it.stay)}` : ""}</span></li>`; }).join("");
    return `<div class="ai-pd"><div class="ai-pd-h">DAY ${esc(S.days[di].no)} <span class="mut">${esc(S.days[di].title || "")}</span></div><ol>${rows}</ol>${d.tips.map(t => `<div class="ai-tip">💡 ${esc(t)}</div>`).join("")}</div>`;
  }).join("");
  dlg(`<h3 style="margin-top:0">🤖 แผนที่ AI แนะนำ</h3>${plan.summary ? `<p style="margin:0 0 8px;line-height:1.6">${esc(plan.summary)}</p>` : ""}<div class="ai-prev">${body}</div>
    <p class="mut" style="font-size:12px;margin:8px 0">${esc(aiLeftText(left))}${left ? " · " : ""}เวลาเปิด-ปิดและราคา ตรวจกับสถานที่อีกครั้ง</p>
    <div class="acts"><button class="btn primary" id="ai-ok" style="--c:var(--accent)">✅ ใช้แผนนี้</button><button class="btn" id="ai-x">ยังไม่ใช้</button></div>`);
  const d = document.getElementById("dlg");
  document.getElementById("ai-x").onclick = () => d.close();
  document.getElementById("ai-ok").onclick = () => { aiApplyPlan(plan, ids); d.close(); };
}
function aiApplyPlan(plan, ids) {
  AI_UNDO = JSON.stringify(S.days.map(d => ({ points: d.points, aiTips: d.aiTips })));
  const fixed = S.days.map(d => d.points.map((p, pi) => ({ p, pi })).filter(x => x.p.kind && x.p.kind !== "stop"));
  S.days.forEach((d, di) => {
    const pts = plan.days[di].items.map(it => { const p = Object.assign({}, ids[it.id].p); if (it.stay) p.stay = it.stay; return p; });
    fixed[di].forEach(x => pts.splice(Math.min(x.pi, pts.length), 0, x.p));   // สนามบิน/จุดพิเศษ คงตำแหน่งเดิม
    d.points = pts;
    if (plan.days[di].tips.length) d.aiTips = plan.days[di].tips; else delete d.aiTips;
  });
  save(); renderAll(); if (typeof renderAI === "function" && view === "ai") renderAI();
  toast("ใช้แผนจาก AI แล้ว · ย้อนกลับได้ในหน้า AI & สมาชิก");
}
function aiUndo() {
  if (!AI_UNDO) return;
  const old = JSON.parse(AI_UNDO);
  S.days.forEach((d, i) => { if (!old[i]) return; d.points = old[i].points; if (old[i].aiTips) d.aiTips = old[i].aiTips; else delete d.aiTips; });
  AI_UNDO = null; save(); renderAll(); renderAI(); toast("ย้อนเป็นแผนเดิมแล้ว");
}
/* เคล็ดลับจาก AI ใต้หัววัน */
function aiTipsHTML(day) {
  return day && day.aiTips && day.aiTips.length ? `<div class="ai-tips-day">${day.aiTips.map(t => `<div>🤖 ${esc(t)}</div>`).join("")}</div>` : "";
}

/* ----- AI อ่านรีวิว (ข้อความที่ผู้ใช้วางเอง) ----- */
async function aiReviewStart(text) {
  if (gated("ai")) { show("ai"); return; }
  if (!text) return toast("วางข้อความรีวิวก่อน");
  const cities = [...new Set(S.days.map((d, i) => dayCity(i)).filter(Boolean))];
  aiWait("🤖 AI กำลังอ่านรีวิว…", "หาชื่อสถานที่ ร้าน และเคล็ดลับ ใช้เวลาราว 10–30 วินาที");
  let j; try { j = await aiCall({ mode: "review", text: text.slice(0, 6000), cities }); } catch (e) { return aiFail("🤖 ให้ AI อ่านรีวิว", e); }
  const res = j.result || {}, list = (res.places || []).filter(x => x && x.zh).slice(0, 25).map(x => {
    const known = findPlacesInText(x.zh).find(k => k.zh === x.zh || k.zh.includes(x.zh) || x.zh.includes(k.zh));
    return { tag: ["see", "eat", "shop", "cafe"].includes(x.tag) ? x.tag : "see", name: x.name_th || x.zh, zh: x.zh, en: x.en || "", tip: x.tip || "", city: x.city || "", ll: known ? known.ll : null };
  });
  document.getElementById("dlg").close();
  const out = document.getElementById("tk-out"); if (!out) return;
  out.innerHTML = `<div class="ai-rv">${res.summary ? `<p style="margin:8px 0 6px">🤖 ${esc(res.summary)}</p>` : ""}${list.length ? list.map((x, i) => `<div class="nv-row"><b>${TAGI[x.tag] || ""} ${esc(x.name)}</b><span class="mut">${esc(x.zh)}${x.en ? " · " + esc(x.en) : ""}${x.ll ? "" : " · Amap หาตำแหน่งให้ตอนนำทาง"}</span>${x.tip ? `<span style="font-size:13px">💡 ${esc(x.tip)}</span>` : ""}<button class="btn sm" data-airv="${i}">+ เพิ่มเข้า DAY ${esc(S.days[cur].no)}</button></div>`).join("") : `<p class="mut">AI ไม่พบชื่อสถานที่ในข้อความนี้</p>`}<p class="mut" style="font-size:12px;margin:6px 0 0">${esc(aiLeftText(j.left))}</p></div>`;
  out.querySelectorAll("[data-airv]").forEach(b => b.onclick = () => {
    const x = list[+b.dataset.airv];
    S.days[cur].points.push({ tag: x.tag, name: x.name, zh: x.zh, en: x.en, desc: x.tip, ll: x.ll || undefined });
    save(); renderDays(); renderHero(); b.disabled = true; b.textContent = "✓ เพิ่มแล้ว"; toast("เพิ่ม " + x.name + " แล้ว");
  });
  out.scrollIntoView({ block: "nearest" });
}