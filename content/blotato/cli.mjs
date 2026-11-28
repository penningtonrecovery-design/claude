#!/usr/bin/env node
// Blotato command-line helper used by the blotato-* Claude Code skills.
//
//   node content/blotato/cli.mjs <command> [args]
//
// Anything that publishes or spends Blotato credits (post, visual, source)
// is a dry run unless --confirm is passed. The skills only pass --confirm
// after the owner has approved the exact content.
//
// The API key comes from BLOTATO_API_KEY, or from .env.local at the repo root.

import fs from "node:fs";
import path from "node:path";
import {
  API_BASE,
  PLATFORMS,
  buildPostBody,
  enabledPlatforms,
  inferSourceType,
  listBrands,
  loadBrand,
  parseDotenv,
  repoRoot,
  validatePost,
} from "./lib.mjs";

const HELP = `Blotato helper. Commands:

  brands                              List brand folders and their connected platforms
  me                                  Check the API key (GET /v2/users/me)
  accounts [--platform P]             List connected social accounts and their IDs
  subaccounts <accountId> [--platform P]
                                      List Facebook/LinkedIn pages under an account
  upload <https-url | local-file>     Upload media to Blotato; prints the Blotato URL
  validate <spec.json>                Check post spec(s) without sending anything
  post <spec.json> [--confirm]        Publish/schedule post spec(s). Dry run without --confirm
  post-status <postSubmissionId>      Check a submitted post
  templates [--search S] [--id ID]    List visual templates (with --id: full input schema)
  visual <visual.json> [--confirm]    Create a visual from a template. Dry run without --confirm
  visual-status <id>                  Check a visual; prints its media URLs when done
  source <url | --text T | --research Q> [--instructions I] [--confirm]
                                      Extract content from a URL/text/research query
  source-status <id>                  Check a source extraction

Platforms: ${PLATFORMS.join(", ")}`;

function parseArgs(argv) {
  const pos = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) flags[key] = true;
      else {
        flags[key] = next;
        i++;
      }
    } else pos.push(a);
  }
  return { pos, flags };
}

function apiKey() {
  if (process.env.BLOTATO_API_KEY) return process.env.BLOTATO_API_KEY;
  const envFile = path.join(repoRoot(), ".env.local");
  if (fs.existsSync(envFile)) {
    const v = parseDotenv(fs.readFileSync(envFile, "utf8")).BLOTATO_API_KEY;
    if (v) return v;
  }
  return null;
}

async function api(method, pathname, { body, query } = {}) {
  const key = apiKey();
  if (!key) {
    throw new Error("BLOTATO_API_KEY is not set. Add it to .env.local (Blotato → Settings → API) or export it in your shell.");
  }
  const url = new URL(pathname, API_BASE);
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined && v !== true) url.searchParams.set(k, String(v));
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { "blotato-api-key": key, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error(`Could not reach ${API_BASE} (${e.cause?.code ?? e.message}). If this is a cloud session, backend.blotato.com must be allowed in the environment's network settings.`);
  }
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const msg = data?.message ?? data?.error ?? text.slice(0, 500);
    const hint = res.status === 401 || res.status === 403 ? " Check BLOTATO_API_KEY." : res.status === 429 ? " Rate limited; wait a minute and retry." : "";
    throw new Error(`Blotato ${method} ${url.pathname} failed: HTTP ${res.status} ${typeof msg === "string" ? msg : JSON.stringify(msg)}.${hint}`);
  }
  return data;
}

function out(x) {
  console.log(typeof x === "string" ? x : JSON.stringify(x, null, 2));
}

function readJson(file) {
  if (!file) throw new Error("Pass a JSON file path.");
  return JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
}

/** Specs file may hold one spec, a list, or { posts: [...] } (a calendar). */
function readSpecs(file) {
  const data = readJson(file);
  const list = Array.isArray(data) ? data : Array.isArray(data.posts) ? data.posts : [data];
  const defaults = Array.isArray(data) || !Array.isArray(data.posts) ? {} : { brand: data.brand };
  return { data, list: list.map((s) => ({ ...defaults, ...s })) };
}

