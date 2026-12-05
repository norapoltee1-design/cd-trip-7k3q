/* ฟอร์มเพิ่ม/แก้ไขสถานที่ (วันปัจจุบัน) + ปักหมุดบนแผนที่ + วางลิงก์/พิกัด */
let pickCb = null;

/* แปลงข้อความที่วางมาเป็นพิกัดแบบ Amap (GCJ-02) [lng, lat]
   - ลิงก์ Amap (position=lng,lat) และพิกัด "lng,lat" ใช้ตรงๆ
   - ลิงก์ Google Maps ในจีนใช้ระบบพิกัดเดียวกับ Amap (ทดสอบแล้ว) จึงใช้ตรงๆ เช่นกัน */
function parsePos(text) {
  const t = String(text || "").trim(); if (!t) return null;
  const ok = (lng, lat) => lng > 70 && lng < 140 && lat > 0 && lat < 56 ? [lng, lat] : null;
  let m;
  if ((m = t.match(/position=(-?\d+\.?\d*),(-?\d+\.?\d*)/))) return ok(+m[1], +m[2]);
  if ((m = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/))) return ok(+m[2], +m[1]);
  if ((m = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/))) return ok(+m[2], +m[1]);
  if ((m = t.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/))) return ok(+m[2], +m[1]);
  if ((m = t.match(/^(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)$/))) { const a = +m[1], b = +m[2]; return a > 70 ? ok(a, b) : ok(b, a); }
  return null;
}
const fmtLL = ll => ll ? ll[0].toFixed(6) + "," + ll[1].toFixed(6) : "";

function placeForm(idx, draft) {
  const day = S.days[cur], editing = idx != null && idx >= 0, base = editing ? day.points[idx] : {};
  const v = Object.assign({ name: base.name || "", zh: base.zh || "", tag: base.tag || "see", desc: base.desc || "", ll: base.ll || null }, draft || {});
  const canPick = BM.ok() && !!BM.get("day") && !!document.getElementById("v-days").querySelector(".bmap");
  dlg(`<h3 style="margin-top:0">${editing ? "แก้ไขสถานที่" : "เพิ่มสถานที่"} · DAY ${esc(day.no)}</h3>
    <label class="flab">ชื่อที่แสดง</label><input class="fld" id="f-n" value="${esc(v.name)}" placeholder="เช่น ร้านหม้อไฟ ชื่ออะไรก็ได้">
    <label class="flab">ชื่อภาษาจีน (ใช้ค้นใน Amap และโชว์คนขับ)</label><input class="fld" id="f-z" value="${esc(v.zh)}" placeholder="เช่น 宽窄巷子">
    <label class="flab">ประเภท</label><select class="fld" id="f-t">${[["see", "เที่ยว"], ["eat", "กิน"], ["shop", "ช้อป"], ["cafe", "คาเฟ่"]].map(([k, l]) => `<option value="${k}" ${v.tag === k ? "selected" : ""}>${l}</option>`).join("")}</select>
    <label class="flab">โน้ต</label><input class="fld" id="f-d" value="${esc(v.desc)}" placeholder="เช่น เปิดถึง 22:00">
    <label class="flab">ตำแหน่ง (วางลิงก์ Amap/Google Maps หรือพิกัด หรือปักหมุดบนแผนที่)</label>
    <input class="fld" id="f-ll" value="${esc(fmtLL(v.ll))}" placeholder="วางลิงก์หรือพิกัดที่นี่ (ไม่ใส่ก็ได้)" autocomplete="off">
    <div class="acts" style="margin-bottom:6px">${canPick ? `<button class="btn sm" id="f-pick">📍 ปักหมุดบนแผนที่</button>` : `<span class="mut">วันนี้ไม่มีแผนที่ถนนให้ปักหมุด ใช้การวางลิงก์/พิกัดแทน</span>`}</div>
    <p class="mut" style="margin:0 0 10px;font-size:12px">ลิงก์สั้นของ Google (maps.app.goo.gl) แปลงพิกัดไม่ได้ ให้เปิดลิงก์แล้วคัดลอกที่อยู่เต็มจากเบราว์เซอร์ หรือใช้ปักหมุดแทน ถ้าไม่ใส่ตำแหน่ง ปุ่มนำทางจะค้นจากชื่อจีน</p>
    <div class="acts"><button class="btn primary" id="f-ok" style="--c:var(--accent)">${editing ? "บันทึก" : "เพิ่มเข้าแผน"}</button><button class="btn" id="f-x">ยกเลิก</button>${editing ? `<button class="btn ghost" id="f-del" style="color:#B8261D">ลบสถานที่นี้</button>` : ""}</div>`);
  const read = () => ({ name: $("#f-n").value.trim(), zh: $("#f-z").value.trim(), tag: $("#f-t").value, desc: $("#f-d").value.trim(), raw: $("#f-ll").value });
  $("#f-x").onclick = () => $("#dlg").close();
  const pickBtn = $("#f-pick");
  if (pickBtn) pickBtn.onclick = () => {
    const d = read(); d.ll = parsePos(d.raw) || v.ll; delete d.raw;
    $("#dlg").close();
    $("#pickbar").classList.remove("hide");
    const mapEl = BM.get("day").el; mapEl.scrollIntoView({ block: "center", behavior: "smooth" });
    pickCb = ll => { pickCb = null; $("#pickbar").classList.add("hide"); placeForm(idx, Object.assign(d, { ll })); };
  };
  const del = $("#f-del");
  if (del) del.onclick = () => { if (confirm("ลบ \"" + base.name + "\" ออกจากแผนวันนี้?")) { day.points.splice(idx, 1); save(); $("#dlg").close(); renderDays(); } };
  $("#f-ok").onclick = () => {
    const f = read();
    if (!f.name && !f.zh) return toast("ใส่ชื่อสถานที่");
    const name = f.name || f.zh, zh = f.zh || f.name;
    let ll = null;
    if (f.raw.trim()) { ll = parsePos(f.raw); if (!ll) return toast("อ่านตำแหน่งไม่ออก วางพิกัดแบบ ลองจิจูด,ละติจูด หรือลิงก์เต็ม"); }
    const p = editing ? base : {};
    const moved = editing && (zh !== base.zh || (ll && base.ll && (Math.abs(ll[0] - base.ll[0]) > 1e-6 || Math.abs(ll[1] - base.ll[1]) > 1e-6)) || (!!ll !== !!base.ll));
    Object.assign(p, { name, zh, tag: f.tag, desc: f.desc });
    if (ll) p.ll = ll; else delete p.ll;
    if (moved) delete p.link;
    if (!editing) day.points.push(p);
    save(); $("#dlg").close(); renderDays();
    if (!editing && !p.ll) toast("เพิ่มแล้ว (ยังไม่มีพิกัด จึงไม่ขึ้นบนแผนที่)");
  };
}
const addPlaceDialog = () => placeForm(null);
function cancelPick() { pickCb = null; $("#pickbar").classList.add("hide"); }
