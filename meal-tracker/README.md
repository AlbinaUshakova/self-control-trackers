# EatLog

Простой офлайн-first трекер приёмов пищи и перекусов.

Текущая реализация: `React + TypeScript + Vite + Tailwind CSS`.

## Визуальный стиль

- тёплый светлый фон, белые карточки и сливовый акцент
- общие стили интерфейса в `src/index.css`, цветовые токены в `tailwind.config.ts`
- элементы управления от 44 px, текст поля ввода 16 px, поддержка safe area
- вкладки управляются стрелками, Home и End; диалоги поддерживают Escape и удерживают фокус
- системные шрифты и существующие Lucide-иконки, без загрузки внешних ресурсов

Обновление оформления сохраняет существующие ключи `localStorage`, формат записей и целей.

## Ссылки

- Production (Vercel): `https://eatlog-tracker.vercel.app/`
- GitHub Pages: `https://albinaushakova.github.io/self-control-trackers/meal-tracker/`

## Что умеет

- добавлять приёмы пищи и перекусы
- показывать интервалы между приёмами, включая последний приём в дневнике дня
- считать статистику по дню и по периоду
- хранить данные локально: UserDefaults в iOS, `localStorage` в браузере
- экспортировать CSV и сохранять/восстанавливать резервные копии JSON
- использовать системное меню «Поделиться» на iPhone и iPad
- копировать краткий запрос на оценку КБЖУ и открывать временный чат ChatGPT
- работать как PWA через `service-worker.js`
- публиковать отдельные `support` и `privacy` страницы

## Структура

- [index.html](/Users/albina/Projects/active/self-control-trackers/meal-tracker/index.html) — Vite entrypoint
- [src/App.tsx](/Users/albina/Projects/active/self-control-trackers/meal-tracker/src/App.tsx) — основной React app shell и экраны
- [src/lib](/Users/albina/Projects/active/self-control-trackers/meal-tracker/src/lib) — storage, i18n, форматирование и вычисления
- [public/service-worker.js](/Users/albina/Projects/active/self-control-trackers/meal-tracker/public/service-worker.js) — офлайн-кеш и обновление PWA
- [public/manifest.json](/Users/albina/Projects/active/self-control-trackers/meal-tracker/public/manifest.json) — PWA manifest
- [support.html](/Users/albina/Projects/active/self-control-trackers/meal-tracker/support.html) и [privacy.html](/Users/albina/Projects/active/self-control-trackers/meal-tracker/privacy.html) — исходники публичных страниц
- [vercel.json](/Users/albina/Projects/active/self-control-trackers/meal-tracker/vercel.json) — маршрутизация для Vercel

## Маршруты

- `/` — основной URL приложения
- `/app` и `/app.html` — редирект на `/`
- `/index.html` — редирект на `/` на Vercel
- `/support` и `/support.html` — support page
- `/privacy` и `/privacy.html` — privacy page
- GitHub Pages: используйте `support.html` и `privacy.html` как каноничные публичные URL страниц

## Локальная разработка

Для локальной разработки:

```bash
npm install
npm run dev
```

Проверки и production build (Node 22.18+, рекомендуется 24):

```bash
npm test
npm run check:app-store
npm run build
```

## Ввод и статистика

Для голосового ввода можно использовать диктовку обычной клавиатуры устройства. EatLog использует стандартное текстовое поле и не запрашивает доступ к микрофону.
Дневная сводка находится на экране «Сегодня»; статистика по периоду доступна за 7, 14 и 21 день (по умолчанию 7).

## Деплой

### Vercel

- root directory проекта: `meal-tracker`
- production branch: `main`
- build command: `npm run build`
- output directory: `dist`

### GitHub Pages

GitHub Pages публикует содержимое папки `meal-tracker` по адресу:

`https://albinaushakova.github.io/self-control-trackers/meal-tracker/`

Публичные страницы на GitHub Pages:

- `https://albinaushakova.github.io/self-control-trackers/meal-tracker/support.html`
- `https://albinaushakova.github.io/self-control-trackers/meal-tracker/privacy.html`

## iOS и App Store

Нативный проект уже находится в `ios/App/App.xcodeproj`; повторно создавать его не нужно.
После изменений выполните `npm run build && npx cap sync ios`.
В iOS офлайн-режим доступен с первого запуска. Для переноса веб-дневника сохраните JSON-копию в «Цели → Данные» и восстановите её в iOS.

Порядок публикации и оставшиеся действия владельца: [app-store/SUBMISSION.md](app-store/SUBMISSION.md).
Результаты фактических проверок: [app-store/VALIDATION.md](app-store/VALIDATION.md).

## Текущее состояние

Проект ведётся как само приложение. Лендинг и preview-страницы больше не являются частью поддерживаемой структуры проекта.
Миграция на React/Vite/Tailwind завершена, но публичный smoke-check на реальном деплое всё ещё требуется перед релизом.

## Артефакты публикации

- `publish-checklist.md`
- `release-qa-checklist.md`
- `store-listing-copy.md`
- `privacy-policy.md`
- `version-notes.md`
- `native-packaging-setup.md`
