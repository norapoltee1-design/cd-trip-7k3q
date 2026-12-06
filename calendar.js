/* ===== แท็บ "ปฏิทิน": ทั้งปี · แนะนำวันลา · รายการวันหยุด (ใช้ข้อมูลและฟังก์ชันจาก holidays.js) ===== */
const CALP = { tab: "year", max: 4 };
const CAL_TABS = [["year", "📅 ทั้งปี"], ["leave", "💡 แนะนำวันลา"], ["list", "📋 รายการ"]];
const calLegend = `<div class="cal-leg"><i class="th"></i>วันหยุดไทย <i class="cn"></i>วันหยุดจีน <i class="cnw"></i>จีนทำงานชดเชย <i class="my"></i>ของฉัน <i class="lv"></i>วันที่ควรลา <i class="win"></i>ช่วงหยุดยาว <i class="trip"></i>ทริปนี้</div>`;

function calCells(y, m, today, ta, tb, sel, leaveSet) {
  const lead = new Date(Date.UTC(y, m, 1)).getUTCDay(), dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  let s = ""; for (let i = 0; i < lead; i++) s += `<span class="cd e"></span>`;
  for (let d = 1; d <= dim; d++) {
    const iso = y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"), w = dow(iso);
    const cls = ["cd", (w === 0 || w === 6) ? "wk" : "", thHolOn(iso) ? "th" : "", cnHolOn(iso) ? "cn" : "", CN_WORK.includes(iso) ? "cnw" : "", myHolOn(iso) ? "my" : "", ta && iso >= ta && iso <= tb ? "trip" : "", iso === today ? "today" : "", sel && iso >= sel.a && iso <= sel.b ? "win" : "", leaveSet.has(iso) ? "lv" : "", CAL.day === iso ? "pick" : ""].filter(Boolean).join(" ");
    s += `<button class="${cls}" data-cd="${iso}" aria-label="${d} ${CAL_MONTH[m]}">${d}</button>`;
  }
  return s;
}
function calCtx() {
  let ta = "", tb = ""; try { ta = tripISO(0); tb = tripISO(S.days.length - 1); } catch (e) { }
  return { today: n2iso(Math.floor(Date.now() / 864e5)), ta, tb, sel: CAL.sel, leaveSet: new Set(CAL.sel ? CAL.sel.leave : []) };
}
function calInfoHTML() {
  if (!CAL.day) return "";
  const i = CAL.day, parts = [], t = thHolOn(i), c = cnCrowd(i), my = myHolOn(i), x = calCtx();
  if (t) parts.push("🇹🇭 " + t); if (c) parts.push(c.txt); if (my) parts.push("⭐ " + my); if (x.leaveSet.has(i)) parts.push("🟡 ควรลาวันนี้");
  return `<div class="cal-info"><b>${esc(thaiDate(i))}</b> ${parts.length ? esc(parts.join(" · ")) : "ไม่มีวันหยุด"}</div>`;
}
const yearNav = () => `<div class="cal-head"><button class="btn sm" data-cy="-1" aria-label="ปีก่อน">‹</button><b>ปี ${CAL.y + 543}</b><button class="btn sm" data-cy="1" aria-label="ปีถัดไป">›</button></div>`;
const monthGrid = (m, big) => { const x = calCtx(); return `<div class="cal-grid${big ? "" : " mini"}">${CAL_DOW.map((w, i) => `<span class="cw${i === 0 || i === 6 ? " wk" : ""}">${w}</span>`).join("")}${calCells(CAL.y, m, x.today, x.ta, x.tb, x.sel, x.leaveSet)}</div>`; };

