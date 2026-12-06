/* ===== สอนใช้งานตอนเปิดแอปครั้งแรก (ปัดซ้าย-ขวา ข้ามได้ ดูอีกครั้งได้จากแท็บกระเป๋า) ===== */
const OB_KEY = "cd-onboard-v1";
const OB_SLIDES = [
  { ic: '<img src="icon-512.png" alt="">', logo: true, t: "ยินดีต้อนรับสู่ Wanla", b: ["ขอวันลา ไปเที่ยวจีน 玩啦 · วางแผนเที่ยวรายวัน เห็นทุกจุดบนแผนที่", "ระยะทาง เวลาเดินทาง และเวลาถึงแต่ละจุด คำนวณให้เอง", "แผนที่ถนนและรถไฟฟ้าออฟไลน์ 9 เมือง: เฉิงตู ปักกิ่ง เซี่ยงไฮ้ ฮาร์บิน ฉงชิ่ง กว่างโจว เซินเจิ้น ซีอาน หางโจว"] },
  { ic: "🗺️", t: "เริ่มจากทริปของคุณ", b: ["กด <b>☰ ทริปทั้งหมด</b> มุมขวาบน เพื่อสร้างทริปใหม่ เลือกเมือง วันเริ่ม และจำนวนวัน", "แตะ <b>วันที่</b> แถบด้านบน เพื่อดูแผนของแต่ละวัน", "แผนที่และการ์ดเลื่อนบนแผนที่ บอกลำดับจุดของวันนั้น"] },
  { ic: "➕", t: "เพิ่มที่เที่ยว ที่กิน", b: ["กด <b>+ เพิ่มสถานที่</b> แล้วพิมพ์ชื่อ หรือสิ่งที่อยากหา เช่น <b>หม้อไฟ</b> <b>ชานม</b> <b>วัด</b> แอปเรียงร้านใกล้ที่พักให้", "หรือเลือกจาก <b>⭐ ที่เที่ยวฮิต</b> ของแต่ละเมือง", "ลาก <b>⠿</b> เพื่อสลับลำดับ แตะ <b>🕘 เวลา</b> ที่การ์ดเพื่อตั้งเวลาอยู่หรือเวลานัด"] },
  { ic: "🚇", t: "ไปยังไง ถามยังไง", b: ["ปุ่ม <b>🧭 พาไปเลย</b> เปิดนำทางใน Amap (แผนที่ที่ใช้ได้ดีที่สุดในจีน)", "แท็บ <b>รถไฟฟ้า</b>: แตะหมุดตั้งจุด A กับ B แล้วแอปบอกขึ้นสายไหน ลงที่ไหน เดินกี่นาที", "แท็บ <b>พูดจีน</b>: แตะประโยคเพื่อเปิดตัวใหญ่ให้คนจีนอ่าน หรือกด 🔊 ฟังเสียง"] },
  { ic: "✈️", t: "ก่อนออกเดินทาง", b: ["<b>ติดตั้งแอปลงหน้าจอโฮม</b> (วิธีอยู่ในแท็บกระเป๋า) จะใช้แบบออฟไลน์ได้", "<b>ดาวน์โหลดแผนที่ออฟไลน์</b> ของเมืองที่จะไป ตอนยังมีไวไฟ", "แท็บ <b>กระเป๋า</b>: อ่านตั๋วเครื่องบิน เช็กเกต เช็กลิสต์ สำรองข้อมูล และสมัครบัญชี (ไม่บังคับ) เพื่อแยกข้อมูลแต่ละคนและซิงก์ข้ามเครื่อง"], last: true }
];

function showOnboarding() {
  if (document.getElementById("ob")) return;
  const el = document.createElement("div");
  el.id = "ob"; el.className = "ob"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "วิธีใช้แอป");
  el.innerHTML = `<button class="ob-skip" data-ob="skip">ข้าม</button>
    <div class="ob-track" id="ob-track">${OB_SLIDES.map((s, i) => `<section class="ob-slide">
      <div class="ob-ic${s.logo ? " logo" : ""}" aria-hidden="true">${s.ic}</div><div class="ob-step">${i + 1} / ${OB_SLIDES.length}</div>
      <h2>${s.t}</h2><ul>${s.b.map(x => `<li>${x}</li>`).join("")}</ul>
      ${s.last && typeof isStandalone === "function" && !isStandalone() ? `<p class="ob-note">${OS === "ios" ? "iPhone: เปิดใน Safari → แตะแชร์ ⬆︎ → \"เพิ่มไปยังหน้าจอโฮม\"" : OS === "android" ? "Android: เมนู ⋮ ของ Chrome → \"ติดตั้งแอป\"" : "เปิดลิงก์นี้บนมือถือแล้วติดตั้งลงหน้าจอโฮม"}</p>` : ""}
    </section>`).join("")}</div>
    <div class="ob-foot"><div class="ob-dots">${OB_SLIDES.map((_, i) => `<i data-ob-dot="${i}"></i>`).join("")}</div>
      <div class="ob-btns"><button class="btn" data-ob="prev">ย้อน</button><button class="btn primary" data-ob="next" style="--c:var(--accent)">ถัดไป</button></div></div>`;
  document.body.appendChild(el); document.body.classList.add("ob-open");
  try { if (!(history.state && history.state.ob)) history.pushState({ ob: 1 }, ""); } catch (e) { }   // ปุ่มย้อนกลับของ Android = ปิดหน้าสอน
  const track = el.querySelector("#ob-track"), N = OB_SLIDES.length;
  const idx = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  const go = i => track.scrollTo({ left: Math.max(0, Math.min(N - 1, i)) * track.clientWidth, behavior: "smooth" });
  const sync = () => {
    const i = idx();
    el.querySelectorAll("[data-ob-dot]").forEach((d, k) => d.classList.toggle("on", k === i));
    el.querySelector('[data-ob="prev"]').style.visibility = i === 0 ? "hidden" : "visible";
    el.querySelector('[data-ob="next"]').textContent = i === N - 1 ? "เริ่มใช้งาน" : "ถัดไป";
    el.querySelector(".ob-skip").style.visibility = i === N - 1 ? "hidden" : "visible";
  };
  track.addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
  const done = () => { try { localStorage.setItem(OB_KEY, "1"); } catch (e) { } el.remove(); document.body.classList.remove("ob-open"); try { if (!localStorage.getItem("cd-start-v1") && typeof startScreen === "function") setTimeout(startScreen, 150); } catch (e) { } };
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-ob], [data-ob-dot]"); if (!b) return;
    if (b.dataset.obDot !== undefined) return go(+b.dataset.obDot);
    const a = b.dataset.ob;
    if (a === "skip") return done();
    if (a === "prev") return go(idx() - 1);
    if (a === "next") return idx() >= N - 1 ? done() : go(idx() + 1);
  });
  document.addEventListener("keydown", function k(e) { if (!document.getElementById("ob")) return document.removeEventListener("keydown", k); if (e.key === "ArrowRight") go(idx() + 1); if (e.key === "ArrowLeft") go(idx() - 1); if (e.key === "Escape") done(); });
  sync();
}
/* เปิดอัตโนมัติครั้งแรก */
(function () {
  let seen = false; try { seen = !!localStorage.getItem(OB_KEY); } catch (e) { seen = true; }
  if (!seen) setTimeout(showOnboarding, 400);
})();
document.addEventListener("click", e => { if (e.target.closest("[data-howto]")) showOnboarding(); });
