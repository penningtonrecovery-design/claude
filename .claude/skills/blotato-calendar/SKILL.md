---
name: blotato-calendar
description: Plan a week or month of social content for a brand across its platforms, write every post, and schedule the whole calendar in Blotato after the user approves it. Use when the user asks for a "content calendar", "plan next week's posts", "a month of content for <brand>", "fill our queue", or "batch schedule posts".
---

# Content calendar with Blotato

Uses `node content/blotato/cli.mjs` (see `content/README.md`).

## Steps

1. **Scope.** Brand, date range (default: next Monday–Sunday), platforms (default: the brand's enabled ones), any themes, launches, events or offers to feature. Read `voice.md` and `brand.json` (`schedule.postsPerWeek`, `preferredTimes`, `blackoutDates`, `timezone`).
2. **Plan first, write second.** Produce a table: date, local time, platform, pillar, topic/angle, format (text, thread, image, carousel, video), CTA. Balance pillars from voice.md, mix formats, keep the per-platform cadence, skip blackout dates, and keep at most one post per platform per day unless asked. Account for US holidays and seasonal moments relevant to the audience. Get the user's OK on the plan (or changes) before writing posts.
3. **Write every post** in the brand voice, following the platform rules in the blotato-post skill. No invented stats, testimonials or results.
4. **Visuals.** List the posts that need images or video. Offer to make them with the blotato-visuals skill (it spends credits — confirm the count first), or ask the user for media and `upload` it. Posts on Instagram/TikTok/YouTube/Pinterest can't be scheduled without media.
5. **Write the calendar file** `content/calendars/<brand>-<start-date>.json`:
   ```json
   { "brand": "acme", "range": "2026-12-01..2026-12-07", "posts": [
     { "platform": "linkedin", "scheduledTime": "2026-12-01T08:30:00-05:00", "pillar": "...", "text": "...", "mediaUrls": [] }
   ] }
   ```
   (`brand` at the top applies to every post; extra fields like `pillar` are ignored by the API.)
6. **Validate:** `node content/blotato/cli.mjs validate <file>`; fix all errors.
7. **Approve.** Show the full calendar grouped by day: local time, platform, account, the exact text, media. Ask to approve all, approve some (mark the rest `"status": "hold"`; the CLI skips `hold` and `posted` posts), edit, or cancel.
8. **Schedule after a clear yes:** `node content/blotato/cli.mjs post <file> --confirm`. It records `postSubmissionId` per post and skips ones already sent if you rerun after a failure.
9. **Report** how many were scheduled per platform, any failures with the reason, and remind them they can review or move posts in Blotato's calendar.
