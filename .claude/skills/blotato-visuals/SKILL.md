---
name: blotato-visuals
description: Create images, quote cards, carousels/slideshows and short faceless videos with Blotato's visual templates for a brand, then attach them to posts. Use when the user asks for "a carousel", "an infographic", "a quote card", "a faceless video", "a reel/TikTok video", "make an image for this post", or a post needs media for Instagram, TikTok, YouTube or Pinterest.
---

# Visuals and video with Blotato templates

Uses `node content/blotato/cli.mjs` (see `content/README.md`). Creating visuals can spend Blotato credits (AI images, AI video and voiceover cost more). Always confirm before creating.

## Steps

1. **Brief.** Brand (read `voice.md` and `brand.json` `visuals`), what the visual is for, platform and format (square image, 4:5 carousel, 9:16 vertical video), the message, and any text that must appear exactly.
2. **Choose a template.** Start with `brand.json` `visuals.preferredTemplateIds`. Otherwise run `node content/blotato/cli.mjs templates` (or `--search carousel|quote|video|infographic`) and suggest 2–3 that fit, with their descriptions.
3. **Get its inputs:** `cli.mjs templates --id <templateId>` returns the input schema (`inputs[]` with `name`, `label`, and `type.t` = text | image | boolean | enum | array; an input with no `type.default` is required). Fill every required input. Image inputs need public URLs. Alternatively give a `prompt` and let Blotato fill the template from it; prefer explicit inputs when wording matters.
4. **Write the spec** to `content/drafts/<date>-<brand>-visual-<topic>.json`:
   ```json
   { "templateId": "...", "inputs": { "...": "..." }, "prompt": "", "render": true }
   ```
   Keep all on-image text in the brand voice; no invented stats, logos you don't own, or real people's likenesses without permission.
5. **Confirm.** Show the template, every input (especially on-screen text and any script/voiceover), and say it may use credits. Dry run: `cli.mjs visual <file>`. After a clear yes: `cli.mjs visual <file> --confirm`.
6. **Wait.** Poll `cli.mjs visual-status <id>` every 30–60 seconds (videos can take several minutes). Status moves through steps like `generating-script` → `queueing` → done; if it stalls or fails, mention credits and the Blotato page `https://my.blotato.com/videos/<id>`.
7. **Review.** When done, share the media URL(s) from the response and ask the user to look before it's used. Revisions mean a new creation (more credits) — confirm again.
8. **Use it.** Put the URL(s) into the post spec's `mediaUrls`, set `"aiGenerated": true` if it contains AI-generated imagery, video or voice, and hand off to blotato-post / blotato-calendar to approve and schedule. Blotato-made media is already hosted, so no upload is needed.
