# qex.su — сайт-хаб продуктов QEX

Статичная страница-заглушка: список программ под брендом QEX и ссылки на их репозитории.
Публикуется на GitHub Pages из ветки `main`.

## Продукты

| Продукт | Что делает | Репозиторий | Страница |
| --- | --- | --- | --- |
| OneBar | поиск и запуск действий по приложениям, контактам и вебу на Android | [croupier/OneBar](https://github.com/croupier/OneBar) | [onebar.qex.su](https://onebar.qex.su/) |
| Commander | двухпанельный файловый менеджер с SSH-подключениями | [croupier/Filer](https://github.com/croupier/Filer) | [commander.qex.su](https://commander.qex.su/) |
| Switcher | перекодировка раскладки по хоткею, аналог Punto Switcher | [croupier/Switch](https://github.com/croupier/Switch) | [switcher.qex.su](https://switcher.qex.su/) |

## Структура

```
index.html            хаб
404.html              страница ошибки (GitHub Pages подхватывает её по имени)
src/input.css         вход Tailwind v4: токены бренда, базовые слои, компоненты
assets/               favicon, иконки, og-image, site.js
scripts/build.mjs     сборка в dist/: Tailwind, шрифты, хеш к styles.css
scripts/check.mjs     html-validate, целостность ссылок, переводы строк в конце файлов
scripts/serve.mjs     локальный просмотр dist на 8080 порту
scripts/generate-*.mjs  растеризация иконок и og-обложки через headless Chrome
```

В git не попадают `node_modules/`, `dist/`, собранный `assets/styles.css` и `assets/fonts/*.woff2` —
они появляются после `npm install && npm run build`.

## Команды

```bash
npm ci            # зависимости: Tailwind v4, шрифты, html-validate
npm run build     # dist/ + assets/styles.css + assets/fonts
npm run check     # валидность разметки и ссылок
npm run serve     # http://localhost:8080
npm run brand     # icon-96/180/192/512.png из assets/favicon.svg
npm run og        # assets/og-image.png 1200×630
```

`brand` и `og` нужны только при смене логотипа или заголовка: результат — PNG-файлы, они коммитятся.

## Как править

`main` защищён: прямые push запрещены, изменения попадают только через pull request.

```bash
git checkout -b feat/название-ветки
# правки, коммиты
git push -u origin feat/название-ветки
# дальше — PR в main из него; после зелёного Verify site можно мержить
```

Деплой идёт через GitHub Actions (`.github/workflows/pages.yml`): сборка, проверка, публикация
артефакта `dist/`. Поэтому в репозитории нет собранных ассетов, а сайт обновляется после мержа в `main`.

## Домен

В `CNAME` указан `qex.su`. В DNS домена нужны:

```
@     A      185.199.108.153
@     A      185.199.109.153
@     A      185.199.110.153
@     A      185.199.111.153
www   CNAME  croupier.github.io
```

Записей AAAA, указывающих на хостинг, в зоне быть не должно: IPv6-клиент иначе уйдёт на адрес
провайдера и получит заглушку вместо Pages.

## Шрифты

Onest и Unbounded (переменные, подмножества latin + cyrillic) приходят из пакетов
`@fontsource-variable/*` под SIL Open Font License 1.1; тексты лицензий кладутся рядом в
`assets/fonts/`.

## Лицензия

MIT — см. [LICENSE](LICENSE).
