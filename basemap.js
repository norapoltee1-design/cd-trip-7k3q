/* แผนที่ถนนออฟไลน์: MapLibre GL + PMTiles (ข้อมูล © OpenStreetMap contributors, ไทล์จาก Protomaps)
   - ไฟล์ไทล์ chengdu.pmtiles ตัดมาเฉพาะเฉิงตู (zoom 0-15)
   - ไม่มีป้ายชื่อถนนบนแผนที่ เพราะต้องใช้ไฟล์ฟอนต์จีนขนาดใหญ่ ป้ายชื่อทั้งหมดมาจากสถานที่/สถานีของเรา */
const BM = (() => {
  const FILE = "chengdu.pmtiles", CACHE = "cd-map-v1";
  const webgl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } })();
  const ok = () => webgl && !!window.maplibregl && !!window.pmtiles;
  let setupP = null, offline = false, proto = null;
  const inst = {};

  async function loadOffline() {
    try {
      if (!("caches" in window)) return null;
      const c = await caches.open(CACHE), r = await c.match(FILE);
      if (!r) return null;
      return new File([await r.blob()], FILE);
    } catch (e) { return null; }
  }
  function setup() {
    if (setupP) return setupP;
    setupP = (async () => {
      const protocol = proto = new pmtiles.Protocol();
      maplibregl.addProtocol("pmtiles", protocol.tilev4);
      const f = await loadOffline();
      if (f) { offline = true; protocol.add(new pmtiles.PMTiles(new pmtiles.FileSource(f))); }
    })();
    return setupP;
  }

  const dark = () => { const t = document.documentElement.dataset.theme; return t === "dark" || (t !== "light" && matchMedia("(prefers-color-scheme: dark)").matches); };
  function style() {
    const d = dark();
    const c = d
      ? { bg: "#1c1914", earth: "#25211a", green: "#25382a", other: "#2d2820", water: "#1d3447", bld: "#312b22", cas: "#15120e", minor: "#4a4236", med: "#5b5244", maj: "#7a6a4a", hwy: "#9a7d3a", path: "#6b6252", rail: "#6b6252" }
      : { bg: "#f3efe7", earth: "#f3efe7", green: "#cfe6c4", other: "#e8e3d8", water: "#a8d3f0", bld: "#e3dccd", cas: "#d9d2c3", minor: "#ffffff", med: "#ffffff", maj: "#fff3c4", hwy: "#f9c963", path: "#c9bfae", rail: "#b9b1a2" };
    const src = "p", W = (a, b, cc) => ["interpolate", ["exponential", 1.6], ["zoom"], 10, a, 14, b, 18, cc];
    const road = (id, kinds, w, color, extra = {}) => ({ id, type: "line", source: src, "source-layer": "roads", filter: ["in", ["get", "kind"], ["literal", kinds]], layout: { "line-cap": "round", "line-join": "round" }, paint: Object.assign({ "line-color": color, "line-width": w }, extra) });
    const L = (id, type, sl, paint, filter) => Object.assign({ id, type, source: src, "source-layer": sl, paint }, filter ? { filter } : {});
    return {
      version: 8,
      sources: { p: { type: "vector", url: "pmtiles://" + FILE, attribution: "© OpenStreetMap contributors · Protomaps" } },
      layers: [
        { id: "bg", type: "background", paint: { "background-color": c.bg } },
        L("earth", "fill", "earth", { "fill-color": c.earth }),
        L("landcover", "fill", "landcover", { "fill-color": c.green, "fill-opacity": .7 }, ["in", ["get", "kind"], ["literal", ["forest", "grassland", "scrub", "farmland"]]]),
        L("lu-green", "fill", "landuse", { "fill-color": c.green }, ["in", ["get", "kind"], ["literal", ["park", "garden", "nature_reserve", "forest", "golf_course", "pitch", "playground", "zoo", "cemetery", "grass", "wood", "recreation_ground", "village_green"]]]),
        L("lu-other", "fill", "landuse", { "fill-color": c.other, "fill-opacity": .7 }, ["in", ["get", "kind"], ["literal", ["hospital", "school", "university", "college", "industrial", "aerodrome", "military", "railway", "commercial", "retail"]]]),
        L("water", "fill", "water", { "fill-color": c.water }),
        L("bld", "fill", "buildings", { "fill-color": c.bld, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0, 15, .9] }),
        road("rd-path", ["path"], W(.3, .8, 2), c.path, { "line-dasharray": [2, 2] }),
        road("rd-rail", ["rail"], W(.3, .6, 1.2), c.rail, { "line-opacity": .5 }),
        road("rd-minor-c", ["minor_road", "other"], W(.5, 3, 9), c.cas),
        road("rd-med-c", ["medium_road"], W(.8, 4.5, 12), c.cas),
        road("rd-maj-c", ["major_road"], W(1.2, 6, 15), c.cas),
        road("rd-hwy-c", ["highway"], W(1.6, 7.5, 18), c.cas),
        road("rd-minor", ["minor_road", "other"], W(.3, 2, 7), c.minor),
        road("rd-med", ["medium_road"], W(.5, 3.2, 10), c.med),
        road("rd-maj", ["major_road"], W(.8, 4.4, 13), c.maj),
        road("rd-hwy", ["highway"], W(1.2, 5.6, 16), c.hwy)
      ]
    };
  }

  /* สร้าง/ผูกแผนที่แบบถาวรต่อ key (ย้าย element กลับเข้าหน้าเมื่อ render ใหม่) */
  function attach(key, placeholder, opts, init) {
    if (!ok() || !placeholder) return false;
    let o = inst[key];
    if (!o) {
      const el = document.createElement("div");
      el.className = "bmap"; el.style.height = (opts && opts.height || 420) + "px";
      o = inst[key] = { el, map: null, loaded: false, onLoad: [], markers: [] };
      setup().then(() => {
        const m = new maplibregl.Map({ container: el, style: style(), center: [104.06, 30.66], zoom: 11.6, minZoom: 8, maxZoom: 17.5, maxBounds: [[103.6, 30.35], [104.5, 31.0]], attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false });
        m.touchZoomRotate.disableRotation();
        o.map = m;
        m.on("load", () => { o.loaded = true; init && init(o); o.onLoad.forEach(f => f(o)); o.onLoad = []; });
      }).catch(() => { o.failed = true; });
    }
    placeholder.replaceWith(o.el);
    if (o.map) setTimeout(() => o.map.resize(), 0);
    return true;
  }
  const get = key => inst[key];
  const whenReady = (key, f) => { const o = inst[key]; if (!o) return; if (o.loaded) f(o); else o.onLoad.push(f); };
  function resizeAll() { Object.values(inst).forEach(o => o.map && setTimeout(() => o.map.resize(), 30)); }

  /* ดาวน์โหลดไฟล์แผนที่เก็บไว้ใช้ออฟไลน์ */
  async function download(onProgress) {
    const r = await fetch(FILE, { cache: "no-store" });
    if (!r.ok) throw new Error("http " + r.status);
    const total = +r.headers.get("content-length") || 0, rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress && onProgress(got, total); }
    const blob = new Blob(parts, { type: "application/octet-stream" });
    const c = await caches.open(CACHE);
    await c.put(FILE, new Response(blob, { status: 200, headers: { "content-type": "application/octet-stream", "content-length": String(blob.size) } }));
    return blob.size;
  }
  async function useOfflineNow() {   // หลังดาวน์โหลดเสร็จ ใช้ไฟล์ในเครื่องทันทีโดยไม่ต้องรีโหลด
    const f = await loadOffline();
    if (f && proto) { proto.add(new pmtiles.PMTiles(new pmtiles.FileSource(f))); offline = true; }
  }
  async function isCached() { try { const c = await caches.open(CACHE); return !!(await c.match(FILE)); } catch (e) { return false; } }
  async function remove() { try { await caches.delete(CACHE); } catch (e) {} }

  return { ok, attach, get, whenReady, resizeAll, download, useOfflineNow, isCached, remove, isOfflineLoaded: () => offline };
})();

