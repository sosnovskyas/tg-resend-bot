# tg-resend-bot

Сервис для автоматической пересылки сообщений из закрытого Telegram-канала (подписчик) в собственный канал (владелец). Управляется через веб-интерфейс на порту 3000.

## Стек

- **Node.js 20 + TypeScript** — NestJS-приложение
- **GramJS (MTProto)** — читает каналы от имени пользователя (не бота)
- **sql.js** — SQLite без нативной компиляции, хранит дедупликацию и лог
- **Docker** — prod и dev конфигурации

## Быстрый старт

### 1. Получить API credentials

Зайти на [my.telegram.org](https://my.telegram.org), создать приложение, скопировать `API_ID` и `API_HASH`.

### 2. Настроить окружение

```bash
cp .env.example .env
# заполнить API_ID, API_HASH, SOURCE_CHANNEL, DEST_CHANNEL
```

### 3. Авторизоваться в Telegram

```bash
npm install --ignore-scripts
npm run login
# ввести номер телефона, код из Telegram, пароль 2FA если есть
# скопировать SESSION= в .env
```

### 4. Запустить

```bash
# dev (с hot-reload)
docker compose -f docker-compose.dev.yml up

# prod
docker compose up -d
```

Открыть **http://localhost:3000**

## Переменные окружения

| Переменная | Описание |
|---|---|
| `API_ID` | ID приложения с my.telegram.org |
| `API_HASH` | Hash приложения с my.telegram.org |
| `SESSION` | Строка сессии после логина |
| `SOURCE_CHANNEL` | Username или ID канала-источника |
| `DEST_CHANNEL` | Username или ID канала-назначения |
| `KEYWORDS` | Ключевые слова через запятую (пусто = пересылать всё) |
| `FORWARD_IMAGES` | `true` / `false` — пересылать изображения |
| `DB_PATH` | Путь к SQLite базе (default: `/app/data/forwarded.db`) |
| `PORT` | Порт веб-интерфейса (default: `3000`) |

## Веб-интерфейс

| Вкладка | Функция |
|---|---|
| **Статус** | Состояние бота, кнопки Start / Stop |
| **Логин** | Авторизация в Telegram (phone → code → 2FA) |
| **Настройки** | Ключевые слова и фильтр изображений |
| **Лог** | Последние 50 пересланных сообщений |

## Логика фильтрации

- `KEYWORDS` пуст → пересылать все сообщения
- `KEYWORDS` задан → пересылать только если текст содержит хотя бы одно слово (регистр не важен; для изображений проверяется подпись)
- `FORWARD_IMAGES=false` → изображения без текста пропускаются

Пересылка: сначала `forwardMessages` (сохраняет атрибуцию источника). Если канал запрещает пересылку — fallback на `sendMessage` / `sendFile`.

## Структура проекта

```
src/
  main.ts                  — точка входа, инициализация
  app.module.ts            — корневой модуль
  login.ts                 — CLI-скрипт для первичного логина
  config/
    config.service.ts      — конфиг из .env + settings.json
  db/
    db.service.ts          — SQLite: дедупликация и лог
  bot/
    bot.service.ts         — жизненный цикл клиента, обработчик сообщений
    bot.controller.ts      — REST: /api/status, /api/bot/*, /api/settings, /api/logs
  login/
    login.service.ts       — пошаговый логин через API
    login.controller.ts    — REST: /api/login/*
  common/
    filters.ts             — чистые функции фильтрации
  public/
    index.html             — веб-интерфейс (один файл)
```

## Dev-режим

Файлы в `src/` монтируются в контейнер как volume — изменения подхватывает nodemon без пересборки образа.

```bash
docker compose -f docker-compose.dev.yml up
# редактировать src/*.ts → сервер перезапускается автоматически
```
