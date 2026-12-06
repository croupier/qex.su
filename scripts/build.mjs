import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const assets = join(root, "assets");
const dist = join(root, "dist");
const fonts = join(assets, "fonts");

const require = createRequire(join(root, "noop.js"));

// Точку входа локального CLI ищем через его package.json: на Windows `npx` — это .cmd-файл,
// а execFileSync без shell умеет запускать только исполняемые файлы.
const localBin = (packageName) => {
  const packageDir = dirname(require.resolve(`${packageName}/package.json`));
  const bin = require(join(packageDir, "package.json")).bin;
  const entry = typeof bin === "string" ? bin : Object.values(bin)[0];
  return join(packageDir, entry);
};

mkdirSync(fonts, { recursive: true });
rmSync(join(assets, "styles.css"), { force: true });
rmSync(dist, { recursive: true, force: true });

// 1. Tailwind v4 из src/input.css в assets/styles.css: в git он не попадает, но нужен в dist.
execFileSync(
  process.execPath,
  [localBin("@tailwindcss/cli"), "-i", "./src/input.css", "-o", "./assets/styles.css", "--minify"],
  { cwd: root, stdio: "inherit" },
);

// 2. Переменные шрифты: копируем ровно те подмножества, на которые ссылается src/input.css,
//    плюс лицензии OFL рядом. Latin-ext и математика в лендинге не используются — не тащим их в dist.
const fontFiles = [
  ["@fontsource-variable/onest", "onest", ["onest-cyrillic-wght-normal.woff2", "onest-latin-wght-normal.woff2"]],
  ["@fontsource-variable/unbounded", "unbounded", ["unbounded-cyrillic-wght-normal.woff2", "unbounded-latin-wght-normal.woff2"]],
];

for (const [packageName, prefix, files] of fontFiles) {
  const source = join(root, "node_modules", packageName, "files");
  if (!existsSync(source)) {
    throw new Error(`Font package not found: ${packageName}`);
  }
  for (const file of files) {
    cpSync(join(source, file), join(fonts, file));
  }
  cpSync(join(root, "node_modules", packageName, "LICENSE"), join(fonts, `${prefix}-OFL.txt`));
}

// 3. К стилевой ссылке добавляется хеш содержимого — правка стилей не требует правки HTML.
const stylesPath = join(assets, "styles.css");
const styles = readFileSync(stylesPath, "utf8");
if (!styles.endsWith("\n")) writeFileSync(stylesPath, `${styles}\n`);
const stylesVersion = createHash("sha256").update(styles).digest("hex").slice(0, 12);

// 4. dist/ — ровно то, что уйдёт на Pages: страницы, ассеты и служебные файлы.
writeFileSync(join(root, ".nojekyll"), "");
mkdirSync(dist, { recursive: true });

for (const file of readdirSync(root)) {
  if (file.endsWith(".html")) {
    const html = readFileSync(join(root, file), "utf8");
    writeFileSync(
      join(dist, file),
      html.replaceAll("./assets/styles.css", `./assets/styles.css?v=${stylesVersion}`),
    );
  } else if (["manifest.webmanifest", "robots.txt", "sitemap.xml", ".nojekyll", "CNAME"].includes(file)) {
    cpSync(join(root, file), join(dist, file));
  }
}

cpSync(assets, join(dist, "assets"), { recursive: true });
console.log(`Сайт собран в dist/ (styles.css?v=${stylesVersion})`);
