---
name: blotato-brand
description: Set up or update a brand for the Blotato content skills - create its folder from the template, fill in its voice guide, and connect its Blotato social account IDs. Use when the user says "add a brand", "set up <brand> for posting", "connect my LinkedIn/Instagram to <brand>", "update <brand>'s voice", or when another blotato-* skill finds a brand or platform missing.
---

# Blotato brand setup

Brands live in `content/brands/<slug>/`:
- `brand.json` — Blotato account IDs per platform, timezone, schedule and visual preferences.
- `voice.md` — who the brand is, audience, voice, pillars, CTAs, rules, examples.

`content/brands/_template/` is the blank copy. Never post as `_template`.

All API calls go through `node content/blotato/cli.mjs` (run `help` for commands). See `content/README.md`.

## Steps

1. **Check the key.** Run `node content/blotato/cli.mjs me`. If it says the key is missing, tell the user to add `BLOTATO_API_KEY=...` to `.env.local` (Blotato → Settings → API). Never ask them to paste the key into chat. If it cannot reach backend.blotato.com in a cloud session, say the environment must allow that host, and stop.
2. **Pick or create the brand.** `node content/blotato/cli.mjs brands` lists existing ones. For a new brand, ask for its name, choose a lowercase-dash slug, and copy the template:
   `cp -r content/brands/_template content/brands/<slug>`, then set `name`, `slug`, `timezone`, `website` in `brand.json`.
3. **Voice guide.** Ask the questions in `voice.md` one or two at a time (who we are, audience, tone, pillars, CTA, rules, example posts). If they give a website, offer to draft the guide from it and have them correct it. Write their answers into `voice.md` in plain language.
4. **Connect accounts.** Run `node content/blotato/cli.mjs accounts` and show the list (platform, name, id). Ask which account belongs to this brand on each platform. Fill `platforms.<platform>.accountId`.
   - Facebook (required) and LinkedIn company pages (optional; blank posts to the personal profile): run `subaccounts <accountId> --platform facebook|linkedin` and set `pageId`.
   - Pinterest: ask for the board ID (Blotato shows it when you publish a draft pin from its Remix screen) and set `boardId`.
   - TikTok / YouTube: confirm the `defaults` (privacy) with the user.
   - Leave `accountId` empty for platforms this brand doesn't use; skills skip them.
5. **Schedule.** Confirm posts per week, preferred local times and blackout dates in `schedule`.
6. **Show a summary** (enabled platforms, timezone, voice in three lines) and remind them to commit the brand folder. Account IDs are not secrets, but the API key is and stays in `.env.local`.
