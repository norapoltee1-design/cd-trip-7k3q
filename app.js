/* ===== state (เก็บในเครื่อง) ===== */
const KEY = "cd-trip-v1";
const clone = o => JSON.parse(JSON.stringify(o));
const fresh = () => ({ days: clone(DAYS), notes: {}, expenses: [] });
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
if (!S || !Array.isArray(S.days) || S.days.length !== DAYS.length) S = fresh();
S.notes = S.notes || {}; S.expenses = S.expenses || [];
let storageOK = true;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOK = false; toast("บันทึกในเครื่องไม่ได้"); } }

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
function copy(t) {
  const done = () => toast("คัดลอกแล้ว");
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, () => fallbackCopy(t, done));
  else fallbackCopy(t, done);
}
function fallbackCopy(t, done) { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); done(); } catch (e) { toast("คัดลอกไม่ได้"); } a.remove(); }

/* ===== helpers ===== */
const IC = {
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  nav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 21 3l-8 18-2-8z"/></svg>',
  g: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>',
  cp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>'
};
function km(a, b) {
  const R = 6371, t = Math.PI / 180, dLat = (b[1] - a[1]) * t, dLng = (b[0] - a[0]) * t;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const fmtKm = d => d < 1 ? "~" + Math.max(10, Math.round(d * 100) * 10) + " ม." : "~" + (d < 10 ? d.toFixed(1) : Math.round(d)) + " กม.";
const TAG = { eat: "กิน", shop: "ช้อป", see: "เที่ยว", cafe: "คาเฟ่" };
const TAGI = { eat: "🍜", shop: "🛍️", see: "⛩️", cafe: "☕" };
const amapOpen = p => p.link || (p.ll ? markerUrl(p.ll, p.zh) : "https://uri.amap.com/search?keyword=" + enc(p.zh) + "&callnative=1");
const googleOpen = p => p.ll ? GEO.googleUrl(p.ll) : "https://www.google.com/maps/search/?api=1&query=" + enc(p.zh);
const navMode = (a, b, mode) => `https://uri.amap.com/navigation?from=${a.ll[0]},${a.ll[1]},${enc(a.zh)}&to=${b.ll[0]},${b.ll[1]},${enc(b.zh)}&mode=${mode}&policy=1&coordinate=gaode&callnative=1`;

function sequence(day) {
  const s = [];
  if (day.start) s.push(Object.assign({}, day.start, { leg: undefined, legText: undefined }));
  day.points.forEach(p => s.push(Object.assign({ kind: "stop" }, p)));
  if (day.end) s.push(Object.assign({}, day.end));
  let n = 0; s.forEach(p => { if (p.kind === "stop") p.no = ++n; });
  return s;
}

/* ===== map (SVG ออฟไลน์) ===== */
function drawMap(day, seq) {
  const W = 640, H = 480, P = 56;
  const extras = (day.extra || []).filter(p => p.ll).map(p => Object.assign({}, p));
  const all = seq.filter(p => p.ll).concat(extras);
  if (all.length < 1) return "";
  const lats = all.map(p => p.ll[1]), lngs = all.map(p => p.ll[0]);
  const latC = (Math.min(...lats) + Math.max(...lats)) / 2, kx = Math.cos(latC * Math.PI / 180);
  const minX = Math.min(...lngs) * kx, maxX = Math.max(...lngs) * kx, minY = -Math.max(...lats), maxY = -Math.min(...lats);
  const spanX = Math.max(maxX - minX, 1e-4), spanY = Math.max(maxY - minY, 1e-4);
  const s = Math.min((W - 2 * P) / spanX, (H - 2 * P) / spanY);
  const ox = (W - spanX * s) / 2, oy = (H - spanY * s) / 2;
  const proj = ll => [ox + (ll[0] * kx - minX) * s, oy + (-ll[1] - minY) * s];
  const nodes = [];
  all.forEach(p => {
    const key = p.ll.join(",") + p.kind;
    let n = nodes.find(n => n.key === key);
    if (!n) { n = { key, p, xy: proj(p.ll) }; nodes.push(n); }
    p._n = n;
  });
  nodes.forEach((n, i) => {
    for (let it = 0; it < 40; it++) {
      let moved = false;
      for (let j = 0; j < i; j++) {
        const o = nodes[j].xy, dx = n.xy[0] - o[0], dy = n.xy[1] - o[1], d = Math.hypot(dx, dy);
        if (d < 27) { const a = d > .01 ? Math.atan2(dy, dx) : i * 1.7; n.xy = [o[0] + Math.cos(a) * 28, o[1] + Math.sin(a) * 28]; moved = true; }
      }
      if (!moved) break;
    }
    n.xy = [Math.min(W - 22, Math.max(22, n.xy[0])), Math.min(H - 22, Math.max(22, n.xy[1]))];
  });
  const placed = seq.filter(p => p._n);
  let halo = "", line = "";
  for (let i = 1; i < placed.length; i++) {
    const a = placed[i - 1]._n.xy, b = placed[i]._n.xy;
    if (a[0] === b[0] && a[1] === b[1]) continue;
    const fl = placed[i].leg === "flight", dr = placed[i].leg === "drive";
    let d;
    if (fl || dr) {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], k = fl ? .22 : .1;
      d = `M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${(mx - dy * k).toFixed(1)},${(my + dx * k).toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}`;
    } else d = `M${a[0].toFixed(1)},${a[1].toFixed(1)} L${b[0].toFixed(1)},${b[1].toFixed(1)}`;
    const col = fl ? "var(--sky)" : day.c;
    halo += `<path d="${d}" fill="none" stroke="var(--halo)" stroke-width="7" stroke-linecap="round" opacity=".7"/>`;
    line += `<path d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" opacity=".35"/><path class="route-anim" d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`;
  }
  let m = "";
  nodes.forEach(n => {
    const p = n.p, [x, y] = n.xy, X = x.toFixed(1), Y = y.toFixed(1);
    if (p.kind === "hotel") m += `<g><rect x="${(x - 12).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="24" height="24" rx="7" fill="var(--jade)" stroke="var(--halo)" stroke-width="2.5"/><text class="m-num" x="${X}" y="${(y + 4).toFixed(1)}" text-anchor="middle">H</text></g>`;
    else if (p.kind === "air") m += `<g><rect x="${(x - 21).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="42" height="24" rx="7" fill="var(--sky)" stroke="var(--halo)" stroke-width="2.5"/><text class="m-num" x="${X}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${esc(p.code)}</text></g>`;
    else if (p.kind === "extra") m += `<g><circle cx="${X}" cy="${Y}" r="11" fill="var(--map)" stroke="var(--muted)" stroke-width="2" stroke-dasharray="3 2"/><text class="m-num" x="${X}" y="${(y + 4).toFixed(1)}" text-anchor="middle" style="fill:var(--muted)">+</text></g>`;
    else m += `<g class="mk" data-no="${p.no}"><circle cx="${X}" cy="${Y}" r="18" fill="transparent"/><circle cx="${X}" cy="${Y}" r="13" fill="${day.c}" stroke="var(--halo)" stroke-width="2.5"/><text class="m-num" x="${X}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${p.no}</text></g>`;
  });
  let labs = "";
  if (nodes.length <= 6) nodes.forEach(n => {
    const p = n.p, [x, y] = n.xy;
    if (nodes.some(o => o !== n && Math.hypot(o.xy[0] - x, o.xy[1] - y) < 64)) return;
    const name = p.kind === "air" ? p.name : String(p.name).split(" · ")[0];
    const right = x < W * .6, dx = p.kind === "air" ? 27 : 19;
    labs += `<text class="m-lab" x="${(right ? x + dx : x - dx).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${right ? "start" : "end"}">${esc(name)}</text>`;
  });
  const kmPerPx = km([minX / kx, -maxY], [(minX + 100 / s) / kx, -maxY]) / 100;
  const nice = [.1, .2, .5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  const bk = nice.filter(v => v / kmPerPx <= 130).pop() || .1, bp = bk / kmPerPx;
  const scale = `<g transform="translate(${(W - bp - 20).toFixed(1)},${H - 30})"><rect x="-8" y="-16" width="${(bp + 16).toFixed(1)}" height="28" rx="8" fill="var(--surface)" opacity=".9"/><path d="M0,0 v6 h${bp.toFixed(1)} v-6" fill="none" stroke="var(--fg)" stroke-width="1.6"/><text class="m-grid" x="${(bp / 2).toFixed(1)}" y="-4" text-anchor="middle" style="fill:var(--fg);opacity:1">${bk < 1 ? bk * 1000 + " ม." : bk + " กม."}</text></g>`;
  const north = `<g transform="translate(30,34)"><circle r="16" fill="var(--surface)" opacity=".9"/><path d="M0,-10 L5,5 L0,2 L-5,5 Z" fill="var(--fg)"/></g>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="แผนที่เส้นทาง ${esc(day.date)}"><defs><radialGradient id="bg-${day.id}" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="var(--map)"/><stop offset="1" stop-color="var(--map-2)"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#bg-${day.id})"/>${halo}${line}${m}${labs}${north}${scale}</svg>`;
}

/* ===== views ===== */
let cur = 0, view = "days", editing = false;
const pad = n => n;

function tripDayIndex() {
  const t0 = new Date(2026, 11, 31), n = new Date(), t1 = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.round((t1 - t0) / 86400000);
}
function renderHero() {
  const di = tripDayIndex();
  $("#hero-sub").textContent = di < 0 ? `อีก ${-di} วันก่อนออกเดินทาง` : di <= 5 ? `วันนี้คือ DAY ${di} · ${S.days[di].title}` : "ทริปจบแล้ว ขอบคุณที่ใช้ด้วยกัน";
  const stops = S.days.reduce((a, d) => a + d.points.length, 0);
  $("#stats").innerHTML = `<span class="stat"><b>6</b>วัน</span><span class="stat"><b>${stops}</b>จุดเที่ยว</span><span class="stat"><b>4</b>เที่ยวบิน</span><span class="stat"><b>2</b>ที่พัก</span>`;
}
function renderChips() {
  $("#chips").innerHTML = S.days.map((d, i) => `<button class="chip ${i === cur ? "on" : ""}" data-i="${i}" style="--c:${d.c}"><span class="d">${esc(d.short)}</span><span class="t">${esc(d.title)}</span></button>`).join("");
  const on = $("#chips .on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest" });
}

