/* เมืองที่รองรับแผนที่ถนนออฟไลน์ + รถไฟฟ้า (bbox = [ตะวันตก, ใต้, ตะวันออก, เหนือ] แบบ WGS-84) */
const CITIES = {
  chengdu:  { th: "เฉิงตู",    zh: "成都",   center: [104.06, 30.66],  zoom: 11.6, bbox: [103.80, 30.50, 104.30, 30.85], file: "chengdu.pmtiles",  mb: 17 },
  beijing:  { th: "ปักกิ่ง",   zh: "北京",   center: [116.397, 39.909], zoom: 11,   bbox: [116.10, 39.75, 116.70, 40.10], file: "beijing.pmtiles",  mb: 25 },
  shanghai: { th: "เซี่ยงไฮ้", zh: "上海",   center: [121.473, 31.232], zoom: 11,   bbox: [121.20, 30.95, 121.85, 31.42], file: "shanghai.pmtiles", mb: 28 },
  harbin:   { th: "ฮาร์บิน",   zh: "哈尔滨", center: [126.63, 45.76],  zoom: 11.6, bbox: [126.20, 45.58, 126.85, 45.90], file: "harbin.pmtiles",   mb: 9 }
};
const inBBox = (ll, b) => !!ll && ll[0] > b[0] && ll[0] < b[2] && ll[1] > b[1] && ll[1] < b[3];
const cityNames = () => Object.values(CITIES).map(c => c.th).join(" ");
