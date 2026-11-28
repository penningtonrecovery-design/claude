---
name: blotato-post
description: Write a social post in a brand's voice and publish or schedule it through Blotato after the user approves it. Use when the user says "post this", "write a LinkedIn/X/Instagram post about...", "schedule a post for <brand>", "tweet this", "share this on all our channels", or asks for a thread.
---

# Write and post with Blotato

Uses `node content/blotato/cli.mjs` (see `content/README.md`). Nothing is published without the user's explicit approval of the exact text, media, account and time.

## Steps

1. **Brand.** Identify the brand (ask if unclear; `cli.mjs brands` lists them). Read `content/brands/<slug>/voice.md` and `brand.json`. If the brand or a requested platform isn't set up, switch to the blotato-brand skill first.
2. **Brief.** Get the topic, goal, platforms (default: the brand's enabled platforms the user names), any link or media, and when to post. Ask only for what's missing.
3. **Write one version per platform**, following voice.md exactly and each platform's norms:
   - X/Twitter ≤280 chars per post (threads via `additionalPosts`); Bluesky ≤300; Threads ≤500.
   - LinkedIn ≤3000, hook in the first line, short paragraphs, link at the end or in a comment.
   - Instagram ≤2200 and needs an image/video; TikTok and YouTube need a video; Pinterest needs an image (≤500 chars).
   - Facebook: conversational; `target.link` for a link preview.
   Use the brand's CTA and rules. Never invent statistics, quotes, client results or testimonials; if a claim needs a source, ask for it.
4. **Media.** For media the user provides, run `cli.mjs upload <url-or-file>` and use the returned Blotato URL. For new visuals, use the blotato-visuals skill. If media is AI-generated, set `"aiGenerated": true` on the spec (sets TikTok/YouTube AI disclosure).
5. **Time.** Convert the requested time to ISO 8601 with the brand's timezone offset (e.g. `2026-12-02T09:00:00-05:00`). Use `"useNextFreeSlot": true` if they want Blotato's queue. No time means immediate — say so explicitly.
6. **Write the spec** to `content/drafts/<YYYY-MM-DD>-<brand>-<short-topic>.json` — a list of post specs:
   ```json
   [{ "brand": "acme", "platform": "linkedin", "text": "...", "mediaUrls": [], "scheduledTime": "2026-12-02T09:00:00-05:00", "target": {} }]
   ```
   Thread: `"additionalPosts": [{ "text": "2/ ..." }]`. Platform options go in `target` (YouTube `title` + `privacyStatus`; TikTok `privacyLevel`; Instagram `mediaType` reel|story, `altText`; Pinterest `title`, `link`; Threads `replyControl`).
7. **Validate:** `node content/blotato/cli.mjs validate <file>`. Fix every error and rerun.
8. **Ask for approval.** Show, per post: platform, account name, the exact final text, media, and the scheduled time in the brand's local time (or "publishes immediately"). Ask: approve, edit, or cancel. Edits → update the file, revalidate, show again.
9. **Send only after a clear yes:** `node content/blotato/cli.mjs post <file> --confirm`. The file is updated with `status` and `postSubmissionId`; rerunning skips posts already sent.
10. **Report** what was sent or scheduled. For immediate posts, check `cli.mjs post-status <postSubmissionId>` after ~30 seconds and share the public URL or the error.