function checkAll(list) {
  const brands = {};
  let ok = true;
  const results = list.map((spec, i) => {
    const label = `#${i + 1} ${spec.brand ?? "?"}/${spec.platform ?? "?"}${spec.scheduledTime ? ` @ ${spec.scheduledTime}` : ""}`;
    if (spec.status === "posted") return { label, spec, skipped: "already posted" };
    if (spec.status === "hold") return { label, spec, skipped: "on hold" };
    try {
      brands[spec.brand] ??= loadBrand(spec.brand);
    } catch (e) {
      ok = false;
      return { label, spec, errors: [e.message], warnings: [] };
    }
    const brand = { slug: spec.brand, ...brands[spec.brand] };
    const { errors, warnings } = validatePost(spec, brand);
    if (errors.length) ok = false;
    return { label, spec, brand, errors, warnings };
  });
  return { ok, results };
}

function report(results) {
  for (const r of results) {
    if (r.skipped) {
      console.error(`- ${r.label}: skipped (${r.skipped})`);
      continue;
    }
    console.error(`${r.errors.length ? "✗" : "✓"} ${r.label}`);
    for (const e of r.errors) console.error(`    error: ${e}`);
    for (const w of r.warnings) console.error(`    warning: ${w}`);
  }
}

const commands = {
  async brands() {
    const slugs = listBrands();
    if (!slugs.length) return out("No brands yet. Copy content/brands/_template to content/brands/<slug> (the blotato-brand skill does this).");
    out(slugs.map((s) => ({ brand: s, name: loadBrand(s).name, platforms: enabledPlatforms(loadBrand(s)) })));
  },

  async me() {
    out(await api("GET", "/v2/users/me"));
  },

  async accounts({ flags }) {
    const data = await api("GET", "/v2/users/me/accounts", { query: { platform: flags.platform } });
    out((data.items ?? data).map((a) => ({ id: a.id, platform: a.platform, name: a.fullname ?? a.username, username: a.username })));
  },

  async subaccounts({ pos, flags }) {
    if (!pos[0]) throw new Error("Usage: subaccounts <accountId> [--platform facebook|linkedin]");
    const data = await api("GET", `/v2/users/me/accounts/${encodeURIComponent(pos[0])}/subaccounts`, { query: { platform: flags.platform } });
    out((data.items ?? data).map((s) => ({ pageId: s.id, name: s.name })));
  },

  async upload({ pos }) {
    const src = pos[0];
    if (!src) throw new Error("Usage: upload <https-url | local-file>");
    let url = src;
    if (!/^https?:\/\//.test(src)) {
      const file = path.resolve(src);
      const buf = fs.readFileSync(file);
      if (buf.length > 15 * 1024 * 1024) throw new Error("Local files over 15 MB must be uploaded from a public URL instead (limit for URLs is 200 MB).");
      const ext = path.extname(file).slice(1).toLowerCase();
      const mime = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime" }[ext] ?? "application/octet-stream";
      url = `data:${mime};base64,${buf.toString("base64")}`;
    }
    const data = await api("POST", "/v2/media", { body: { url } });
    out({ url: data.url, ...data });
  },

  async validate({ pos }) {
    const { list } = readSpecs(pos[0]);
    const { ok, results } = checkAll(list);
    report(results);
    for (const r of results) if (!r.skipped && !r.errors.length) out(buildPostBody(r.spec, r.brand));
    if (!ok) process.exitCode = 1;
  },

  async post({ pos, flags }) {
    const file = pos[0];
    const { data, list } = readSpecs(file);
    const { ok, results } = checkAll(list);
    report(results);
    if (!ok) {
      process.exitCode = 1;
      return console.error("\nNothing sent: fix the errors above first.");
    }
    if (!flags.confirm) {
      for (const r of results) if (!r.skipped) out(buildPostBody(r.spec, r.brand));
      return console.error(`\nDRY RUN: nothing sent. Re-run with --confirm after the owner approves these ${results.filter((r) => !r.skipped).length} post(s).`);
    }
    let failed = 0;
    for (const r of results) {
      if (r.skipped) continue;
      try {
        const res = await api("POST", "/v2/posts", { body: buildPostBody(r.spec, r.brand) });
        r.spec.status = "posted";
        r.spec.postSubmissionId = res.postSubmissionId;
        delete r.spec.error;
        console.error(`✓ sent ${r.label} → postSubmissionId ${res.postSubmissionId}`);
      } catch (e) {
        failed++;
        r.spec.status = "failed";
        r.spec.error = e.message;
        console.error(`✗ ${r.label}: ${e.message}`);
      }
    }
    // Write submission IDs back so a re-run skips posts already sent.
    const updated = Array.isArray(data) ? list : Array.isArray(data.posts) ? { ...data, posts: list } : list[0];
    fs.writeFileSync(path.resolve(file), JSON.stringify(updated, null, 2) + "\n");
    console.error(`\nUpdated ${file} with results. ${failed ? `${failed} failed.` : "All sent."}`);
    if (failed) process.exitCode = 1;
  },

  async "post-status"({ pos }) {
    if (!pos[0]) throw new Error("Usage: post-status <postSubmissionId>");
    out(await api("GET", `/v2/posts/${encodeURIComponent(pos[0])}`));
  },

  async templates({ flags }) {
    const fields = flags.id ? "id,name,description,inputs" : (flags.fields ?? "id,name,description");
    out(await api("GET", "/v2/videos/templates", { query: { search: flags.search, id: flags.id, fields } }));
  },

  async visual({ pos, flags }) {
    const spec = readJson(pos[0]);
    if (!spec.templateId) throw new Error("visual.json needs templateId (see `templates`).");
    const body = { templateId: spec.templateId, inputs: spec.inputs ?? {}, prompt: spec.prompt ?? "", render: spec.render ?? true };
    if (!flags.confirm) {
      out(body);
      return console.error("\nDRY RUN: nothing sent. Creating a visual can spend Blotato credits; re-run with --confirm after approval.");
    }
    const res = await api("POST", "/v2/videos/from-templates", { body });
    out(res);
    if (res.item?.id) console.error(`\nStarted visual ${res.item.id}. Check with: visual-status ${res.item.id}  (or https://my.blotato.com/videos/${res.item.id})`);
  },

  async "visual-status"({ pos }) {
    if (!pos[0]) throw new Error("Usage: visual-status <id>");
    const res = await api("GET", `/v2/videos/creations/${encodeURIComponent(pos[0])}`);
    out(res);
    const status = res.item?.status;
    if (["generating-script", "script-ready", "queueing", "generating-media", "rendering"].includes(status)) {
      console.error(`\nStill working (${status}). Wait 30–60 seconds and check again. If it stalls, check Blotato credits.`);
    }
  },

  async source({ pos, flags }) {
    let source;
    if (flags.text) source = { sourceType: "text", text: flags.text };
    else if (flags.research) source = { sourceType: "perplexity-query", text: flags.research };
    else if (pos[0]) source = { sourceType: inferSourceType(pos[0]), url: pos[0] };
    else throw new Error("Usage: source <url> | --text T | --research Q [--instructions I] [--confirm]");
    const body = { source, ...(typeof flags.instructions === "string" ? { customInstructions: flags.instructions } : {}) };
    if (!flags.confirm) {
      out(body);
      return console.error("\nDRY RUN: nothing sent. Source extraction can spend Blotato credits; re-run with --confirm.");
    }
    out(await api("POST", "/v2/source-resolutions-v3", { body }));
  },

  async "source-status"({ pos }) {
    if (!pos[0]) throw new Error("Usage: source-status <id>");
    out(await api("GET", `/v2/source-resolutions-v3/${encodeURIComponent(pos[0])}`));
  },
};

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "help" || cmd === "--help") return out(HELP);
  const fn = commands[cmd];
  if (!fn) {
    console.error(`Unknown command "${cmd}".\n`);
    out(HELP);
    process.exitCode = 2;
    return;
  }
  await fn(parseArgs(rest));
}

main().catch((e) => {
  console.error(`Error: ${e.message}`);
  process.exitCode = 1;
});
