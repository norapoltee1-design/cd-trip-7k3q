/* ===== หน้าเริ่มต้น + สร้างทริปใหม่ (เลือกวันไป-วันกลับ + หลายเมือง) ===== */
const START_KEY = "cd-start-v1";
const cityName = k => (CITIES[k] || {}).th || "เมืองอื่น";
const tripCities = t => (t.cities && t.cities.length ? t.cities : [{ city: cityOf(t), days: t.data.days.length }]);

function startScreen() {
  if (document.getElementById("start")) return;
  const el = document.createElement("div"); el.id = "start"; el.className = "start"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "เริ่มต้นใช้งาน Wanla");
  el.innerHTML = `<div class="st-in">
    <img class="st-logo logo-l" src="brand/Wanla-logo.png" alt="Wanla"><img class="st-logo logo-d" src="brand/Wanla-logo-dark.png" alt="Wanla">
    <p class="st-tag">วางแผนเที่ยวจีนเป็นภาษาไทย<br><span class="mut">แผนที่ออฟไลน์ · รถไฟฟ้า · ปฏิทินวันหยุด · พูดจีน</span></p>
    ${ACCT ? `<p class="st-hi">สวัสดี <b>${esc(ACCT.name || ACCT.email || "")}</b></p>` : ""}
    <div class="st-btns">
      <button class="btn primary" data-st="new" style="--c:var(--accent)">🧳 สร้างทริปใหม่</button>
      ${ACCT ? "" : `<div class="st-row"><button class="btn" data-st="in">เข้าสู่ระบบ</button><button class="btn" data-st="up">สมัครสมาชิก</button></div>`}
      <button class="btn ghost" data-st="demo">ดูทริปตัวอย่าง (เฉิงตู ปีใหม่)</button>
    </div>
    <p class="mut st-note">ไม่ต้องสมัครก็ใช้ได้ สมัครเมื่ออยากแยกข้อมูลของแต่ละคนและซิงก์ข้ามเครื่อง</p></div>`;
  document.body.appendChild(el); document.body.classList.add("ob-open");
  try { localStorage.setItem(START_KEY, "1"); } catch (e) { }
  const close = () => { el.remove(); document.body.classList.remove("ob-open"); };
  el.onclick = e => {
    const b = e.target.closest("[data-st]"); if (!b) return; const k = b.dataset.st; close();
    if (k === "new") tripWizard(); else if (k === "in") authDialog("in"); else if (k === "up") authDialog("up"); else show("days");
  };
}

