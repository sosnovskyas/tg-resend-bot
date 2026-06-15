# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project goal

A Telegram message-forwarding service that monitors a closed channel (where the user is a subscriber but **not** the owner) and instantly forwards matching messages to another channel (where the user **is** the owner). Forwarding is selective: messages can be filtered by media type (images) and by keyword presence in the text.

## Technology stack

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node.js 20+ | — |
| Telegram client | [GramJS](https://github.com/gram-js/gramjs) (MTProto) | Required for reading channels as a regular user (the Bot API cannot read channels the bot isn't a member of); GramJS is the JS port of Telethon |
| Config | `.env` + `dotenv` | Keeps secrets out of code |
| Persistence | `better-sqlite3` | Tracks forwarded message IDs to prevent duplicates on restart |

## Architecture

```
src/
  index.js        — entry point: loads config, starts GramJS client, registers event handler
  config.js       — loads and validates env vars
  filters.js      — pure functions: keywordMatch(text, keywords), isImage(message)
  forwarder.js    — event handler: applies filters, forwards via client.forwardMessages or sendFile
  db.js           — better-sqlite3 wrapper: initDb(), markForwarded(msgId), isForwarded(msgId)
```

**Key design point:** GramJS runs as a *user* session (not a bot token), so it can receive `NewMessage` events from any channel the account is subscribed to. The destination channel is posted to using the same user client (or via a bot that is an admin there — either works).

## Environment variables

```
API_ID=           # from https://my.telegram.org
API_HASH=         # from https://my.telegram.org
SESSION=          # base64 string saved after first login (StringSession)
SOURCE_CHANNEL=   # username or numeric ID of the source channel
DEST_CHANNEL=     # username or numeric ID of the destination channel
KEYWORDS=         # comma-separated keywords to match (empty = forward everything)
FORWARD_IMAGES=true  # whether to forward photo/image messages
```

## Running

**Production (Docker):**
```bash
docker compose up -d
docker compose logs -f   # watch logs
```

**Development (with hot-reload):**
```bash
docker compose -f docker-compose.dev.yml up
```
Files in `src/` are mounted as volumes and watched by nodemon — changes auto-reload without rebuilding the image.

## Key GramJS patterns used

- `client.addEventHandler(handler, new NewMessage({ chats: [SOURCE_CHANNEL] }))` — subscribe to new messages
- `client.forwardMessages(DEST_CHANNEL, { messages: [msgId], fromPeer: SOURCE_CHANNEL })` — forward preserving original sender
- Alternatively `client.sendFile` / `client.sendMessage` when re-posting (strips origin attribution)