function calYearHTML() {
  return `${yearNav()}${calInfoHTML()}${calLegend}<div class="yr-grid">${CAL_MONTH.map((n, m) => `<div class="mm"><button class="mm-t" data-cmo="${m}">${n}</button>${monthGrid(m, false)}</div>`).join("")}</div>`;
}
function calMonthPageHTML() {
  return `<button class="btn sm" data-back="1" style="margin-bottom:8px">← ทั้งปี</button>
    <div class="cal-head"><button class="btn sm" data-cm="-1" aria-label="เดือนก่อน">‹</button><b>${CAL_MONTH[CAL.m]} ${CAL.y + 543}</b><button class="btn sm" data-cm="1" aria-label="เดือนถัดไป">›</button></div>
    ${monthGrid(CAL.m, true)}${calInfoHTML()}${calLegend}`;
}
function calLeaveHTML() {
  const sg = leaveSuggestions(CAL.y, CALP.max), sel = CAL.sel;
  return `${yearNav()}
    <p style="margin:0 0 8px">ลาน้อยวัน แต่ได้หยุดยาว นับเสาร์-อาทิตย์และวันหยุดราชการไทย (รวมวันชดเชย)</p>
    <label class="flab" for="cl-max">ลาได้ไม่เกิน</label><select class="fld" id="cl-max" style="max-width:180px">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === CALP.max ? "selected" : ""}>${n} วัน</option>`).join("")}</select>
    ${sel ? `<div class="cal-head"><b>${CAL_MONTH[CAL.m]} ${CAL.y + 543}</b></div>${monthGrid(CAL.m, true)}${calInfoHTML()}<p class="mut" style="font-size:12.5px;margin:6px 0 10px">🟡 = วันที่ควรลา · แถบเหลืองอ่อน = ช่วงที่ได้หยุดติดกัน</p>` : `<p class="mut" style="font-size:13px">แตะตัวเลือกด้านล่างเพื่อดูบนปฏิทิน</p>`}
    ${sg.length ? sg.map((s, si) => `<div class="sg-card"><div class="sg-h"><b>${esc(s.name)}</b> <span class="mut">${esc(thaiDate(s.at))}</span></div>${s.opts.map((o, oi) => `<button class="sg-opt${sel && sel.a === o.a && sel.b === o.b ? " on" : ""}" data-sg="${si}.${oi}"><span class="sg-l">ลา ${o.L} วัน</span><span class="sg-t">หยุด <b>${o.total}</b> วัน · ${esc(thaiDate(o.a))} – ${esc(thaiDate(o.b))}</span><span class="sg-d">ลาวันที่ ${esc(o.leave.map(i => +i.slice(8)).join(", "))}</span></button>`).join("")}</div>`).join("") : `<p class="mut">ไม่พบช่วงที่ลาน้อยแล้วหยุดยาวในปีนี้</p>`}
    <p class="mut" style="font-size:12.5px;margin:6px 0 0">วันพุทธและวันชดเชยอาจต่างจากประกาศจริงเล็กน้อย ตรวจกับประกาศ ครม. · ปี 2028 ยังไม่มีข้อมูลวันพุทธ</p>`;
}
function calPageHTML() {
  calInit();
  const on = CALP.tab === "month" ? "year" : CALP.tab;
  return `<div class="page-h"><h1>ปฏิทินวันหยุด</h1><p class="mut">ไทย · จีน · วันสำคัญของฉัน · วางแผนวันลา</p></div>
    <div class="seg" role="tablist">${CAL_TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === on}" class="${k === on ? "on" : ""}" data-ct="${k}">${l}</button>`).join("")}</div>
    <div class="card"><div class="panel">${CALP.tab === "year" ? calYearHTML() : CALP.tab === "month" ? calMonthPageHTML() : CALP.tab === "leave" ? calLeaveHTML() : ""}${CALP.tab === "list" ? "" : ""}</div></div>
    ${CALP.tab === "list" ? holidayCardHTML() : ""}`;
}
function renderCal() {
  const el = document.getElementById("v-cal"); if (!el) return;
  const y = window.scrollY; el.innerHTML = calPageHTML(); calBindPage(); window.scrollTo(0, y);
}
function calBindPage() {
  const el = document.getElementById("v-cal");
  el.querySelectorAll("[data-ct]").forEach(b => b.onclick = () => { CALP.tab = b.dataset.ct; CAL.day = null; renderCal(); });
  el.querySelectorAll("[data-cy]").forEach(b => b.onclick = () => { CAL.y += +b.dataset.cy; CAL.sel = null; CAL.day = null; renderCal(); });
  el.querySelectorAll("[data-cmo]").forEach(b => b.onclick = () => { CAL.m = +b.dataset.cmo; CALP.tab = "month"; CAL.day = null; renderCal(); window.scrollTo(0, 0); });
  el.querySelectorAll("[data-cm]").forEach(b => b.onclick = () => { CAL.m += +b.dataset.cm; if (CAL.m < 0) { CAL.m = 11; CAL.y--; } if (CAL.m > 11) { CAL.m = 0; CAL.y++; } CAL.day = null; renderCal(); });
  el.querySelectorAll("[data-back]").forEach(b => b.onclick = () => { CALP.tab = "year"; renderCal(); });
  el.querySelectorAll("[data-cd]").forEach(b => b.onclick = () => { CAL.day = CAL.day === b.dataset.cd ? null : b.dataset.cd; renderCal(); });
  el.querySelectorAll("[data-sg]").forEach(b => b.onclick = () => {
    const [si, oi] = b.dataset.sg.split(".").map(Number), o = leaveSuggestions(CAL.y, CALP.max)[si].opts[oi];
    CAL.sel = CAL.sel && CAL.sel.a === o.a && CAL.sel.b === o.b ? null : o; if (CAL.sel) { const d = parseISO(o.a); CAL.m = d.getMonth(); CAL.y = d.getFullYear(); } renderCal();
  });
  const mx = document.getElementById("cl-max"); if (mx) mx.onchange = () => { CALP.max = +mx.value; CAL.sel = null; renderCal(); };
  if (CALP.tab === "list") bindHolidayCard();
}
