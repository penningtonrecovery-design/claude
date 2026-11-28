import { describe, expect, it } from "vitest";
import { buildPostBody, inferSourceType, parseDotenv, validatePost } from "./lib.mjs";

const NOW = new Date("2026-11-28T12:00:00Z");
const brand = {
  slug: "acme",
  platforms: {
    twitter: { accountId: "tw1" },
    linkedin: { accountId: "li1", pageId: "page9" },
    facebook: { accountId: "fb1", pageId: "fbpage" },
    instagram: { accountId: "ig1" },
    tiktok: { accountId: "tt1", defaults: { privacyLevel: "PUBLIC_TO_EVERYONE" } },
    pinterest: { accountId: "pin1", boardId: "board1" },
    youtube: { accountId: "yt1", defaults: { privacyStatus: "public" } },
    threads: { accountId: "" },
  },
};
const media = ["https://database.blotato.io/a.jpg"];
const future = "2026-12-01T09:00:00-05:00";

describe("validatePost", () => {
  it("accepts a valid scheduled LinkedIn post", () => {
    const r = validatePost({ platform: "linkedin", text: "Hello", scheduledTime: future }, brand, NOW);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it("warns that a post without a time publishes immediately", () => {
    const r = validatePost({ platform: "linkedin", text: "Hello" }, brand, NOW);
    expect(r.warnings.join(" ")).toMatch(/immediately/);
  });

  it("rejects platforms without an account, unknown platforms and empty text", () => {
    expect(validatePost({ platform: "threads", text: "x" }, brand, NOW).errors.join(" ")).toMatch(/no accountId/);
    expect(validatePost({ platform: "myspace", text: "x" }, brand, NOW).errors.join(" ")).toMatch(/Unknown platform/);
    expect(validatePost({ platform: "twitter", text: "  " }, brand, NOW).errors.join(" ")).toMatch(/empty/);
  });

  it("enforces character limits, with a brand override", () => {
    const long = "a".repeat(281);
    expect(validatePost({ platform: "twitter", text: long }, brand, NOW).errors.join(" ")).toMatch(/limit is 280/);
    const premium = { ...brand, platforms: { ...brand.platforms, twitter: { accountId: "tw1", maxChars: 25000 } } };
    expect(validatePost({ platform: "twitter", text: long }, premium, NOW).errors).toEqual([]);
  });

  it("requires media where the platform does", () => {
    expect(validatePost({ platform: "instagram", text: "x" }, brand, NOW).errors.join(" ")).toMatch(/requires at least one/);
    expect(validatePost({ platform: "instagram", text: "x", mediaUrls: media }, brand, NOW).errors).toEqual([]);
  });

  it("warns about media not hosted by Blotato and rejects non-https URLs", () => {
    expect(validatePost({ platform: "instagram", text: "x", mediaUrls: ["https://example.com/a.jpg"] }, brand, NOW).warnings.join(" ")).toMatch(/not hosted/);
    expect(validatePost({ platform: "twitter", text: "x", mediaUrls: ["http://x/a.jpg"] }, brand, NOW).errors.join(" ")).toMatch(/https/);
  });

  it("checks threads", () => {
    expect(validatePost({ platform: "linkedin", text: "x", additionalPosts: [{ text: "y" }] }, brand, NOW).errors.join(" ")).toMatch(/does not support threads/);
    expect(validatePost({ platform: "twitter", text: "x", additionalPosts: [{ text: "" }] }, brand, NOW).errors.join(" ")).toMatch(/Thread post 2 is empty/);
  });

  it("checks scheduled times", () => {
    const err = (t, extra = {}) => validatePost({ platform: "twitter", text: "x", scheduledTime: t, ...extra }, brand, NOW).errors.join(" ");
    expect(err("2026-12-01T09:00:00")).toMatch(/timezone offset/);
    expect(err("2026-11-01T09:00:00Z")).toMatch(/in the past/);
    expect(err("not-a-dateZ")).toMatch(/not a valid/);
    expect(err(future, { useNextFreeSlot: true })).toMatch(/not both/);
  });

  it("checks platform target options", () => {
    expect(validatePost({ platform: "twitter", text: "x", target: { pageId: "1" } }, brand, NOW).errors.join(" ")).toMatch(/not a twitter option/);
    expect(validatePost({ platform: "instagram", text: "x", mediaUrls: media, target: { mediaType: "post" } }, brand, NOW).errors.join(" ")).toMatch(/reel, story/);
    expect(validatePost({ platform: "youtube", text: "x", mediaUrls: media }, brand, NOW).errors.join(" ")).toMatch(/title/);
    const noTt = { ...brand, platforms: { ...brand.platforms, tiktok: { accountId: "tt1" } } };
    expect(validatePost({ platform: "tiktok", text: "x", mediaUrls: media }, noTt, NOW).errors.join(" ")).toMatch(/privacyLevel/);
    const noBoard = { ...brand, platforms: { ...brand.platforms, pinterest: { accountId: "p" } } };
    expect(validatePost({ platform: "pinterest", text: "x", mediaUrls: media }, noBoard, NOW).errors.join(" ")).toMatch(/boardId/);
  });
});

describe("buildPostBody", () => {
  it("builds Blotato's request shape with page IDs from the brand", () => {
    const body = buildPostBody({ platform: "linkedin", text: "Hi", scheduledTime: future }, brand);
    expect(body).toEqual({
      post: { accountId: "li1", content: { platform: "linkedin", text: "Hi", mediaUrls: [] }, target: { targetType: "linkedin", pageId: "page9" } },
      scheduledTime: future,
    });
  });

  it("includes threads and the next-free-slot flag", () => {
    const body = buildPostBody({ platform: "twitter", text: "1/", additionalPosts: [{ text: "2/" }], useNextFreeSlot: true }, brand);
    expect(body.post.content.additionalPosts).toEqual([{ text: "2/", mediaUrls: [] }]);
    expect(body.useNextFreeSlot).toBe(true);
    expect(body.scheduledTime).toBeUndefined();
  });

  it("fills TikTok and YouTube defaults and AI disclosure", () => {
    const tt = buildPostBody({ platform: "tiktok", text: "x", mediaUrls: media, aiGenerated: true }, brand).post.target;
    expect(tt).toMatchObject({ targetType: "tiktok", privacyLevel: "PUBLIC_TO_EVERYONE", isAiGenerated: true, disabledComments: false, isDraft: false });
    const yt = buildPostBody({ platform: "youtube", text: "x", mediaUrls: media, target: { title: "T" }, aiGenerated: true }, brand).post.target;
    expect(yt).toMatchObject({ title: "T", privacyStatus: "public", containsSyntheticMedia: true, isMadeForKids: false, shouldNotifySubscribers: true });
  });

  it("lets the spec override brand defaults", () => {
    const yt = buildPostBody({ platform: "youtube", text: "x", mediaUrls: media, target: { title: "T", privacyStatus: "unlisted" } }, brand).post.target;
    expect(yt.privacyStatus).toBe("unlisted");
  });
});

describe("helpers", () => {
  it("infers source types", () => {
    expect(inferSourceType("https://youtu.be/abc")).toBe("youtube");
    expect(inferSourceType("https://www.tiktok.com/@a/video/1")).toBe("tiktok");
    expect(inferSourceType("https://x.com/report.pdf?dl=1")).toBe("pdf");
    expect(inferSourceType("https://x.com/ep.mp3")).toBe("audio");
    expect(inferSourceType("https://blog.example.com/post")).toBe("article");
  });

  it("parses dotenv files", () => {
    expect(parseDotenv('A=1\n# c\nexport B="two words"\nC=x # note\n')).toEqual({ A: "1", B: "two words", C: "x" });
  });
});