/* ---------- สร้างทริปใหม่ ---------- */
function tripWizard() {
  const todayISO = isoOf(new Date());
  const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return isoOf(d); };
  let rows = [{ city: "chengdu", days: 5, manual: false }];
  const cityOpts = sel => Object.keys(CITIES).map(k => `<option value="${k}" ${k === sel ? "selected" : ""}>${esc(CITIES[k].th)}</option>`).join("") + `<option value="other" ${sel === "other" ? "selected" : ""}>เมืองอื่น</option>`;
  dlg(`<h3 style="margin-top:0">สร้างทริปใหม่</h3>
    <label class="flab" for="w-n">ชื่อทริป (ไม่ใส่ก็ได้)</label><input class="fld" id="w-n" maxlength="40" placeholder="เช่น ตะลุยเสฉวน">
    <div class="row2"><div><label class="flab" for="w-a">วันไป</label><input class="fld" id="w-a" type="date" value="${todayISO}"></div><div><label class="flab" for="w-b">วันกลับ</label><input class="fld" id="w-b" type="date" value="${addDays(todayISO, 4)}"></div></div>
    <div class="w-sum" id="w-sum"></div>
    <label class="flab">เมืองที่จะไป</label><div id="w-rows"></div>
    <button class="btn" id="w-add" type="button">+ เพิ่มเมือง</button>
    <div class="au-err" id="w-err" role="alert"></div>
    <div class="acts" style="margin-top:12px"><button class="btn primary" id="w-ok" style="--c:var(--accent)">สร้างทริป</button><button class="btn" id="w-x">ยกเลิก</button></div>`);
  const g = id => document.getElementById(id);
  const total = () => { const a = g("w-a").value, b = g("w-b").value; if (!/^\d{4}-\d{2}-\d{2}$/.test(a) || !/^\d{4}-\d{2}-\d{2}$/.test(b)) return 0; return Math.round((parseISO(b) - parseISO(a)) / 864e5) + 1; };
  const spread = () => { const n = Math.max(0, total()); const base = Math.floor(n / rows.length), extra = n % rows.length; rows.forEach((r, i) => { r.days = base + (i < extra ? 1 : 0); r.manual = false; }); };
  const draw = () => {
    const n = total(), sum = rows.reduce((a, r) => a + (+r.days || 0), 0);
    g("w-sum").innerHTML = n < 1 ? `<span style="color:#B8261D">วันกลับต้องไม่ก่อนวันไป</span>` : n > 30 ? `<span style="color:#B8261D">ทริปยาวสุด 30 วัน</span>` : `รวม <b>${n}</b> วัน${rows.length > 1 ? ` · ใส่แล้ว ${sum} วัน${sum === n ? " ✓" : sum > n ? ` (เกิน ${sum - n})` : ` (เหลือ ${n - sum})`}` : ""}`;
    g("w-rows").innerHTML = rows.map((r, i) => `<div class="w-row"><span class="w-no">${i + 1}</span><select class="fld" data-wc="${i}" aria-label="เมืองที่ ${i + 1}">${cityOpts(r.city)}</select><input class="fld" data-wd="${i}" type="number" inputmode="numeric" min="1" max="30" value="${r.days}" aria-label="จำนวนวัน"><span class="w-u">วัน</span>${rows.length > 1 ? `<button class="btn sm ghost" data-wr="${i}" type="button" aria-label="ลบเมืองนี้">✕</button>` : ""}</div>`).join("");
    g("w-rows").querySelectorAll("[data-wc]").forEach(s => s.onchange = () => { rows[+s.dataset.wc].city = s.value; });
    g("w-rows").querySelectorAll("[data-wd]").forEach(s => s.oninput = () => { rows[+s.dataset.wd].days = parseInt(s.value, 10) || 0; rows[+s.dataset.wd].manual = true; refreshSum(); });
    g("w-rows").querySelectorAll("[data-wr]").forEach(b => b.onclick = () => { rows.splice(+b.dataset.wr, 1); spread(); draw(); });
    g("w-add").style.display = rows.length >= 6 ? "none" : "";
  };
  const refreshSum = () => { const n = total(), sum = rows.reduce((a, r) => a + (+r.days || 0), 0); g("w-sum").innerHTML = n < 1 ? `<span style="color:#B8261D">วันกลับต้องไม่ก่อนวันไป</span>` : `รวม <b>${n}</b> วัน${rows.length > 1 ? ` · ใส่แล้ว ${sum} วัน${sum === n ? " ✓" : sum > n ? ` (เกิน ${sum - n})` : ` (เหลือ ${n - sum})`}` : ""}`; };
  g("w-a").onchange = () => { if (g("w-b").value < g("w-a").value) g("w-b").value = g("w-a").value; spread(); draw(); };
  g("w-b").onchange = () => { spread(); draw(); };
  g("w-add").onclick = () => { rows.push({ city: "chengdu", days: 1, manual: false }); spread(); draw(); };
  g("w-x").onclick = () => $("#dlg").close();
  spread(); draw();
  g("w-ok").onclick = () => {
    const err = t => { g("w-err").textContent = t || ""; }, n = total(), sum = rows.reduce((a, r) => a + (+r.days || 0), 0);
    if (n < 1) return err("วันกลับต้องไม่ก่อนวันไป"); if (n > 30) return err("ทริปยาวสุด 30 วัน");
    if (rows.some(r => r.days < 1)) return err("แต่ละเมืองต้องมีอย่างน้อย 1 วัน");
    if (sum !== n) return err("จำนวนวันของทุกเมืองรวมกันต้องเท่ากับ " + n + " วัน (ตอนนี้ " + sum + ")");
    const start = g("w-a").value, plan = rows.map(r => ({ city: r.city, days: r.days }));
    const name = g("w-n").value.trim() || (plan.length === 1 ? cityName(plan[0].city) + " " + n + " วัน" : plan.map(p => cityName(p.city)).filter((x, i, a) => a.indexOf(x) === i).join(" – "));
    const data = blankData(start, n); let k = 0;
    plan.forEach(p => { for (let j = 0; j < p.days; j++, k++) { const d = data.days[k]; d.city = p.city; if (plan.length > 1) d.title = cityName(p.city) + " · วันที่ " + (j + 1); } });
    const nt = { id: uid("t"), name, start, city: plan[0].city, cities: plan, data };
    ALL.trips.push(nt); save(); $("#dlg").close(); openTrip(nt.id); toast("สร้างทริปแล้ว กด \"+ เพิ่มสถานที่\" เพื่อเริ่มใส่ข้อมูล");
  };
}
