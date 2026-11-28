// Pure helpers for the Blotato content skills: brand loading, post validation
// and request-body building. No network calls here, so it can be unit-tested.
//
// API shape taken from Blotato's official n8n node (@blotato/n8n-nodes-blotato
// 1.0.10) and the Pipedream Blotato components, since help.blotato.com was not
// reachable from the build environment.

import fs from "node:fs";
import path from "node:path";

export const API_BASE = "https://backend.blotato.com";

export const PLATFORMS = [
  "twitter",
  "linkedin",
  "facebook",
  "instagram",
  "tiktok",
  "pinterest",
  "threads",
  "bluesky",
  "youtube",
];

/** Platforms that accept a thread (content.additionalPosts). */
export const THREAD_PLATFORMS = ["twitter", "threads", "bluesky"];

/** Platforms Blotato rejects without at least one image or video. */
export const MEDIA_REQUIRED = ["instagram", "tiktok", "pinterest", "youtube"];

/**
 * Default per-post text limits. A brand can override one with
 * platforms.<name>.maxChars (for example an X Premium account).
 */
export const CHAR_LIMITS = {
  twitter: 280,
  linkedin: 3000,
  facebook: 63206,
  instagram: 2200,
  tiktok: 2200,
  pinterest: 500,
  threads: 500,
  bluesky: 300,
  youtube: 5000,
};

/** Target fields each platform may carry, beyond targetType. */
const TARGET_FIELDS = {
  twitter: [],
  bluesky: [],
  linkedin: ["pageId"],
  facebook: ["pageId", "mediaType", "link"],
  instagram: ["mediaType", "altText", "audioName", "collaborators", "coverImageUrl"],
  tiktok: [
    "privacyLevel",
    "disabledComments",
    "disabledDuet",
    "disabledStitch",
    "isBrandedContent",
    "isYourBrand",
    "isAiGenerated",
    "autoAddMusic",
    "isDraft",
    "title",
    "imageCoverIndex",
    "videoCoverTimestamp",
  ],
  pinterest: ["boardId", "title", "altText", "link"],
  threads: ["replyControl"],
  youtube: ["title", "privacyStatus", "shouldNotifySubscribers", "isMadeForKids", "containsSyntheticMedia"],
};

const ENUMS = {
  "facebook.mediaType": ["video", "reel"],
  "instagram.mediaType": ["reel", "story"],
  "tiktok.privacyLevel": ["SELF_ONLY", "PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR"],
  "threads.replyControl": ["everyone", "accounts_you_follow", "mentioned_only"],
  "youtube.privacyStatus": ["private", "public", "unlisted"],
};

const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

/** Repository root: two levels above content/blotato/. */
export function repoRoot() {
  return path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
}

export function brandsDir(root = repoRoot()) {
  return path.join(root, "content", "brands");
}

export function listBrands(root = repoRoot()) {
  const dir = brandsDir(root);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_") && fs.existsSync(path.join(dir, d.name, "brand.json")))
    .map((d) => d.name)
    .sort();
}

export function loadBrand(slug, root = repoRoot()) {
  if (!SLUG_RE.test(String(slug))) throw new Error(`Invalid brand slug "${slug}". Use lowercase letters, digits and dashes.`);
  const file = path.join(brandsDir(root), slug, "brand.json");
  if (!fs.existsSync(file)) {
    const known = listBrands(root);
    throw new Error(`No brand "${slug}" (looked for ${file}). Known brands: ${known.length ? known.join(", ") : "none yet"}.`);
  }
  const brand = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!brand.platforms || typeof brand.platforms !== "object") brand.platforms = {};
  return brand;
}

/** Platforms on a brand that have an account ID filled in. */
export function enabledPlatforms(brand) {
  return PLATFORMS.filter((p) => brand.platforms?.[p]?.accountId);
}

function hasTimezone(iso) {
  return /(Z|[+-]\d{2}:?\d{2})$/.test(iso);
}

/**
 * Check one post spec against a brand. Returns { errors, warnings }.
 * `now` is injectable for tests.
 *
 * Spec shape (our own, friendlier than Blotato's):
 *   { brand, platform, text, mediaUrls?, additionalPosts?, scheduledTime?,
 *     useNextFreeSlot?, aiGenerated?, target? }
 */
