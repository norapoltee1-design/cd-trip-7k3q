/* รถไฟฟ้า: ค้นเส้นทาง + แผนที่ + สถานีใกล้สถานที่ (ข้อมูลจาก metro-<เมือง>.js / OSM) — สร้างแยกต่อเมือง */
function makeMT(CITY) {
  const METRO = METRO_DATA[CITY], CI = CITIES[CITY];
  const HOP = 2.5, XFER = 5;           // นาที: ค่าประมาณเอง ไม่ใช่ตารางเดินรถจริง
  const st = METRO.stations, lines = METRO.lines;
  const lname = i => lines[i].n || ("สาย " + lines[i].id);
  const lum = c => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const txt = c => lum(c) > .62 ? "#1c1c1c" : "#fff";
  const lchip = i => `<span class="lchip" style="background:${lines[i].c};color:${txt(lines[i].c)}">${esc(lines[i].id)}</span>`;
  const label = s => `${s.e ? s.e + " · " : ""}${s.z}`;

  // กราฟ: โหนด = สถานี×สาย
  const adj = new Map(), key = (s, l) => s * 64 + l;
  const addE = (a, b, w) => { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push([b, w]); adj.get(b).push([a, w]); };
  lines.forEach((L, li) => {
    L.edges.forEach(([a, b]) => addE(key(a, li), key(b, li), HOP));
    if (L.loop && L.seq.length > 2) addE(key(L.seq[0], li), key(L.seq[L.seq.length - 1], li), HOP);
  });
  st.forEach((s, si) => { for (let i = 0; i < s.l.length; i++) for (let j = i + 1; j < s.l.length; j++) addE(key(si, s.l[i]), key(si, s.l[j]), XFER); });

  function route(a, b) {
    if (a === b) return null;
    const dist = new Map(), prev = new Map(), pq = [];
    st[a].l.forEach(l => { dist.set(key(a, l), 0); pq.push([0, key(a, l)]); });
    const goal = new Set(st[b].l.map(l => key(b, l)));
    let end = null;
    while (pq.length) {
      pq.sort((x, y) => x[0] - y[0]);
      const [d, u] = pq.shift();
      if (d > (dist.get(u) ?? 1e9)) continue;
      if (goal.has(u)) { end = u; break; }
      for (const [v, w] of adj.get(u) || []) {
        const nd = d + w;
        if (nd < (dist.get(v) ?? 1e9)) { dist.set(v, nd); prev.set(v, u); pq.push([nd, v]); }
      }
    }
    if (end == null) return null;
    const path = []; for (let c = end; c != null; c = prev.get(c)) path.push(c); path.reverse();
    const nodes = path.map(k => [Math.floor(k / 64), k % 64]);
    // รวมเป็นช่วงต่อสาย
    const legs = [];
    nodes.forEach(([s, l], i) => {
      const last = legs[legs.length - 1];
      if (i === 0) { legs.push({ l, stops: [s] }); return; }
      if (nodes[i - 1][0] === s && nodes[i - 1][1] !== l) { legs.push({ l, stops: [s] }); return; }
      last.stops.push(s);
    });
    const real = legs.filter(g => g.stops.length > 1);
    return { legs: real, minutes: Math.round(dist.get(end)), nodes: nodes.map(n => n[0]).filter((s, i, arr) => i === 0 || s !== arr[i - 1]) };
  }

  // สถานีใกล้สถานที่ (ระยะเส้นตรง ใช้พิกัด WGS-84 ที่แปลงจาก Amap)
  function nearest(p) {
    if (!p || !p.ll) return null;
    const w = GEO.gcj2wgs(p.ll);
    let best = -1, bd = 1e9;
    st.forEach((s, i) => { const d = km(w, s.p); if (d < bd) { bd = d; best = i; } });
    return { i: best, s: st[best], d: bd };
  }

  /* ----- แผนที่ ----- */
  const SC = 1000, LAT0 = CI.center[1], LNG0 = CI.center[0], KX = Math.cos(LAT0 * Math.PI / 180);
  const px = p => [(p[0] - LNG0) * KX * SC, -(p[1] - LAT0) * SC];
  let mv = { cx: 0, cy: 0, w: 240 }, hl = null, hiRoute = null, showTrip = true;
  function mapSVG(svgW, svgH) {
    const pxW = svgW || 360, h = mv.w * (svgH / pxW), x0 = mv.cx - mv.w / 2, y0 = mv.cy - h / 2, u = mv.w / pxW;   // u = หน่วยแผนที่ต่อพิกเซล
    let s = `<svg id="mtsvg" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${mv.w.toFixed(2)} ${h.toFixed(2)}" role="img" aria-label="แผนที่รถไฟฟ้า${CI.th}" style="touch-action:none;display:block;width:100%;height:${svgH}px;background:var(--map);border-radius:16px">`;
    lines.forEach((L, li) => {
      const dim = hl != null && hl !== li || (hiRoute && hl == null);
      (METRO.ways[L.id] || []).forEach(w => {
        let d = ""; for (let i = 0; i < w.length; i += 2) { const [x, y] = px([w[i], w[i + 1]]); d += (i ? "L" : "M") + x.toFixed(2) + "," + y.toFixed(2); }
        s += `<path d="${d}" fill="none" stroke="${L.c}" stroke-width="${dim ? 2 : 4}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" opacity="${dim ? .22 : .95}"/>`;
      });
    });
    if (hiRoute) {
      let d = ""; hiRoute.nodes.forEach((si, i) => { const [x, y] = px(st[si].p); d += (i ? "L" : "M") + x.toFixed(2) + "," + y.toFixed(2); });
      s += `<path d="${d}" fill="none" stroke="var(--halo)" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="#111" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" stroke-dasharray="1 9" />`;
    }
    const rS = 4.5 * u, rI = 6.5 * u, fs = 11 * u, showLab = mv.w < 38;
    st.forEach((q, i) => {
      const [x, y] = px(q.p), inter = q.l.length > 1;
      if (x < x0 - 20 || x > x0 + mv.w + 20 || y < y0 - 20 || y > y0 + h + 20) return;
      const onR = hiRoute && hiRoute.nodes.includes(i);
      if (hl != null && !q.l.includes(hl) && !onR && !inter) return;
      s += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(onR ? rI : inter ? rI : rS).toFixed(2)}" fill="var(--surface)" stroke="${onR ? "#111" : "var(--fg)"}" stroke-width="${inter || onR ? 2.2 : 1.4}" vector-effect="non-scaling-stroke" data-st="${i}" style="cursor:pointer"/>`;
      if (showLab || (mv.w < 70 && inter) || onR) s += `<text x="${(x + rI + 2 * u).toFixed(2)}" y="${(y + fs * .35).toFixed(2)}" font-size="${fs.toFixed(2)}" class="mt-lab">${esc(q.z)}</text>`;
    });
    if (showTrip) {
      S.days.forEach(day => day.points.forEach((p, i) => {
        if (!p.ll) return;
        const [x, y] = px(GEO.gcj2wgs(p.ll));
        if (x < x0 - 5 || x > x0 + mv.w + 5 || y < y0 - 5 || y > y0 + h + 5) return;
        s += `<g><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(5.5 * u).toFixed(2)}" fill="${day.c}" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/></g>`;
      }));
      const bh = base(), hp = bh ? px(GEO.gcj2wgs(bh.ll)) : null;
      if (hp) s += `<rect x="${(hp[0] - 6 * u).toFixed(2)}" y="${(hp[1] - 6 * u).toFixed(2)}" width="${(12 * u).toFixed(2)}" height="${(12 * u).toFixed(2)}" rx="${(3 * u).toFixed(2)}" fill="var(--jade)" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/><text x="${hp[0].toFixed(2)}" y="${(hp[1] + 4 * u).toFixed(2)}" font-size="${(10 * u).toFixed(2)}" text-anchor="middle" fill="#fff" font-weight="700">H</text>`;
    }
    return s + "</svg>";
  }
  function svgRedraw() {
    const box = document.getElementById("mtmap"); if (!box) return;
    const w = box.clientWidth || 360, h = 420;
    box.innerHTML = mapSVG(w, h);
  }
  const redraw = () => BM.ok() ? updateGL() : svgRedraw();

  /* ----- แผนที่ถนนจริง (MapLibre) ----- */
  let pendingFit = null, labelMarkers = [];
  const emptyGJ = { type: "FeatureCollection", features: [] };
  const linesGJ = () => ({ type: "FeatureCollection", features: lines.flatMap(L => (METRO.ways[L.id] || []).map(w => { const c = []; for (let i = 0; i < w.length; i += 2) c.push([w[i], w[i + 1]]); return { type: "Feature", properties: { id: L.id, c: L.c }, geometry: { type: "LineString", coordinates: c } }; })) });
  const stationsGJ = () => ({ type: "FeatureCollection", features: st.map((s, i) => ({ type: "Feature", properties: { i, z: s.z, inter: s.l.length > 1, ls: "," + s.l.map(l => lines[l].id).join(",") + "," }, geometry: { type: "Point", coordinates: s.p } })) });
  const tripGJ = () => ({ type: "FeatureCollection", features: S.days.flatMap(d => d.points.filter(p => p.ll).map(p => ({ type: "Feature", properties: { c: d.c }, geometry: { type: "Point", coordinates: GEO.gcj2wgs(p.ll) } }))) });
  function initGL(o) {
    const m = o.map, lay = { "line-cap": "round", "line-join": "round" };
    m.addSource("ml", { type: "geojson", data: linesGJ() });
    m.addLayer({ id: "ml-case", type: "line", source: "ml", layout: lay, paint: { "line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 3.5, 15, 8], "line-opacity": .9 } });
    m.addLayer({ id: "ml-line", type: "line", source: "ml", layout: lay, paint: { "line-color": ["get", "c"], "line-width": ["interpolate", ["linear"], ["zoom"], 10, 2, 15, 5], "line-opacity": .95 } });
    m.addSource("mr", { type: "geojson", data: emptyGJ });
    m.addLayer({ id: "mr-case", type: "line", source: "mr", layout: lay, paint: { "line-color": "#fff", "line-width": 11 } });
    m.addLayer({ id: "mr-line", type: "line", source: "mr", layout: lay, paint: { "line-color": "#111", "line-width": 5 } });
    m.addSource("ms", { type: "geojson", data: stationsGJ() });
    m.addLayer({ id: "ms-c", type: "circle", source: "ms", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 2.2, 14, 4.5, 16, 7], "circle-color": "#fff", "circle-stroke-color": "#222", "circle-stroke-width": ["case", ["get", "inter"], 2.2, 1.3] } });
    m.addSource("mt", { type: "geojson", data: tripGJ() });
    m.addLayer({ id: "mt-c", type: "circle", source: "mt", paint: { "circle-radius": 6, "circle-color": ["get", "c"], "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
    m.on("click", "ms-c", e => { const i = +e.features[0].properties.i; pickStation(i); m.easeTo({ center: st[i].p, duration: 300 }); });
    m.on("mouseenter", "ms-c", () => m.getCanvas().style.cursor = "pointer");
    m.on("mouseleave", "ms-c", () => m.getCanvas().style.cursor = "");
    m.on("moveend", refreshLabels);
    updateGL();
  }
  function mk(html, cls, lngLat, o) { const el = document.createElement("div"); el.className = cls; el.innerHTML = html; const mm = new maplibregl.Marker({ element: el, anchor: "left", offset: [9, 0] }).setLngLat(lngLat).addTo(o.map); labelMarkers.push(mm); }
  function refreshLabels() {
    const o = BM.get("metro"); if (!o || !o.loaded) return;
    labelMarkers.forEach(x => x.remove()); labelMarkers = [];
    const m = o.map, z = m.getZoom(), b = m.getBounds(), want = new Set();
    if (hiRoute) hiRoute.nodes.forEach(i => want.add(i));
    if (sel != null) want.add(sel);
    if (z >= 13.2) { let n = 0; for (let i = 0; i < st.length && n < 70; i++) { const p = st[i].p; if (b.contains(p) && (z >= 14.2 || st[i].l.length > 1)) { want.add(i); n++; } } }
    want.forEach(i => mk(esc(st[i].z), "mlab" + (hiRoute && hiRoute.nodes.includes(i) ? " strong" : ""), st[i].p, o));
    const bh = base(), hp = bh ? GEO.gcj2wgs(bh.ll) : null;
    if (showTrip && hp) { const el = document.createElement("div"); el.className = "hotel-pin"; el.textContent = "H"; labelMarkers.push(new maplibregl.Marker({ element: el }).setLngLat(hp).addTo(m)); }
  }
  function updateGL() {
    const o = BM.get("metro"); if (!o || !o.loaded) return;
    const m = o.map, id = hl != null ? lines[hl].id : null;
    const sel2 = (a, b) => ["case", ["==", ["get", "id"], id], a, b];
    m.setPaintProperty("ml-line", "line-opacity", id ? sel2(.95, .12) : hiRoute ? .4 : .95);
    m.setPaintProperty("ml-case", "line-opacity", id ? sel2(.9, .08) : hiRoute ? .25 : .9);
    m.setFilter("ms-c", id ? ["in", "," + id + ",", ["get", "ls"]] : null);
    m.getSource("mr").setData(hiRoute ? { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: hiRoute.nodes.map(i => st[i].p) } } : emptyGJ);
    m.getSource("mt").setData(tripGJ());
    m.setLayoutProperty("mt-c", "visibility", showTrip ? "visible" : "none");
    if (pendingFit) {
      const pts = pendingFit.map(i => st[i].p), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); pendingFit = null;
      m.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 50, maxZoom: 15, duration: 500 });
    }
    refreshLabels();
  }
  let raf = 0; const sched = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; redraw(); }); };
  function bindMap() {
    const box = document.getElementById("mtmap"); if (!box) return;
    const ptrs = new Map(); let lastD = 0, moved = 0;
    const pxW = () => box.clientWidth || 360;
    box.onpointerdown = e => { box.setPointerCapture && box.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); lastD = 0; moved = 0; };
    box.onpointermove = e => {
      if (!ptrs.has(e.pointerId)) return;
      const p0 = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) { const u = mv.w / pxW(); mv.cx -= (e.clientX - p0[0]) * u; mv.cy -= (e.clientY - p0[1]) * u; moved += Math.abs(e.clientX - p0[0]) + Math.abs(e.clientY - p0[1]); sched(); }
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (lastD) { mv.w = Math.min(600, Math.max(12, mv.w * lastD / d)); sched(); }
        lastD = d; moved += 10;
      }
    };
    const end = e => {
      const wasTap = ptrs.size === 1 && moved < 6; ptrs.delete(e.pointerId); lastD = 0;
      if (wasTap) { const t = document.elementFromPoint(e.clientX, e.clientY); if (t && t.dataset && t.dataset.st !== undefined) pickStation(+t.dataset.st); }
    };
    box.onpointerup = end; box.onpointercancel = e => { ptrs.delete(e.pointerId); lastD = 0; };
    box.onwheel = e => { e.preventDefault(); mv.w = Math.min(600, Math.max(12, mv.w * (e.deltaY > 0 ? 1.15 : .87))); sched(); };
  }

  /* ----- สถานะ UI ----- */
  let from = null, to = null, result = null, sel = null;
  const stByText = t => { t = (t || "").trim().toLowerCase(); if (!t) return null; let i = st.findIndex(s => s.z === t || (s.e || "").toLowerCase() === t); if (i < 0) i = st.findIndex(s => s.z.startsWith(t) || (s.e || "").toLowerCase().startsWith(t)); if (i < 0) i = st.findIndex(s => s.z.includes(t) || (s.e || "").toLowerCase().includes(t)); return i < 0 ? null : i; };
  function pickStation(i) { sel = i; renderSel(); if (BM.ok()) refreshLabels(); }
  function renderSel() {
    const el = document.getElementById("mtsel"); if (!el) return;
    if (sel == null) { el.innerHTML = ""; return; }
    const s = st[sel];
    el.innerHTML = `<div class="sel"><div><b>${esc(s.z)}</b> <span style="color:var(--muted)">${esc(s.e || "")}</span><div>${s.l.map(lchip).join(" ")}</div></div>
      <div class="acts"><button class="btn sm" data-mt="from">ตั้งเป็นต้นทาง</button><button class="btn sm" data-mt="to">ตั้งเป็นปลายทาง</button><button class="btn sm ghost" data-copy="${esc(s.z + "站")}">${IC.cp}ชื่อจีน</button></div></div>`;
  }
  function resultHTML() {
    if (!result) return from != null && to != null ? `<div class="warn">ไม่พบเส้นทางระหว่างสองสถานี</div>` : "";
    const r = result;
    let h = `<div class="res"><div class="res-h"><b>ประมาณ ${r.minutes} นาที</b> · ${r.legs.reduce((a, g) => a + g.stops.length - 1, 0)} สถานี · เปลี่ยนสาย ${Math.max(0, r.legs.length - 1)} ครั้ง</div>`;
    r.legs.forEach((g, i) => {
      const a = st[g.stops[0]], b = st[g.stops[g.stops.length - 1]], dir = (() => { const L = lines[g.l]; return ""; })();
      h += `<div class="leg-row"><div>${lchip(g.l)}</div><div class="leg-b"><div><b>${i === 0 ? "ขึ้นที่" : "เปลี่ยนสายที่"}</b> ${esc(a.z)} <span class="mut">${esc(a.e || "")}</span></div><div class="mut">นั่ง ${g.stops.length - 1} สถานี (${lname(g.l)})</div><div><b>ลงที่</b> ${esc(b.z)} <span class="mut">${esc(b.e || "")}</span></div></div></div>`;
    });
    return h + `<p class="mut" style="margin:8px 0 0;font-size:12px">เวลาเป็นค่าประมาณจากจำนวนสถานี (${HOP} นาที/สถานี + ${XFER} นาที/ครั้งที่เปลี่ยนสาย) ไม่ใช่ตารางเดินรถ ยังไม่รวมเวลาเดินและทางออก ตรวจเวลาและทางออกใน Amap ก่อนใช้จริง</p></div>`;
  }
  function doSearch() {
    result = from != null && to != null ? route(from, to) : null;
    hiRoute = result; hl = null;
    const el = document.getElementById("mtres"); if (el) el.innerHTML = resultHTML();
    if (result) pendingFit = result.nodes;
    if (result && !BM.ok()) { // โฟกัสแผนที่ SVG ให้เห็นทั้งเส้นทาง
      const pts = result.nodes.map(i => px(st[i].p)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      mv.cx = (Math.min(...xs) + Math.max(...xs)) / 2; mv.cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      mv.w = Math.max(30, Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * (360 / 420)) * 1.3);
    }
    redraw();
  }
  function setFT(f, t) { from = f; to = t; const a = document.getElementById("mt-from"), b = document.getElementById("mt-to"); if (a) a.value = f != null ? st[f].z : ""; if (b) b.value = t != null ? st[t].z : ""; doSearch(); }

  function render() {
    const opts = st.map(s => `<option value="${esc(s.z)}">${esc(s.e || "")}</option>`).join("");
    document.getElementById("v-metro").innerHTML = `
    <div class="card"><div class="panel"><h3>ค้นเส้นทางรถไฟฟ้า${CI.th} <span class="mut" style="font-weight:400">${lines.length} สาย · ${st.length} สถานี</span></h3>
      <input class="fld" id="mt-from" list="mt-dl" placeholder="ต้นทาง (พิมพ์ชื่อสถานี จีนหรืออังกฤษ)" autocomplete="off">
      <input class="fld" id="mt-to" list="mt-dl" placeholder="ปลายทาง" autocomplete="off"><datalist id="mt-dl">${opts}</datalist>
      <div class="acts"><button class="btn primary" id="mt-go" style="--c:var(--accent)">ค้นเส้นทาง</button><button class="btn" id="mt-sw">สลับ</button><button class="btn ghost" id="mt-hotel">จากที่พัก</button></div>
      <div id="mtres" style="margin-top:12px">${resultHTML()}</div></div></div>
    <div class="section-title">แผนที่รถไฟฟ้า (ลากเลื่อน บีบซูม แตะสถานี)</div>
    <div class="card"><div class="panel" style="padding:10px">${BM.ok() ? `<div id="mtmap-ph"></div>${offlineBarHTML()}` : `<div id="mtmap"></div>`}
      <div class="linechips" id="mtchips"><button class="lc ${hl == null ? "on" : ""}" data-hl="">ทั้งหมด</button>${lines.map((L, i) => `<button class="lc ${hl === i ? "on" : ""}" data-hl="${i}" style="--lc:${L.c}">${esc(L.id)}</button>`).join("")}</div>
      <label class="chk" style="border:0;min-height:36px"><input type="checkbox" id="mt-trip" ${showTrip ? "checked" : ""}><span>แสดงสถานที่ในทริป (จุดสีตามวัน, H = ที่พัก)</span></label>
      <div id="mtsel"></div>
      <p class="mut" style="margin:6px 0 0;font-size:12px">ข้อมูลสถานีและเส้นทาง: © OpenStreetMap contributors (ODbL) ดึงเมื่อ ${esc(METRO.built)} สายหรือสถานีที่เปิดใหม่อาจยังไม่มี ไม่มีข้อมูลค่าโดยสาร ทางออก และตารางเวลา</p></div></div>`;
    if (BM.ok()) { BM.attach("metro", document.getElementById("mtmap-ph"), { height: 420, city: CITY }, initGL); updateGL(); refreshOfflineBars(); }
    else { svgRedraw(); bindMap(); }
    renderSel();
    const getV = id => stByText(document.getElementById(id).value);
    document.getElementById("mt-go").onclick = () => { from = getV("mt-from"); to = getV("mt-to"); if (from == null || to == null) return toast("ไม่พบสถานีที่พิมพ์ ลองเลือกจากรายการ"); doSearch(); };
    document.getElementById("mt-sw").onclick = () => { const f = getV("mt-from"), t = getV("mt-to"); setFT(t, f); };
    document.getElementById("mt-hotel").onclick = () => { const b = base(); if (!b) return toast("ทริปนี้ยังไม่มีที่พักที่มีพิกัด"); const n = nearest(b); setFT(n.i, getV("mt-to")); };
    document.getElementById("mt-trip").onchange = e => { showTrip = e.target.checked; redraw(); };
    document.getElementById("mtchips").onclick = e => { const b = e.target.closest("button"); if (!b) return; hl = b.dataset.hl === "" ? null : +b.dataset.hl; hiRoute = null; render(); };
    document.getElementById("v-metro").onclick = e => {
      const b = e.target.closest("[data-mt]"); if (!b) return;
      if (b.dataset.mt === "from") setFT(sel, to); else setFT(from, sel);
    };
  }

  function planTo(p, prevP) {   // จากการ์ดสถานที่: ต้นทาง = สถานีใกล้จุดก่อนหน้า (หรือที่พัก) ปลายทาง = สถานีใกล้สถานที่นี้
    const a = nearest(prevP && prevP.ll ? prevP : base()), b = nearest(p);
    if (!b || b.d > 30) return toast("สถานที่นี้อยู่นอกเขตรถไฟฟ้าเฉิงตู");
    show("metro"); render(); setFT(a && a.i !== b.i ? a.i : null, b.i);
  }
  function hintHTML(p) {
    const n = nearest(p); if (!n || n.d > 30) return "";   // นอกเขตรถไฟฟ้าเฉิงตู ไม่แสดง
    const d = n.d < .1 ? "ไม่ถึง 100 ม." : n.d < 1 ? "~" + Math.round(n.d * 10) * 100 + " ม." : "~" + n.d.toFixed(1) + " กม.";
    if (n.d > 2) return `<div class="metro-line"><span class="mdot"></span><span>สถานีรถไฟฟ้าใกล้สุดอยู่ไกล (${esc(n.s.e || n.s.z)} ${d}) ใช้แท็กซี่จะสะดวกกว่า</span></div>`;
    return `<div class="metro-line"><span class="mdot"></span><span>🚇 ใกล้สุด <b>${esc(n.s.z)}</b> ${esc(n.s.e || "")} ${n.s.l.map(lchip).join(" ")} ห่าง ${d} <span class="status unknown">ระยะเส้นตรง ไม่รวมทางออก</span></span></div>`;
  }
  return { render, planTo, hintHTML, nearest, city: CITY };
}
/* ตัวรถไฟฟ้าของเมืองในทริปที่เปิดอยู่ (สร้างใหม่เมื่อเปลี่ยนเมือง) */
let _mt = null;
const MT_NONE = {
  city: null, hintHTML: () => "", nearest: () => null,
  planTo: () => toast("ทริปนี้ยังไม่มีข้อมูลรถไฟฟ้า"),
  render: () => { document.getElementById("v-metro").innerHTML = `<div class="card"><div class="panel"><h3>ยังไม่มีข้อมูลรถไฟฟ้าของเมืองนี้</h3><p class="mut" style="margin:0">ตอนนี้มีแผนที่ถนนออฟไลน์และรถไฟฟ้าของ ${esc(cityNames())} ถ้าทริปนี้ไปเมืองเหล่านี้ ให้แก้เมืองของทริปที่ "☰ ทริปทั้งหมด" แล้วกด "แก้ไข"</p></div></div>`; }
};
function M() { const c = tripCity(); if (!METRO_DATA[c] || !CITIES[c]) return MT_NONE; if (!_mt || _mt.city !== c) _mt = makeMT(c); return _mt; }
function renderMetro() { M().render(); }