function stopHTML(p, prev, i, total, isExtra) {
  const k = p.kind || "stop";
  const badge = k === "hotel" ? "H" : k === "air" ? esc(p.code) : k === "extra" ? "+" : p.no;
  const cls = k === "hotel" ? "hotel" : k === "air" ? "air" : k === "extra" ? "extra" : "";
  const tag = p.tag ? `<span class="tag ${p.tag}">${TAGI[p.tag] || ""} ${TAG[p.tag]}</span>` : k === "hotel" ? `<span class="tag">ที่พัก</span>` : "";
  const hint = metroHintFor(p);
  let metro = "";
  if (hint) metro = `<div class="metro-line"><span class="mdot"></span><span>ใกล้ <b>${esc(hint.st)}</b> ${esc(hint.lines)} · ${esc(hint.note)} <span class="status ${hint.status}">${hint.status === "src" ? "จากแหล่งข้อมูล ยังไม่ตรวจ Amap" : "ยังไม่ตรวจ"}</span></span></div>`;
  let acts = "", more = "";
  if (k !== "air" || p.code === "CTU") {
    acts += `<a class="btn primary" href="${esc(amapOpen(p))}" target="_blank" rel="noopener">${IC.pin}นำทางใน Amap</a>`;
    acts += `<a class="btn" href="${esc(googleOpen(p))}" target="_blank" rel="noopener">${IC.g}Google</a>`;
    more += `<button class="chipbtn" data-copy="${esc(p.zh)}">${IC.cp}ชื่อจีน</button>`;
    if (k !== "air") more += `<button class="chipbtn" data-ask="${esc(p.zh)}">💬 ถามทาง</button>`;
  }
  if (prev && prev.ll && p.ll && prev.kind !== "air" && k !== "air") {
    const d = km(prev.ll, p.ll);
    if (d > .03) {
      const from = prev.kind === "hotel" ? "ที่พัก" : prev.no || "จุดก่อน";
      if (d < 1.5) more += `<a class="chipbtn" href="${esc(navMode(prev, p, "walk"))}" target="_blank" rel="noopener">🚶 เดินจาก ${from}</a>`;
      else {
        more += `<a class="chipbtn" href="${esc(navMode(prev, p, "bus"))}" target="_blank" rel="noopener">🚇 รถไฟฟ้า/บัส จาก ${from}</a>`;
        more += `<a class="chipbtn" href="${esc(navMode(prev, p, "car"))}" target="_blank" rel="noopener">🚕 แท็กซี่</a>`;
      }
    }
  }
  const dk = S.days[cur].id + "|" + p.zh, isDone = k === "stop" && S.done && S.done[dk];
  let ed = "";
  if (editing && !isExtra && k === "stop") {
    ed = `<div class="edit-row"><button class="btn sm" data-mv="-1" data-i="${i}" ${i === 0 ? "disabled" : ""}>↑</button><button class="btn sm" data-mv="1" data-i="${i}" ${i === total - 1 ? "disabled" : ""}>↓</button><button class="btn sm ghost" data-del="${i}">ลบ</button></div>`;
  }
  if (isExtra) ed = `<div class="edit-row"><button class="btn sm primary" data-addx="${i}">+ เพิ่มเข้าแผนวันนี้</button></div>`;
  const bdg = k === "stop" ? `<button class="badge ${isDone ? "done" : ""}" data-done="${esc(dk)}" aria-label="ไปแล้ว" aria-pressed="${!!isDone}">${isDone ? "✓" : badge}</button>` : `<span class="badge ${cls}">${badge}</span>`;
  return `<li class="stop ${isDone ? "is-done" : ""}" id="${k === "stop" ? "stop-" + p.no : ""}" style="--c:${S.days[cur].c}">${bdg}<div class="body"><div class="top-row"><span class="name">${esc(p.name)}</span>${tag}</div><div class="cn">${esc(p.zh)}</div><p class="desc">${esc(p.desc || "")}</p>${metro}${acts ? `<div class="acts">${acts}</div>` : ""}${more ? `<div class="more">${more}</div>` : ""}${ed}</div></li>`;
}
function legHTML(prev, p) {
  if (p.leg === "flight") return `<li class="leg flight">✈ ${esc(p.legText || "")}</li>`;
  if (!prev || !prev.ll || !p.ll) return "";
  const d = km(prev.ll, p.ll);
  if (d < .03) return "";
  return `<li class="leg">${esc(p.legText || fmtKm(d) + " เส้นตรง")}</li>`;
}

