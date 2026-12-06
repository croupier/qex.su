import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Иконки растеризуются из assets/favicon.svg headless-браузером: разметка чисто геометрическая,
// поэтому результат одинаков на Windows и в CI, а отдельная библиотека для кодирования PNG не нужна.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const assets = join(root, "assets");
const tmp = join(root, ".tmp");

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

// IHDR в PNG хранит размеры первыми 8 байтами после сигнатуры и длины заголовка.
const pngSize = (path) => {
  const bytes = readFileSync(path);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

const svg = readFileSync(join(assets, "favicon.svg"), "utf8");
const sizes = [
  ["icon-96.png", 96],
  ["icon-180.png", 180],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
];

mkdirSync(tmp, { recursive: true });

for (const [name, size] of sizes) {
  const page = join(tmp, `icon-${size}.html`);
  writeFileSync(
    page,
    `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8">` +
      `<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>` +
      `</head><body>${svg}</body></html>`,
    "utf8",
  );

  const out = join(assets, name);
  rmSync(out, { force: true });
  execFileSync(chrome, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--default-background-color=00000000",
    `--window-size=${size},${size}`,
    `--screenshot=${out}`,
    pathToFileURL(page).href,
  ]);

  const meta = pngSize(out);
  if (meta.width !== size || meta.height !== size) {
    throw new Error(`${name}: вышло ${meta.width}×${meta.height}, ожидалось ${size}×${size}`);
  }
  console.log(`${name}: ${size}x${size}`);
}
