// สร้างโลโก้/ไอคอน Wanla ทุกขนาด (เว็บ, Android, iOS, splash) จากแบบเดียว
// ใช้: npm i --no-save sharp && node scripts/make-brand.mjs
// แบบ: ปฏิทินหัวแดง ข้างในภูเขา + พระอาทิตย์ทอง · ตัวอักษร "wanla" ตัวเล็ก เส้นกลมมน
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const RED = "#D8352A", GOLD = "#F2B233", INK = "#1E1B18", CREAM = "#FFF7EC";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");

/* ปฏิทิน (กรอบ 120x120 จุดกลาง ~60,60) */
const calendar = (ink = INK, paper = "#FFFFFF") => `
  <rect x="10" y="18" width="100" height="92" rx="18" fill="${paper}" stroke="${ink}" stroke-width="7"/>
  <path d="M10 36 A18 18 0 0 1 28 18 H92 A18 18 0 0 1 110 36 V48 H10 Z" fill="${RED}" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/>
  <rect x="33" y="5" width="9" height="24" rx="4.5" fill="${ink}"/>
  <rect x="78" y="5" width="9" height="24" rx="4.5" fill="${ink}"/>
  <circle cx="82" cy="65" r="9" fill="${GOLD}"/>
  <path d="M24 97 L48 68 L61 83 L73 71 L96 97 Z" fill="${ink}" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/>`;

/* ตัวอักษร wanla (เส้นกลม หนา 13) กรอบ x 0..224, y 19..81 */
const wordmark = color => `<g fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">
  <path d="M10 46 L19 74 L28 54 L37 74 L46 46"/>
  <circle cx="76" cy="60" r="14"/><path d="M90 46 V74"/>
  <path d="M112 74 V46 M112 60 A12 12 0 0 1 136 60 V74"/>
  <path d="M158 25 V74"/>
  <circle cx="194" cy="60" r="14"/><path d="M208 46 V74"/>
</g>`;

/* ไอคอนแอปสี่เหลี่ยมเต็ม (iOS ตัดมุมเอง, PWA maskable) */
const appIcon = (size = 1024, { round = 0, circle = false, scale = 0.6 } = {}) => {
  const s = size * scale / 120, off = (size - 120 * s) / 2;
  const bg = circle ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${GOLD}"/>`
    : `<rect width="${size}" height="${size}" rx="${round}" fill="${GOLD}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg}<g transform="translate(${off} ${off - s * 0.5}) scale(${s})">${calendar()}</g></svg>`;
};
/* ชั้นหน้าของไอคอน Android (โปร่งใส) */
const fgIcon = size => {
  const s = size * 0.62 / 120, off = (size - 120 * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><g transform="translate(${off} ${off - s * 0.5}) scale(${s})">${calendar()}</g></svg>`;
};
/* โลโก้แนวนอน: ไอคอน + wanla */
const logo = (dark = false) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" width="400" height="120">
  <title>Wanla</title>
  <g transform="translate(4 2) scale(0.96)">${calendar(dark ? "#FFFFFF" : INK, dark ? INK : "#FFFFFF")}</g>
  <g transform="translate(140 6) scale(1.1)">${wordmark(dark ? "#FFFFFF" : RED)}</g>
</svg>`;
/* splash: ไอคอนมุมมน + wanla ใต้ไอคอน กลางจอ */
const splash = (w, h, dark) => {
  const m = Math.min(w, h), ic = m * 0.26, x = (w - ic) / 2, y = h / 2 - ic * 0.75;
  const wmW = ic * 1.1, wmS = wmW / 224, wy = y + ic + ic * 0.16;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${dark ? INK : CREAM}"/>
  <g transform="translate(${x} ${y})">${appIcon(ic, { round: ic * 0.225 }).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</g>
  <g transform="translate(${(w - wmW) / 2} ${wy - 19 * wmS}) scale(${wmS})">${wordmark(dark ? "#FFFFFF" : RED)}</g></svg>`;
};

const png = async (svg, file, flatten) => {
  let p = sharp(Buffer.from(svg));
  if (flatten) p = p.flatten({ background: flatten });
  await p.png({ compressionLevel: 9 }).toFile(file);
};
const sizeOf = async f => { const m = await sharp(f).metadata(); return [m.width, m.height]; };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);

// ไฟล์แบรนด์ (SVG) สำหรับเอาไปใช้ที่อื่น
fs.mkdirSync(path.join(root, "brand"), { recursive: true });
fs.writeFileSync(path.join(root, "brand/Wanla-logo.svg"), logo(false));
fs.writeFileSync(path.join(root, "brand/Wanla-logo-dark.svg"), logo(true));
fs.writeFileSync(path.join(root, "brand/Wanla-app-icon.svg"), appIcon(1024));
fs.writeFileSync(path.join(root, "brand/wordmark.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 14 226 72">${wordmark(RED)}</svg>`);

// เว็บ / PWA
fs.writeFileSync(path.join(root, "icon.svg"), appIcon(512, { round: 0 }));
for (const n of [180, 192, 512]) await png(appIcon(n), path.join(root, `icon-${n}.png`), GOLD);

// ต้นฉบับสำหรับ @capacitor/assets (ถ้าใช้ภายหลัง)
await png(appIcon(1024), path.join(root, "assets/icon-only.png"), GOLD);
await png(fgIcon(1024), path.join(root, "assets/icon-foreground.png"));
await png(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="${GOLD}"/></svg>`, path.join(root, "assets/icon-background.png"));
await png(splash(2732, 2732, false), path.join(root, "assets/splash.png"));
await png(splash(2732, 2732, true), path.join(root, "assets/splash-dark.png"));

// Android
const res = path.join(root, "android/app/src/main/res");
for (const f of walk(res).filter(f => f.endsWith(".png"))) {
  const [w, h] = await sizeOf(f), b = path.basename(f);
  if (b === "ic_launcher.png") await png(appIcon(w, { round: w * 0.18, scale: 0.58 }), f);
  else if (b === "ic_launcher_round.png") await png(appIcon(w, { circle: true, scale: 0.54 }), f);
  else if (b === "ic_launcher_foreground.png") await png(fgIcon(w), f);
  else if (b === "ic_launcher_background.png") await png(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${GOLD}"/></svg>`, f);
  else if (b === "splash.png") await png(splash(w, h, f.includes("night")), f);
}
fs.writeFileSync(path.join(res, "values/ic_launcher_background.xml"), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${GOLD}</color>\n</resources>\n`);

// iOS (ไอคอนห้ามมีช่องโปร่งใส)
const xc = path.join(root, "ios/App/App/Assets.xcassets");
await png(appIcon(1024), path.join(xc, "AppIcon.appiconset/AppIcon-512@2x.png"), GOLD);
for (const f of walk(path.join(xc, "Splash.imageset")).filter(f => f.endsWith(".png"))) {
  const [w, h] = await sizeOf(f);
  await png(splash(w, h, f.includes("dark")), f);
}
console.log("brand assets done");