function renderDays() {
  const day = S.days[cur], seq = sequence(day);
  const withLl = seq.filter(p => p.ll);
  const allLink = withLl.length ? "https://uri.amap.com/marker?markers=" + withLl.map(p => `${p.ll[0]},${p.ll[1]},${enc(p.zh)}`).join("|") + "&coordinate=gaode&callnative=1" : "";
  let items = "";
  seq.forEach((p, i) => {
    const prev = i > 0 ? seq[i - 1] : null;
    if (prev) items += legHTML(prev, p);
    const stopIdx = p.kind === "stop" ? p.no - 1 : -1;
    items += stopHTML(p, prev, stopIdx, day.points.length, false);
  });
  let extras = "";
  if (day.extra && day.extra.length) extras = `<div class="section-title">ตัวเลือกเพิ่มเติม (คาเฟ่ใกล้เคียง)</div><ul class="list">${day.extra.map((p, i) => stopHTML(Object.assign({ kind: "extra" }, p), null, i, 0, true)).join("")}</ul>`;
  const note = S.notes[day.id] || "";
  const stopsAll = day.points.length, doneN = day.points.filter(p => S.done && S.done[day.id + "|" + p.zh]).length;
  const prog = stopsAll ? `<div class="prog"><div class="prog-bar"><i style="width:${Math.round(doneN / stopsAll * 100)}%"></i></div><span>ไปแล้ว ${doneN}/${stopsAll} จุด · แตะเลขที่การ์ดเพื่อติ๊ก</span></div>` : "";
  const pager = `<div class="pager">${cur > 0 ? `<button class="btn" data-go="${cur - 1}">← ${esc(S.days[cur - 1].short)}</button>` : "<span></span>"}${cur < S.days.length - 1 ? `<button class="btn primary" style="--c:${S.days[cur + 1].c}" data-go="${cur + 1}">${esc(S.days[cur + 1].short)} ${esc(S.days[cur + 1].title)} →</button>` : ""}</div>`;
  $("#v-days").innerHTML = `<div class="card" style="--c:${day.c}">
    <div class="day-head"><span class="no">DAY ${esc(day.no)}</span><h2>${esc(day.title)}</h2><p>${esc(day.date)} · ${esc(day.sum)}</p>${prog}</div>
    <div class="mapbox">${drawMap(day, seq)}</div>
    <div class="toolbar" style="--c:${day.c}">
      ${allLink ? `<a class="btn primary" href="${esc(allLink)}" target="_blank" rel="noopener">${IC.pin}เปิดทั้งวันใน Amap</a>` : ""}
      <button class="btn" id="b-edit">${editing ? "เสร็จการแก้ไข" : "แก้ไขลำดับ"}</button>
      <button class="btn" id="b-add">+ เพิ่มสถานที่</button>
    </div></div>
    ${day.note ? `<div class="warn" style="margin-top:12px">${esc(day.note)}</div>` : ""}
    <ul class="list">${items}</ul>${extras}
    <div class="section-title">โน้ตของวันนี้</div>
    <textarea class="note-box" id="daynote" placeholder="จดอะไรไว้ก็ได้ เช่น ร้านที่อยากแวะ เวลานัด">${esc(note)}</textarea>${pager}`;
  const ta = $("#daynote"); ta.oninput = () => { S.notes[day.id] = ta.value; save(); };
}