/* แถบดาวน์โหลดแผนที่ออฟไลน์ (ใช้ซ้ำในหลายแท็บ) */
function offlineBarHTML() { return `<div class="offbar" data-offbar><span class="off-t">กำลังตรวจสถานะแผนที่ออฟไลน์…</span></div>`; }
async function refreshOfflineBars() {
  const cached = await BM.isCached();
  document.querySelectorAll("[data-offbar]").forEach(b => {
    b.innerHTML = cached
      ? `<span class="off-t">✓ แผนที่ถนนพร้อมใช้ออฟไลน์ (เฉิงตูและรอบเมือง)</span><button class="btn sm ghost" data-off="rm">ลบ</button>`
      : `<span class="off-t">แผนที่ถนนต้องใช้เน็ตจนกว่าจะดาวน์โหลดเก็บไว้ (~17 MB)</span><button class="btn sm primary" style="--c:var(--accent)" data-off="dl">ดาวน์โหลดออฟไลน์</button>`;
  });
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-off]"); if (!b) return;
  if (b.dataset.off === "rm") { await BM.remove(); toast("ลบแผนที่ออฟไลน์แล้ว (รีโหลดแอปหนึ่งครั้ง)"); refreshOfflineBars(); return; }
  document.querySelectorAll("[data-offbar]").forEach(x => x.innerHTML = `<span class="off-t" id="off-prog">กำลังดาวน์โหลด 0%</span>`);
  try {
    await BM.download((g, t) => { const p = t ? Math.round(g / t * 100) + "%" : (g / 1048576).toFixed(1) + " MB"; document.querySelectorAll("#off-prog").forEach(x => x.textContent = "กำลังดาวน์โหลด " + p); });
    await BM.useOfflineNow();
    toast("ดาวน์โหลดแล้ว แผนที่ใช้ออฟไลน์ได้");
  } catch (err) { toast("ดาวน์โหลดไม่สำเร็จ ลองใหม่ตอนมีเน็ต"); }
  refreshOfflineBars();
});
