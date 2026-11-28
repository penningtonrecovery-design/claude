# Social content with Blotato

Claude Code skills that write social posts in each brand's voice and publish or
schedule them through [Blotato](https://www.blotato.com). This is separate from
the Fatherly Friend app; nothing in `src/` uses it.

**Nothing is published without your approval.** Every skill shows you the exact
text, media, account and time first. The CLI refuses to post, create visuals or
run extractions (which can spend Blotato credits) unless it is given `--confirm`,
which the skills pass only after you say yes.

## Skills (in `.claude/skills/`)

| Skill | Say something like |
| --- | --- |
| `blotato-brand` | "Set up a new brand", "connect our Instagram to acme" |
| `blotato-post` | "Write a LinkedIn post about…", "schedule this for Tuesday 9am" |
| `blotato-repurpose` | "Turn this YouTube video into a week of posts" |
| `blotato-calendar` | "Plan next week's content for acme" |
| `blotato-visuals` | "Make a carousel / quote card / faceless video for this" |

## One-time setup

1. In Blotato, connect your social accounts, then copy your API key (Settings → API).
2. Add it to `.env.local` at the repo root (never commit it, never paste it into chat):
   ```
   BLOTATO_API_KEY=your-key
   ```
3. Ask Claude to "set up a brand" — the `blotato-brand` skill copies
   `content/brands/_template/`, interviews you for the voice guide, and fills in
   your Blotato account IDs.

Cloud sessions: `backend.blotato.com` must be allowed in the environment's
network settings, and the key must be available there.

## Layout

```
content/
  blotato/cli.mjs      Blotato API helper the skills call (node, no dependencies)
  blotato/lib.mjs      validation and request building (unit-tested)
  brands/_template/    brand.json (account IDs, timezone, schedule) + voice.md
  brands/<slug>/       one folder per brand
  drafts/              post and visual specs waiting for approval / sent
  calendars/           weekly or monthly calendars
```

## CLI

```
node content/blotato/cli.mjs help
node content/blotato/cli.mjs accounts               # find account IDs
node content/blotato/cli.mjs validate content/drafts/x.json
node content/blotato/cli.mjs post content/drafts/x.json            # dry run
node content/blotato/cli.mjs post content/drafts/x.json --confirm  # send
```

A spec file is one post, a list, or `{ "brand": "...", "posts": [...] }`:

```json
{ "brand": "acme", "platform": "linkedin", "text": "…",
  "mediaUrls": [], "scheduledTime": "2026-12-02T09:00:00-05:00", "target": {} }
```

Optional fields: `additionalPosts` (X/Threads/Bluesky threads), `useNextFreeSlot`,
`aiGenerated` (sets TikTok/YouTube AI disclosure), `status: "hold"` (skip). After
sending, each post gets `status` and `postSubmissionId`, so a rerun skips posts
already sent.

The API details come from Blotato's official n8n node (v1.0.10) because their docs
site wasn't reachable when this was built; confirm against
https://help.blotato.com/api if a call fails.