function renderMap() {
  const day = S.days[cur], seq = sequence(day);
  const rows = [];
  for (let i = 1; i < seq.length; i++) {
    const a = seq[i - 1], b = seq[i];
    if (!a.ll || !b.ll || b.leg === "flight") continue;
    const d = km(a.ll, b.ll); if (d < .03) continue;
    rows.push(`<tr><td>${esc(a.no || (a.kind === "hotel" ? "H" : a.code || ""))} → ${esc(b.no || (b.kind === "hotel" ? "H" : b.code || ""))}</td><td>${esc(String(b.name).split(" · ")[0])}</td><td>${esc(b.legText || fmtKm(d))}</td></tr>`);
  }
  $("#v-map").innerHTML = `<div class="card"><div class="day-head" style="--c:${day.c}"><span class="no">DAY ${esc(day.no)}</span><h2>${esc(day.title)}</h2></div><div class="mapbox">${drawMap(day, seq)}</div>
    <div class="panel"><p style="margin:0 0 8px;color:var(--muted);font-size:13px">ผังเส้นตรงแบบย่อ ไม่ใช่ถนนจริง ใช้ดูลำดับและระยะคร่าวๆ เท่านั้น กดปุ่มในแท็บ "วัน" เพื่อนำทางจริง</p>
    <table class="tbl">${rows.join("") || "<tr><td>ไม่มีข้อมูลเส้นทางภาคพื้น</td></tr>"}</table></div></div>
    <div class="section-title">ทั้งทริป</div><ul class="list">${S.days.map((d, i) => `<li class="stop" style="--c:${d.c}"><span class="badge">${esc(d.no)}</span><div class="body"><div class="name">${esc(d.title)}</div><div class="cn">${esc(d.date)}</div><div class="acts"><button class="btn sm" data-go="${i}">ดูวันนี้</button></div></div></li>`).join("")}</ul>`;
}

