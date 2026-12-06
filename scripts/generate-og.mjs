import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Обложка для соцсетей (1200×630) рисуется headless-браузером, а не растровой библиотекой:
// здесь нужны фирменные переменные шрифты и та же типографика, что на страницах.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, ".tmp");
const page = join(tmp, "og.html");
const out = join(root, "assets", "og-image.png");

const chromeCandidates = [
  process.env.CHROME,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const chrome = chromeCandidates.find((candidate) => existsSync(candidate));
if (!chrome) {
  throw new Error("Не найден Chrome или Edge: задайте переменную окружения CHROME");
}

const font = (family, file, range) => `
@font-face {
  font-family: "${family}";
  src: url("../assets/fonts/${file}") format("woff2-variations");
  font-weight: 200 900;
  unicode-range: ${range};
}`;

const cyrillic = "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116";
const latin = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2192";

mkdirSync(tmp, { recursive: true });
rmSync(out, { force: true });

writeFileSync(
  page,
  `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<style>
${font("Onest Variable", "onest-cyrillic-wght-normal.woff2", cyrillic)}
${font("Onest Variable", "onest-latin-wght-normal.woff2", latin)}
${font("Unbounded Variable", "unbounded-cyrillic-wght-normal.woff2", cyrillic)}
${font("Unbounded Variable", "unbounded-latin-wght-normal.woff2", latin)}

* { margin: 0; box-sizing: border-box; }

body {
  width: 1200px;
  height: 630px;
  overflow: hidden;
  background: #10171c;
  background-image:
    linear-gradient(rgba(124, 231, 178, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(124, 231, 178, 0.05) 1px, transparent 1px),
    radial-gradient(circle at 84% 16%, rgba(124, 231, 178, 0.22), transparent 22rem),
    radial-gradient(circle at 6% 88%, rgba(15, 122, 85, 0.3), transparent 26rem);
  color: #f4f2ea;
  font-family: "Onest Variable", sans-serif;
}

.wrap { height: 630px; padding: 54px 64px; display: flex; flex-direction: column; }

.brand { display: flex; align-items: center; gap: 14px; font-size: 22px; letter-spacing: 0.12em; }

.mark {
  width: 44px; height: 44px; border-radius: 12px; background: #7ce7b2; color: #10171c;
  display: flex; align-items: center; justify-content: center;
  font-family: "Unbounded Variable", sans-serif; font-weight: 700; font-size: 22px; letter-spacing: 0;
}

h1 {
  margin-top: 44px;
  font-family: "Unbounded Variable", sans-serif;
  font-size: 64px; line-height: 1.16; font-weight: 700; max-width: 1010px;
}

h1 em { font-style: normal; color: #7ce7b2; }

p.lead { margin-top: 20px; font-size: 24px; line-height: 1.45; color: rgba(244, 242, 234, 0.78); max-width: 900px; }

.list { margin-top: auto; display: flex; gap: 14px; }

.item {
  flex: 1; border: 1px solid #2a3742; border-radius: 16px; background: rgba(26, 36, 44, 0.85);
  padding: 18px 20px;
}

.item b { display: block; font-family: "Unbounded Variable", sans-serif; font-size: 22px; font-weight: 700; }

.item span { display: block; margin-top: 6px; font-size: 17px; line-height: 1.35; color: rgba(244, 242, 234, 0.62); }

.foot { margin-top: 22px; display: flex; align-items: center; gap: 18px; font-size: 19px; color: rgba(244, 242, 234, 0.5); }
.foot b { color: #7ce7b2; font-weight: 600; }
</style>
</head>
<body>
<div class="wrap">
  <div class="brand"><div class="mark">Q</div>QEX</div>
  <h1>Один бренд. <em>Три инструмента</em></h1>
  <p class="lead">OneBar, Commander и Switcher — утилиты, написанные с нуля. Открытый код, без рекламы и продажи данных.</p>
  <div class="list">
    <div class="item"><b>OneBar</b><span>поиск и действия на Android</span></div>
    <div class="item"><b>Commander</b><span>файлы, две панели, SSH</span></div>
    <div class="item"><b>Switcher</b><span>раскладка по хоткею</span></div>
  </div>
  <div class="foot"><b>qex.su</b>0 ₽ · GitHub Releases · контрольные суммы SHA-256</div>
</div>
</body>
</html>
`,
  "utf8",
);

execFileSync(chrome, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  "--force-device-scale-factor=1",
  "--window-size=1200,630",
  "--virtual-time-budget=6000",
  `--screenshot=${out}`,
  pathToFileURL(page).href,
]);

const bytes = readFileSync(out);
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1200 || height !== 630) {
  throw new Error(`Обложка вышла ${width}×${height}, ожидалось 1200×630`);
}

console.log(`Обложка: ${out} (${width}×${height})`);