export function validatePost(spec, brand, now = new Date()) {
  const errors = [];
  const warnings = [];
  const p = spec?.platform;

  if (!PLATFORMS.includes(p)) {
    errors.push(`Unknown platform "${p}". Use one of: ${PLATFORMS.join(", ")}.`);
    return { errors, warnings };
  }
  const cfg = brand.platforms?.[p] ?? {};
  if (!cfg.accountId) errors.push(`Brand "${brand.slug ?? spec.brand}" has no accountId for ${p}. Run the blotato-brand skill to connect it.`);

  const text = typeof spec.text === "string" ? spec.text : "";
  if (!text.trim()) errors.push("Post text is empty.");
  const limit = cfg.maxChars ?? CHAR_LIMITS[p];
  if ([...text].length > limit) errors.push(`${p} text is ${[...text].length} characters; the limit is ${limit}.`);

  const media = spec.mediaUrls ?? [];
  if (!Array.isArray(media) || media.some((u) => typeof u !== "string" || !/^https:\/\//.test(u))) {
    errors.push("mediaUrls must be a list of https URLs.");
  } else {
    if (MEDIA_REQUIRED.includes(p) && media.length === 0) errors.push(`${p} requires at least one image or video in mediaUrls.`);
    const foreign = media.filter((u) => !/^https:\/\/([a-z0-9-]+\.)*blotato\.(com|io)\//i.test(u));
    if (foreign.length) warnings.push(`${foreign.length} media URL(s) are not hosted by Blotato. Upload them first with \`upload\` so the post does not fail.`);
  }

  const extra = spec.additionalPosts ?? [];
  if (extra.length) {
    if (!THREAD_PLATFORMS.includes(p)) errors.push(`${p} does not support threads (additionalPosts). Only ${THREAD_PLATFORMS.join(", ")} do.`);
    extra.forEach((post, i) => {
      const t = typeof post?.text === "string" ? post.text : "";
      if (!t.trim()) errors.push(`Thread post ${i + 2} is empty.`);
      if ([...t].length > limit) errors.push(`Thread post ${i + 2} is ${[...t].length} characters; the limit is ${limit}.`);
    });
  }

  if (spec.scheduledTime && spec.useNextFreeSlot) errors.push("Use either scheduledTime or useNextFreeSlot, not both.");
  if (spec.scheduledTime) {
    const t = Date.parse(spec.scheduledTime);
    if (!hasTimezone(spec.scheduledTime)) errors.push(`scheduledTime "${spec.scheduledTime}" needs a timezone offset, e.g. 2026-12-01T09:00:00-05:00.`);
    else if (Number.isNaN(t)) errors.push(`scheduledTime "${spec.scheduledTime}" is not a valid ISO 8601 time.`);
    else if (t <= now.getTime()) errors.push(`scheduledTime ${spec.scheduledTime} is in the past.`);
  }

  const target = { ...(cfg.defaults ?? {}), ...(spec.target ?? {}) };
  const allowed = TARGET_FIELDS[p];
  for (const key of Object.keys(target)) {
    if (!allowed.includes(key)) errors.push(`target.${key} is not a ${p} option. Allowed: ${allowed.join(", ") || "none"}.`);
    const values = ENUMS[`${p}.${key}`];
    if (values && !values.includes(target[key])) errors.push(`target.${key} must be one of: ${values.join(", ")}.`);
  }
  const pageId = target.pageId ?? cfg.pageId;
  if (p === "facebook" && !pageId) errors.push("Facebook needs a pageId (set platforms.facebook.pageId on the brand).");
  if (p === "pinterest" && !(target.boardId ?? cfg.boardId)) errors.push("Pinterest needs a boardId (set platforms.pinterest.boardId on the brand).");
  if (p === "youtube") {
    if (!target.title) errors.push("YouTube needs target.title.");
    else if ([...target.title].length > 100) errors.push("YouTube title is over 100 characters.");
    if (!target.privacyStatus) errors.push("YouTube needs target.privacyStatus.");
  }
  if (p === "tiktok" && !target.privacyLevel) errors.push("TikTok needs target.privacyLevel.");
  if (p === "tiktok" && target.title && [...target.title].length >= 90) errors.push("TikTok title must be under 90 characters.");
  if (p === "instagram" && target.collaborators && target.collaborators.length > 3) errors.push("Instagram allows at most 3 collaborators.");

  if (!spec.scheduledTime && !spec.useNextFreeSlot) warnings.push("No scheduledTime or useNextFreeSlot: this publishes immediately.");

  return { errors, warnings };
}

/** Build the POST /v2/posts body for a valid spec. */
export function buildPostBody(spec, brand) {
  const p = spec.platform;
  const cfg = brand.platforms[p];
  const target = { targetType: p, ...(cfg.defaults ?? {}), ...(spec.target ?? {}) };
  if ((p === "facebook" || p === "linkedin") && cfg.pageId && !target.pageId) target.pageId = cfg.pageId;
  if (p === "pinterest" && cfg.boardId && !target.boardId) target.boardId = cfg.boardId;
  if (spec.aiGenerated === true) {
    if (p === "tiktok") target.isAiGenerated = true;
    if (p === "youtube") target.containsSyntheticMedia = true;
  }
  if (p === "tiktok") {
    for (const k of ["disabledComments", "disabledDuet", "disabledStitch", "isBrandedContent", "isYourBrand", "isAiGenerated", "autoAddMusic", "isDraft"]) {
      if (target[k] === undefined) target[k] = false;
    }
  }
  if (p === "youtube") {
    if (target.shouldNotifySubscribers === undefined) target.shouldNotifySubscribers = true;
    if (target.isMadeForKids === undefined) target.isMadeForKids = false;
    if (target.containsSyntheticMedia === undefined) target.containsSyntheticMedia = false;
  }

  const content = { platform: p, text: spec.text, mediaUrls: spec.mediaUrls ?? [] };
  if (spec.additionalPosts?.length) {
    content.additionalPosts = spec.additionalPosts.map((x) => ({ text: x.text, mediaUrls: x.mediaUrls ?? [] }));
  }

  const body = { post: { accountId: cfg.accountId, content, target } };
  if (spec.scheduledTime) body.scheduledTime = spec.scheduledTime;
  if (spec.useNextFreeSlot) body.useNextFreeSlot = true;
  return body;
}

/** Infer Blotato's source type from a URL, as the official n8n node does. */
export function inferSourceType(url) {
  const u = url.toLowerCase();
  if (u.includes("youtube.com") || u.includes("youtu.be")) return "youtube";
  if (u.includes("tiktok.com")) return "tiktok";
  if (u.endsWith(".pdf") || u.includes(".pdf?")) return "pdf";
  if ([".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac"].some((e) => u.endsWith(e) || u.includes(`${e}?`))) return "audio";
  return "article";
}

/** Read KEY=value lines from a dotenv file (no expansion). */
export function parseDotenv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, "");
    out[m[1]] = v;
  }
  return out;
}