function renderMetro() {
  const W = 640, H = 300;
  const pos = { L2: [90, 130, 550, 130], L1: [320, 40, 320, 130], L3: [550, 130, 320, 250] };
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="ผังรถไฟฟ้าย่อ"><rect width="${W}" height="${H}" rx="16" fill="var(--map)"/>`;
  svg += `<path d="M90,130 L550,130" stroke="${METRO_LINES[1].c}" stroke-width="9" stroke-linecap="round"/>`;
  svg += `<path d="M320,30 L320,130" stroke="${METRO_LINES[0].c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 14"/><path d="M320,30 L320,130" stroke="${METRO_LINES[0].c}" stroke-width="9" stroke-linecap="round" opacity=".5"/>`;
  svg += `<path d="M550,130 L550,200 L320,250" stroke="${METRO_LINES[2].c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 14"/><path d="M550,130 L550,200 L320,250" fill="none" stroke="${METRO_LINES[2].c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".5"/>`;
  const st = [[90, 130, "人民公园", "People's Park"], [320, 130, "天府广场", "Tianfu Sq."], [550, 130, "春熙路", "Chunxi Rd."], [320, 250, "高升桥", "Gaoshengqiao"]];
  st.forEach(([x, y, zh, en]) => { svg += `<circle cx="${x}" cy="${y}" r="12" fill="var(--surface)" stroke="var(--fg)" stroke-width="3"/><text x="${x}" y="${y + 34}" text-anchor="middle" class="m-lab">${zh}</text><text x="${x}" y="${y + 49}" text-anchor="middle" class="m-grid" style="opacity:1">${en}</text>`; });
  svg += `<text x="320" y="24" text-anchor="middle" class="m-grid" style="opacity:1">สาย 1 ไปทางเหนือ/ใต้ (สถานีอื่นยังไม่ใส่)</text></svg>`;
  const hints = [];
  S.days.forEach(d => d.points.concat(d.extra || []).forEach(p => { const h = metroHintFor(p); if (h) hints.push({ p, h, d }); }));
  const hotel = HOTEL_CD;
  $("#v-metro").innerHTML = `<div class="card"><div class="panel"><h3>ผังรถไฟฟ้าเฉิงตูแบบย่อ</h3>
    <div class="warn">ผังนี้เป็นภาพประกอบเฉพาะสถานีที่เกี่ยวกับทริป ไม่ใช่ผังทางการและไม่ครบทุกสถานี ข้อมูลทางออกและสายที่ติดป้าย "ยังไม่ตรวจ" ต้องเช็กใน Amap ก่อนใช้จริง</div>
    ${svg}
    <div class="acts" style="margin-top:12px"><a class="btn" href="${esc(markerUrl(hotel.ll, hotel.zh))}" target="_blank" rel="noopener">${IC.pin}ที่พัก (Amap)</a></div>
    </div></div>
    <div class="section-title">สถานีใกล้สถานที่ในทริป</div>
    <ul class="list">${hints.map(({ p, h, d }) => `<li class="stop" style="--c:${d.c}"><span class="badge">${esc(d.no)}</span><div class="body"><div class="name">${esc(String(p.name).split(" · ")[0])}</div><div class="cn">${esc(p.zh)}</div><div class="metro-line"><span class="mdot"></span><span><b>${esc(h.st)}</b> ${esc(h.lines)} · ${esc(h.note)} <span class="status ${h.status}">${h.status === "src" ? "จากแหล่งข้อมูล ยังไม่ตรวจ Amap" : "ยังไม่ตรวจ"}</span></span></div><div class="acts"><button class="btn sm ghost" data-copy="${esc(h.st + "站")}">${IC.cp}คัดลอกชื่อสถานี</button><a class="btn sm" href="${esc(amapOpen(p))}" target="_blank" rel="noopener">${IC.pin}Amap</a></div></div></li>`).join("")}</ul>
    <div class="section-title">แหล่งที่มาของข้อมูลสถานี</div>
    <div class="card"><div class="panel">${METRO_SRC.map(s => `<div><a href="${esc(s.url)}" target="_blank" rel="noopener" style="text-decoration:underline">${esc(s.label)}</a></div>`).join("")}</div></div>`;
}

const BOOKINGS = [
  ["31 ธ.ค.", "CZ5096 BKK → CAN (ออก 15:05 ถึง 19:00)"],
  ["31 ธ.ค.", "CZ3413 CAN → CTU (ออก 20:30 ถึงราว 23:00)"],
  ["31 ธ.ค. – 2 ม.ค.", "โรงแรม 鑫源酒店 (春熙路太古里店) 2 คืน"],
  ["2 – 3 ม.ค.", "Beautiful Scenery Hotel ปี้เผิงโกว 1 คืน"],
  ["3 – 4 ม.ค.", "โรงแรม 鑫源酒店 1 คืน"],
  ["4 ม.ค.", "CZ5794 CTU → SZX (ออก 19:35 ถึง 22:10)"],
  ["5 ม.ค.", "CZ8075 SZX → BKK (ออก 09:10 ถึง 11:10)"]
];
const CHECKLIST = [
  "ติดตั้ง Alipay และผูกบัตรต่างประเทศ (ตรวจวิธีล่าสุดก่อนไป)",
  "เตรียม eSIM/ซิมต่างประเทศหรือ VPN (เผื่อใช้ Google Maps, LINE)",
  "ดาวน์โหลดแผนที่ออฟไลน์เฉิงตูใน Amap",
  "ติดตั้งแอปนี้ลงหน้าจอโฮม และทดสอบในโหมดเครื่องบิน",
  "พาสปอร์ต และตรวจเงื่อนไขวีซ่า/เข้าเมืองล่าสุดจากแหล่งทางการ",
  "เงินสดหยวนสำรองจำนวนหนึ่ง",
  "พาวเวอร์แบงก์ในกระเป๋าถือ (ห้ามเช็กอินใต้ท้องเครื่อง)",
  "เก็บหลักฐานจองตั๋วเครื่องบินและที่พักไว้ในเครื่อง",
  "เสื้อผ้ากันหนาวสำหรับปี้เผิงโกว (หุบเขาหิมะ)"
];
function renderNotes() {
  const total = S.expenses.reduce((a, e) => a + (+e.amt || 0), 0);
  S.checks = S.checks || {};
  const hotels = [{ n: "ที่พักในเฉิงตู (31 ธ.ค. – 2 ม.ค., 3 – 4 ม.ค.)", zh: HOTEL_CD.zh }, { n: "ที่พักปี้เผิงโกว (2 – 3 ม.ค.)", zh: HOTEL_BPG.zh }];
  const done = CHECKLIST.filter((_, i) => S.checks[i]).length;
  $("#v-notes").innerHTML = `
  <div class="card"><div class="panel"><h3>เช็กลิสต์ก่อนเดินทาง <span style="font-weight:400;font-size:14px;color:var(--muted)">${done}/${CHECKLIST.length}</span></h3>
    ${CHECKLIST.map((t, i) => `<label class="chk"><input type="checkbox" data-chk="${i}" ${S.checks[i] ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div></div>
  <div class="section-title">การ์ดโชว์ (ยื่นให้แท็กซี่หรือโชว์ตอนเช็กอิน)</div>
  <div class="card"><div class="panel">${hotels.map((h, i) => `<div style="margin-bottom:12px"><div style="font-size:13px;color:var(--muted)">${esc(h.n)}</div><div class="cn" style="font-size:18px;color:var(--fg)">${esc(h.zh)}</div><div class="acts"><button class="btn sm" data-show="${i}">โชว์ตัวใหญ่</button><button class="btn sm ghost" data-copy="${esc(h.zh)}">${IC.cp}คัดลอก</button></div></div>`).join("")}
    <p style="margin:0;font-size:12px;color:var(--muted)">ยังไม่มีที่อยู่ถนนในข้อมูล ให้ใช้ปุ่ม Amap ในการ์ดที่พักแทน</p></div></div>
  <div class="section-title">เบอร์ฉุกเฉิน</div>
  <div class="card"><div class="panel"><table class="tbl"><tr><td>ตำรวจ</td><td><a href="tel:110" style="text-decoration:underline">110</a></td></tr><tr><td>รถพยาบาล</td><td><a href="tel:120" style="text-decoration:underline">120</a></td></tr><tr><td>ดับเพลิง</td><td><a href="tel:119" style="text-decoration:underline">119</a></td></tr></table>
    <label style="font-size:13px;color:var(--muted);display:block;margin-top:10px">เบอร์สถานกงสุลไทย/ประกันเดินทาง (กรอกเองหลังตรวจจากแหล่งทางการ)</label>
    <input class="fld" id="emg" placeholder="เช่น ชื่อ + เบอร์โทร" value="${esc(S.emg || "")}"></div></div>
  <div class="section-title">การจอง</div>
  <div class="card"><div class="panel"><table class="tbl">${BOOKINGS.map(b => `<tr><td>${esc(b[0])}</td><td style="text-align:left;font-weight:400">${esc(b[1])}</td></tr>`).join("")}</table></div></div>
  <div class="section-title">ค่าใช้จ่าย</div>
  <div class="card"><div class="panel">
    <div class="row2"><input class="fld" id="e-n" placeholder="รายการ"><input class="fld" id="e-a" type="number" inputmode="decimal" placeholder="จำนวน (¥)"></div>
    <button class="btn primary" id="e-add" style="--c:var(--accent)">เพิ่มรายการ</button>
    <table class="tbl" style="margin-top:10px">${S.expenses.map((e, i) => `<tr><td>${esc(e.n)}</td><td>¥${(+e.amt).toLocaleString()} <button class="btn sm ghost" data-ex="${i}" aria-label="ลบ">✕</button></td></tr>`).join("")}<tr><td><b>รวม</b></td><td>¥${total.toLocaleString()}</td></tr></table>
  </div></div>
  <div class="section-title">เรื่องควรรู้</div>
  <div class="card"><div class="panel"><div class="warn">Google Maps ใช้ในจีนแผ่นดินใหญ่ได้เฉพาะเมื่อมี eSIM/ซิมต่างประเทศหรือ VPN ปุ่ม Amap เป็นปุ่มหลัก ปุ่ม Google Maps เป็นตัวรอง แอปนี้ทำงานออฟไลน์ได้เอง แต่ลิงก์แผนที่ต้องมีเน็ต</div></div></div>
  <div class="section-title">สำรองข้อมูล</div>
  <div class="card"><div class="panel"><p style="margin:0 0 10px;font-size:14px;color:var(--muted)">ข้อมูลที่แก้ไขเก็บไว้ในเครื่อง ถ้าติดตั้งลงหน้าจอโฮมแล้ว ข้อมูลใน Safari จะไม่ตามมา ให้คัดลอกข้อมูลสำรองไว้ก่อนย้ายเสมอ</p>
    <div class="acts"><button class="btn" id="bk-exp">คัดลอกข้อมูลสำรอง</button><button class="btn" id="bk-imp">นำเข้าข้อมูลสำรอง</button><button class="btn ghost" id="bk-rst">รีเซ็ตเป็นค่าเริ่มต้น</button></div></div></div>`;
  $("#emg").oninput = e => { S.emg = e.target.value; save(); };
  $("#e-add").onclick = () => { const n = $("#e-n").value.trim(), a = parseFloat($("#e-a").value); if (!n || isNaN(a)) return toast("กรอกรายการและจำนวน"); S.expenses.push({ n, amt: a }); save(); renderNotes(); };
  $("#bk-exp").onclick = () => { copy(JSON.stringify(S)); };
  $("#bk-imp").onclick = () => {
    dlg(`<h3 style="margin-top:0">นำเข้าข้อมูลสำรอง</h3><textarea class="note-box" id="imp-t" placeholder="วางข้อมูลที่คัดลอกไว้"></textarea><div class="acts" style="margin-top:12px"><button class="btn primary" id="imp-ok" style="--c:var(--accent)">นำเข้า</button><button class="btn" id="imp-x">ยกเลิก</button></div>`);
    $("#imp-x").onclick = () => $("#dlg").close();
    $("#imp-ok").onclick = () => { try { const o = JSON.parse($("#imp-t").value); if (!Array.isArray(o.days) || o.days.length !== DAYS.length) throw 0; S = o; S.notes = S.notes || {}; S.expenses = S.expenses || []; save(); $("#dlg").close(); renderAll(); toast("นำเข้าแล้ว"); } catch (e) { toast("ข้อมูลไม่ถูกต้อง"); } };
  };
  $("#bk-rst").onclick = () => { if (confirm("รีเซ็ตแผนและโน้ตทั้งหมดเป็นค่าเริ่มต้น? ย้อนกลับไม่ได้")) { S = fresh(); save(); renderAll(); toast("รีเซ็ตแล้ว"); } };
}

/* ===== ภาษา ===== */
let langPlace = "";
function placeList() {
  const seen = new Set(), out = [{ zh: HOTEL_CD.zh, name: "ที่พักในเมือง" }];
  S.days.forEach(d => d.points.forEach(p => { if (p.zh && !seen.has(p.zh)) { seen.add(p.zh); out.push({ zh: p.zh, name: String(p.name).split(" · ")[0] }); } }));
  return out;
}
function renderLang() {
  const pl = placeList();
  if (!langPlace || !pl.some(p => p.zh === langPlace)) langPlace = pl[0].zh;
  $("#v-lang").innerHTML = `<div class="card"><div class="panel"><h3>ภาษาจีนที่ใช้บ่อย</h3>
    <p style="margin:0 0 10px;font-size:14px;color:var(--muted)">แตะประโยคเพื่อเปิดตัวใหญ่ให้คนจีนดู หรือกดฟังเสียง ประโยคที่มี [สถานที่นี้] จะใส่ชื่อจีนของสถานที่ที่เลือกให้</p>
    <label style="font-size:13px;color:var(--muted)">สถานที่ที่จะถามถึง</label>
    <select class="fld" id="lang-place">${pl.map(p => `<option value="${esc(p.zh)}" ${p.zh === langPlace ? "selected" : ""}>${esc(p.name)} · ${esc(p.zh)}</option>`).join("")}</select></div></div>
    ${PHRASES.map((g, gi) => `<div class="section-title">${esc(g.title)}</div><ul class="list">${g.items.map((ph, ii) => { const f = fillPhrase(ph, langPlace); return `<li><button class="phrase" data-pg="${gi}" data-pi="${ii}"><span class="p-th">${esc(ph.th)}</span><span class="p-zh">${esc(f.zh)}</span><span class="p-py">${esc(f.py)}</span></button></li>`; }).join("")}</ul>`).join("")}`;
  $("#lang-place").onchange = e => { langPlace = e.target.value; renderLang(); };
}
function showPhrase(f) {
  const canSpeak = "speechSynthesis" in window;
  dlg(`<div class="big-zh">${esc(f.zh)}</div><div class="big-py">${esc(f.py)}</div><div class="big-th">${esc(f.th)}</div>
    <div class="acts" style="margin-top:14px">${canSpeak ? `<button class="btn primary" id="ph-say" style="--c:var(--accent)">ฟังเสียง</button>` : ""}<button class="btn" id="ph-cp">คัดลอก</button><button class="btn ghost" id="ph-x">ปิด</button></div>`);
  $("#ph-x").onclick = () => $("#dlg").close();
  $("#ph-cp").onclick = () => copy(f.zh);
  const say = $("#ph-say");
  if (say) say.onclick = () => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(f.zh); u.lang = "zh-CN"; u.rate = .85; speechSynthesis.speak(u); } catch (e) { toast("เล่นเสียงไม่ได้"); } };
}

function dlg(html) { const d = $("#dlg"); d.innerHTML = html; if (!d.open) d.showModal(); }

function addPlaceDialog() {
  dlg(`<h3 style="margin-top:0">เพิ่มสถานที่ใน DAY ${esc(S.days[cur].no)}</h3>
    <input class="fld" id="a-n" placeholder="ชื่อที่แสดง (ไทย/อังกฤษ)"><input class="fld" id="a-z" placeholder="ชื่อภาษาจีน (ใช้ค้นใน Amap)">
    <input class="fld" id="a-ll" placeholder="พิกัด Amap: ลองจิจูด,ละติจูด (ไม่ใส่ก็ได้)"><input class="fld" id="a-d" placeholder="โน้ตสั้นๆ">
    <select class="fld" id="a-t"><option value="see">เที่ยว</option><option value="eat">กิน</option><option value="shop">ช้อป</option><option value="cafe">คาเฟ่</option></select>
    <div class="acts"><button class="btn primary" id="a-ok" style="--c:var(--accent)">เพิ่ม</button><button class="btn" id="a-x">ยกเลิก</button></div>`);
  $("#a-x").onclick = () => $("#dlg").close();
  $("#a-ok").onclick = () => {
    const name = $("#a-n").value.trim(), zh = $("#a-z").value.trim() || name;
    if (!name) return toast("ใส่ชื่อสถานที่");
    const p = { tag: $("#a-t").value, name, zh, desc: $("#a-d").value.trim() };
    const t = $("#a-ll").value.trim();
    if (t) { const m = t.split(/[,\s]+/).map(Number); if (m.length === 2 && m.every(isFinite) && m[0] > 70 && m[0] < 140 && m[1] > 0 && m[1] < 56) p.ll = m; else return toast("พิกัดไม่ถูกต้อง ต้องเป็นลองจิจูด,ละติจูด"); }
    S.days[cur].points.push(p); save(); $("#dlg").close(); renderDays();
  };
}

function renderAll() { renderHero(); renderChips(); renderDays(); renderMap(); renderMetro(); renderLang(); renderNotes(); }
function show(v) {
  view = v;
  document.querySelectorAll(".view").forEach(e => e.classList.toggle("on", e.id === "v-" + v));
  document.querySelectorAll(".tab").forEach(e => e.classList.toggle("on", e.dataset.v === v));
  $("#chips").classList.toggle("hide", v === "metro" || v === "notes" || v === "lang");
  window.scrollTo(0, 0);
}

document.addEventListener("change", e => {
  const c = e.target; if (c.dataset && c.dataset.chk !== undefined) { S.checks = S.checks || {}; S.checks[c.dataset.chk] = c.checked; save(); renderNotes(); }
});
document.addEventListener("click", e => {
  const mk = e.target.closest(".mk");
  if (mk && mk.dataset.no) {
    if (view !== "days") show("days");
    const el = document.getElementById("stop-" + mk.dataset.no);
    if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1400); }
    return;
  }
  const t = e.target.closest("button,a"); if (!t) return;
  if (t.dataset.done) { S.done = S.done || {}; S.done[t.dataset.done] = !S.done[t.dataset.done]; if (!S.done[t.dataset.done]) delete S.done[t.dataset.done]; save(); const y = window.scrollY; renderDays(); window.scrollTo(0, y); return; }
  if (t.classList.contains("chip")) { cur = +t.dataset.i; editing = false; renderChips(); renderDays(); renderMap(); return; }
  if (t.classList.contains("tab")) return show(t.dataset.v);
  if (t.dataset.copy) return copy(t.dataset.copy);
  if (t.dataset.show) { const h = [HOTEL_CD, HOTEL_BPG][+t.dataset.show]; return showPhrase({ zh: h.zh, py: "", th: "ที่พักของฉัน · กรุณาพาไปที่นี่" }); }
  if (t.dataset.ask) return showPhrase(fillPhrase(PHRASES[0].items[0], t.dataset.ask));
  if (t.dataset.pg) return showPhrase(fillPhrase(PHRASES[+t.dataset.pg].items[+t.dataset.pi], langPlace));
  if (t.dataset.go) { cur = +t.dataset.go; renderChips(); renderDays(); renderMap(); show("days"); return; }
  if (t.dataset.mv) { const i = +t.dataset.i, j = i + +t.dataset.mv, a = S.days[cur].points; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; save(); renderDays(); renderMap(); return; }
  if (t.dataset.del) { const a = S.days[cur].points, i = +t.dataset.del; if (confirm("ลบ \"" + a[i].name + "\" ออกจากแผนวันนี้?")) { a.splice(i, 1); save(); renderDays(); renderMap(); } return; }
  if (t.dataset.addx) { const x = S.days[cur].extra.splice(+t.dataset.addx, 1)[0]; delete x.kind; S.days[cur].points.push(x); save(); renderDays(); renderMap(); toast("เพิ่มเข้าแผนแล้ว"); return; }
  if (t.dataset.ex) { S.expenses.splice(+t.dataset.ex, 1); save(); renderNotes(); return; }
  if (t.id === "b-edit") { editing = !editing; renderDays(); return; }
  if (t.id === "b-add") return addPlaceDialog();
});

{ const di = tripDayIndex(); if (di >= 0 && di <= 5) cur = di; }
renderAll(); show("days");
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
