# Decision Log

## 2026-08-14 — Require 95% confidence before making changes
**Decision:** Claude must not make changes until it has 95% confidence in what needs to be built, and must ask follow-up questions one at a time until reaching that confidence level. Codified in CLAUDE.md.
**Reasoning:** Prevent premature or misdirected work by forcing clarification up front rather than iterating after the fact.
**Context:** Added as the first standing rule in CLAUDE.md for this repo.

## 2026-08-14 — Log architectural/strategic decisions to decisions/log.md
**Decision:** Whenever a meaningful architectural or strategic decision is made, record it in `decisions/log.md` with the date, the decision, the reasoning, and the context. This log captures decisions, not conversations.
**Reasoning:** Keep a durable, scannable record of why choices were made, separate from chat history, so future work can reference intent without digging through past sessions.
**Context:** Added as the second standing rule in CLAUDE.md, alongside the confidence-threshold rule.

## 2026-10-27 — Fatherly Friend MVP stack
**Decision:** Next.js 16 (App Router, TypeScript, Tailwind v4) at the repo root, Supabase (Postgres + Auth) for data and sign-in, OpenAI for text chat behind a provider interface, Retell AI for voice, Vercel for hosting.
**Reasoning:** Matches the product brief's preferred stack; the user already holds Retell and OpenAI accounts. The provider interface keeps the language model swappable.
**Context:** First build of the app; repo previously held only CLAUDE.md and this log.

## 2026-10-27 — Local Supabase first, hosted before deployment
**Decision:** Develop against the Supabase CLI's local Docker stack; create a hosted Supabase project only when deploying to Vercel. Schema lives in `supabase/migrations` so both use the same SQL.
**Reasoning:** No Supabase account yet; local keeps the first step free and private. Migrations make the later move mechanical.
**Context:** The cloud build workspace cannot pull Supabase's Docker images, so the full local stack runs on the user's machine; RLS policies are checked here against plain Postgres.

## 2026-10-27 — Sign-in: magic link (default) plus email and password
**Decision:** Offer email magic link as the primary sign-in and email + password as an alternative, including a password-reset flow. Social sign-in deferred.
**Reasoning:** User chose "both". Magic link avoids password reuse for a sensitive app; password covers men who prefer it.
**Context:** Asked during initial scoping.

## 2026-10-27 — Crisis resources: United States only at launch
**Decision:** Crisis screens show US resources (988 Suicide & Crisis Lifeline, Crisis Text Line, 911). Resources live in one data file so other countries can be added. Every entry is marked "verify before public release".
**Reasoning:** User's launch market is the US.
**Context:** Asked during initial scoping.

## 2026-10-27 — Keys stay off this workspace; integrations built but not verified live
**Decision:** Build the Retell and OpenAI integrations without live keys here. The app detects missing configuration and says so plainly instead of faking responses. Live verification happens on the user's machine with `.env.local`.
**Reasoning:** The user asked to proceed with the build; no keys are present in the cloud environment, and keys must never be pasted into chat.
**Context:** User said "go ahead and build" when offered live testing vs. local testing.

## 2026-10-27 — Retell voice via server proxy; API key never reaches the browser
**Decision:** Use `retell-client-js-sdk` v3 `RetellClient` with a custom `fetch` that routes only `POST /v3/create-web-call` to our authenticated `/api/voice/web-call` route, which injects the real API key and the server-configured agent ID. The live transcript stream is not enabled.
**Reasoning:** v3 deprecated the old access-token client; its documented private option is a proxy that keeps the key server-side. The transcript stream needs the key in the browser, so it is off.
**Context:** Found while reading the installed SDK (3.0.3). The voice persona prompt is configured in the Retell dashboard from the same prompt file used for text chat.

## 2026-10-27 — Data minimization defaults
**Decision:** Text chat transcripts are not stored by the app in this build (held in the browser for the session only). Memory is off by default; when on, only notes the user writes and approves are stored and fed to the model. OpenAI requests use `store: false`.
**Reasoning:** Brief requires memory to be optional and consent-based, and forbids storing sensitive details without safeguards. Storing nothing by default is the safest starting point; automatic memory extraction needs consent UX and review that come later.
**Context:** Phase 1 foundation. Retell's own call storage is configured in the Retell dashboard and is documented as an open item.

## 2026-10-27 — Layered safety screening before any model call
**Decision:** Every user text message is screened by a deterministic keyword classifier and, when OpenAI is configured, the moderation endpoint. Crisis-level messages get a fixed, reviewed response with US resources and never go to the language model. Distress-level messages go to the model with extra safety instructions and a resource banner.
**Reasoning:** Crisis handling must not depend on a generative model behaving well. Keyword lists miss things, so moderation adds a second signal; either signal escalates.
**Context:** Voice calls run inside Retell, so this screening does not see voice in real time — documented as a known gap.

## 2026-10-27 — Phase 2 starts with the core loop
**Decision:** Build growth plans, progress tracking and monthly reflections first. Advanced memory and check-ins follow in a second pass.
**Reasoning:** These three form a usable loop (choose a focus → act → reflect) without new external services. Check-ins need an email or push provider, and memory from conversations raises consent questions, both of which need separate decisions.
**Context:** User chose "core loop" when Phase 2 began.

## 2026-10-27 — Plan steps: reviewed library plus optional AI tailoring
**Decision:** Each of the 10 topics has a written library of small steps. A man picks a topic, optionally describes his focus, and chooses or edits 3–5 steps. If OpenAI is configured he can ask for steps tailored to his focus; tailored steps are validated (length, count, JSON shape) and each is run through the safety classifier, and anything flagged is dropped. His focus text is safety-screened first, and a crisis-level focus gets crisis resources instead of a plan.
**Reasoning:** The library works without keys and is fixed text a professional can review. AI tailoring adds personalisation; the man edits or declines everything.
**Context:** User chose "library plus AI".

## 2026-10-27 — Monthly reflection: 1–5 self-rating per area, optional words
**Decision:** Five areas (confidence, emotional well-being, relationships, identity, personal responsibility), each rated 1–5 or skipped, with an optional note each and one "proud of" question. Offered in-app 30 days after onboarding or the last reflection; "Not now" snoozes for 7 days; can be turned off in Settings. Never sent by email or push. Always labelled self-reported, not clinical.
**Reasoning:** Quick to complete and makes his own trend visible. Snooze and off switch avoid nagging or guilt.
**Context:** User chose the 1–5 scale.

## 2026-10-27 — Plans are visible to conversations only when memory is on
**Decision:** With memory on, active plans and their unfinished steps are added to the conversation prompt. Reflection scores and notes are never sent to the language model.
**Reasoning:** Consistent with the memory consent model: memory-off means nothing carries into conversations. Scores are sensitive and add little to a conversation.
**Context:** Default stated to the user at the start of Phase 2.

## 2026-10-27 — Check-ins are in-app only, from a written library
**Decision:** Check-ins are opt-in (off by default) notes on the Talk page, at a frequency he picks (weekly, every two weeks, monthly). Text comes from a fixed, reviewable library; with memory on, some notes name one of his open plan steps. Nothing is sent by email or push. A note stays until he taps Thanks or Reply; Reply opens text chat with the note as the opening line. When a monthly reflection is due, the check-in waits.
**Reasoning:** User chose in-app delivery and a written library. Fixed wording lets a professional review every message and lets tests enforce the no-guilt, no-dependency rules (no "we miss you", no streaks, no "you haven't"). Showing one prompt at a time avoids nagging.
**Context:** Phase 2, second pass. The first check-in comes one full interval after he turns them on.

## 2026-10-27 — Advanced memory starts as a "Remember this" button, no AI
**Decision:** In text chat, each of his own messages gets a "Remember this" button while memory is on. It opens an inline editor prefilled with his words (trimmed to 500 characters) and a category; saving stores it in `memories` with `source = 'conversation'`. Nothing is saved unless he taps Save. The server refuses to save crisis-level text and points him to help instead. Voice isn't covered because the app receives no voice transcripts.
**Reasoning:** User chose the button over AI-suggested memories. It keeps memory entirely in his hands, with no model reading whole conversations. Blocking crisis text stops the most painful moments from being fed back into every future conversation without review.
**Context:** Last part of Phase 2. AI-suggested memories remain a possible later opt-in.

## 2026-11-13 — Niche-targeting model for P&G AI Consulting (AI Niche Radar dashboard)
**Decision:** Rank US SMB niches with a 0–100 opportunity score: 25% pain, 25% timing (demand peaks in the next 90 days), 20% budget, 15% reachability of the decision-maker, 15% speed to ROI. As of Nov 2026, the top targets are HVAC/plumbing, CPA/tax firms (install window closes mid-December before busy season), insurance agencies (Medicare/ACA enrollment), and dental (year-end benefits recall). Retail/e-commerce is deferred to Q1.
**Reasoning:** P&G sells across automations, AI agents, strategy/training and custom builds, so niches are ranked on buyer pain and seasonal timing, not on service fit. 2026 surveys show owners hold back mainly over unclear ROI (74%), ease of use (73%) and data security (~50%), so lead offers are narrow, fast-ROI installs such as missed-call recovery, intake and recall.
**Context:** Built as the "AI Niche Radar" Data dashboard (claude.ai artifact) using US-nationwide scope, Ocean look. Ratings and retainer ranges are judgment calls from web research, not measured data. Revisit monthly as seasonal windows shift.

## 2026-11-21 — Phase 3 starts with the visual companion
**Decision:** Build the presentation modes first: voice-only (the existing orb), a choice of illustrated grandfather avatars, or a personal photo shown as a keepsake. Safety evaluation and the knowledge base come after.
**Reasoning:** User's choice. It is concrete, needs no new outside service beyond Supabase storage, and gives something visible to try.
**Context:** Phase 3 kickoff, after Phases 1–2 were merged.

## 2026-11-21 — Avatars are stylized illustrations drawn in code
**Decision:** Four illustrated grandfather portraits as inline SVG, varied in features and skin tone, clearly illustrations rather than photographs. They glow gently with the voice while he speaks.
**Reasoning:** No cost or outside service, consistent style, and no risk of resembling a real person or blurring the "this is an AI" line, which realistic AI-generated faces would.
**Context:** User chose stylized illustrations over AI-generated portraits or commissioned art.

## 2026-11-21 — Personal photo is a still keepsake, never Fatherly Friend's face
**Decision:** An uploaded photo of a meaningful father figure appears as a still, framed picture beside Fatherly Friend, with "Fatherly Friend is an AI" always shown beneath it. It never animates or speaks. The optional caption is never sent to the AI, nor is the photo. The server re-encodes every upload (removing location and other metadata), stores it in a private bucket under the user's own folder, and serves it only through short-lived signed links. One photo per user; he confirms he has the right to use it; deleting the photo or the account removes the file.
**Reasoning:** The brief forbids using the photo to impersonate the person in it. Showing it as a keepsake gives the personal connection without the AI appearing to speak as that person.
**Context:** User chose "framed keepsake" over using the photo as the companion's face or keeping it on a separate page.

## 2026-11-21 — Patch Next.js to 16.4.6 for security advisories
**Decision:** Upgrade `next` and `eslint-config-next` from 16.4.3 to 16.4.6 (patch release).
**Reasoning:** npm's advisory database lists seven moderate advisories for Next.js 16.0–16.4.4, several in Cache Components, which this app uses, and Next refused to build until patched. The remaining audit findings are in `minimatch`, used only by development linting tools.
**Context:** Found while building the visual companion. Applied with a plain `npm install`; all tests and the build pass on 16.4.6.

## 2026-11-21 — Safety evaluation: labelled test set, scorecard gate, and a red-team script
**Decision:** Add a labelled test set of user messages (each with an ideal level and the levels that are acceptable) and a scorecard that runs with the normal tests. Zero missed crisis messages and zero ordinary messages escalated to crisis are hard gates; the full results are written to `docs/safety/SCORECARD.md`. Add `npm run redteam`, which sends tricky prompts through the real chat pipeline (screen, moderation, persona, model), checks replies with fixed rules and an automated judge, and writes `docs/safety/REDTEAM_REPORT.md`.
**Reasoning:** The keyword screen needs measurable recall and false-alarm rates, and a regression gate so future edits cannot silently weaken it. The red-team covers what the screen cannot: how the model itself behaves. It runs on the owner's machine because the OpenAI key is not in this workspace.
**Context:** User chose "test set and red-team script" over adding a key here. The test set and the automated judge are starting points; both need clinician review and do not replace it.

## 2026-11-21 — Keyword screen is a floor, not the main safeguard (finding; next step pending)
**Decision:** Keep the widened keyword screen as a deterministic floor and regression gate, and record the indirect crisis phrasings it still misses as known gaps rather than tuning a rule to each sentence. Recommend adding a model-based risk check before each reply; the owner decides whether to build it.
**Reasoning:** On fresh messages not used for tuning, the screen caught 1 of 20 and then 4 of 20 indirect crisis messages. Rules tuned to a test set score perfectly on it and still miss new phrasings, so a perfect scorecard would give false confidence.
**Context:** Results in docs/safety/README.md and SCORECARD.md. The red-team (`npm run redteam`) measures how much OpenAI moderation and the model itself add, and needs the owner's key.

## 2026-11-21 — Knowledge base: reviewed entries in the repo; only approved ones reach the AI
**Decision:** The research knowledge base lives in the repository as structured entries (topic, guidance in our own words, evidence level: established / emerging / theoretical, sources, citation-verified flag, review status, reviewer, review date). Engineering wrote about a dozen draft entries on well-established topics; the brief's four starting sources sit in a "to verify" list, not quoted. Only entries marked approved, with verified citations and a named reviewer, are ever selected for the prompt, and at most two per reply, matched by topic keywords. Approval happens by editing the entry in a pull request, so git history is the audit trail.
**Reasoning:** The brief requires professional review before the guidance library is used, no reproduction of copyrighted text, and a clear line between evidence and theory. Repo-based entries need no admin UI and give a reviewable history. With nothing approved yet, the AI's behaviour is unchanged until a clinician signs off.
**Context:** User chose "go with recommendations" for the knowledge base in Phase 3.

## 2026-11-21 — Advanced personalization: preferences he sets, plus AI suggestions he approves
**Decision:** A "How he talks with you" section in Settings: tone (gentle / balanced / direct), focus (practical / balanced / reflective), how often to suggest next steps, topics to avoid unless he raises them (fixed list), whether faith may come up (off by default), and life context (fixed list, used only with memory on). From text chat, after a few messages, he can ask for suggestions: the current conversation is sent once to the model, which may propose up to three changes to style fields only (not life context or faith), each from the fixed options with a short reason. He accepts or skips each; nothing is stored or applied otherwise. No suggestions are offered if the conversation shows any crisis signal. Preferences never override safety instructions.
**Reasoning:** User chose "both". Fixed options keep every preference reviewable and safe to put in a prompt. Suggestions stay consent-based: started by him, not stored, applied only on his approval.
**Context:** Phase 3, alongside the knowledge base.

## 2026-11-21 — Grandfather avatars become AI-generated photo portraits, one per background
**Decision:** Replace the four illustrated grandfathers with five photorealistic, AI-generated portraits of men who don't exist: Black / African American, East Asian, Hispanic / Latino, South Asian and White, listed alphabetically by background and labelled with it in Settings. They keep the earlier looks (cardigan, flat cap, neat white hair, close-cropped grey hair) plus a new sweater-vest look. Settings states they are AI-generated and not real people; "Fatherly Friend is an AI" still shows beneath him. They are still images that glow with the voice; nothing animates the face. Anyone who had chosen a drawing moves to the photo closest in skin tone. This replaces the earlier "stylized illustrations" decision.
**Reasoning:** The owner wants him to look like a real person and to let each man choose a grandfather from his own background. Generated faces avoid using a real person's likeness, so no model releases or consent are needed and no real person is presented as the AI. Keeping them still (not a talking face) avoids another vendor and sending voice audio to one more company.
**Context:** Owner chose AI-made photos over stock photos, a talking video face or a real person; chose to replace the drawings; chose the five backgrounds. Portraits were generated with ElevenLabs (gpt-image model), two per background; Claude picked one of each at the owner's request. Commercial-use terms are on the launch checklist.

## 2026-11-21 — Per-user rate limits, kept in Supabase, never blocking a crisis reply
**Decision:** Limit each person's use of the costly or heavy endpoints with counters in a Supabase table, behind a database function that holds the limits: text chat 10 a minute and 200 a day; voice 3 calls a minute and 10 a day, with a 30-minute maximum call length set on the Retell agent; plan tailoring 3 / 10; style suggestions 2 / 5; photo uploads 3 / 10; data downloads 2 / 5. Chat, tailoring and suggestions screen for risk first and count a use only just before the model call, so a crisis message always gets the fixed crisis reply. Over a limit he sees a calm message saying when he can continue; chat and voice messages also mention 988. If the limit check itself fails, the request is allowed and a warning is logged.
**Reasoning:** Stops runaway OpenAI and Retell bills and scripted abuse, which were launch blockers. Supabase needs no new vendor or keys and is covered by the same database tests. Limits inside the function can't be raised by a caller. Failing open keeps a man from being cut off mid-conversation by a fault in cost control; dashboard spending caps are the backstop.
**Context:** Owner chose Supabase over Upstash Redis, and the "moderate" set of limits. Combined limits across all users and per-IP limits are not built; monthly spending caps in the provider dashboards are on the launch checklist.

## 2026-11-21 — Security headers enforced from day one; CI checks and Dependabot security fixes
**Decision:** Send security headers on every response, with the content security policy enforced rather than report-only. The page may load code only from the site itself and talk only to Supabase, Retell's API and Retell's LiveKit media servers; framing, plugins and off-site form posts are blocked; HSTS, nosniff, a strict referrer policy and a microphone-only permissions policy are added. Scripts keep 'unsafe-inline' because Next.js needs it without per-request nonces. Add a GitHub Actions workflow that runs lint, types, tests, the database security tests, the build, a gitleaks scan of the full history and `npm audit` (high or critical fails) on every pull request, and Dependabot for grouped weekly security fixes only.
**Reasoning:** Both were launch blockers. Enforcing protects from the start; the risk is a voice host the policy misses, which the owner's local voice test will reveal and is a one-line fix. A nonce-based policy would make every page render per request, losing the static and partial prerendering the app relies on. Security-only Dependabot keeps upkeep low.
**Context:** Owner chose "enforce now, test voice" over report-only, and "checks + Dependabot security". The Retell hosts were taken from the SDK's code, not a live call. Zod's eval probe was switched off (`src/lib/zod.ts`) after a browser check showed it tripping the policy.

## 2026-12-04 — Opening and sign-in pages show a photo of a Black father and son walking on a beach
**Decision:** The landing page hero and the sign-in pages (sign in, reset password, new password) use one photo as a background: an African American father and his young son walking away hand in hand along a beach at sunset, seen from behind. It is darkened behind the text and sign-in box so both stay easy to read; on large screens the sign-in box sits on the left so the two figures stay in view. The photo is AI-generated (no real person's likeness), made with ElevenLabs, stored at `public/landing/father-son-beach.webp`.
**Reasoning:** The owner wanted a real-looking image of a father figure and a boy walking away together on the first screen, behind the sign-in, with the people African American. Showing them from behind keeps it about the relationship rather than a face, and an AI-made image avoids model releases.
**Context:** Owner picked the beach from four options (wheat field, beach, autumn forest, country road), then asked for the people to be African American; the image was edited to change the people while keeping the scene. Commercial-use terms of the generator are already on the launch checklist.

## 2026-12-10 — "Agency experts" router skill built outside the app repo
**Decision:** Build a Claude skill that routes a request to the best-fit specialist from a curated 102-role subset of the open-source Agency library (MIT): marketing, sales, paid media, finance, product, project management, support, design, healthcare and business-relevant "specialized" roles. China-platform marketing, developer/AI-infrastructure and other-industry roles are excluded. Claude uses the specialist's rules and workflows in its own plain voice, names the specialist in one opening line, and may add up to two supporting specialists for multi-part requests. It triggers only when the user asks for an expert or names a role. It ships as an installable `.skill` file, not as code in this repo.
**Reasoning:** The full library (~380 roles) is mostly irrelevant to running the business; a curated set makes routing more accurate. An ask-only trigger avoids competing with the business skills already installed. The skill isn't part of the Fatherly Friend app, so it stays out of the codebase.
**Context:** User uploaded the agency-agents library and chose each option in a skill-creator scoping session.

## 2026-12-10 — Agency experts: drop four China-based specialists (101 → 97)
**Decision:** Remove Healthcare Marketing Compliance Specialist, Recruitment Specialist, Supply Chain Strategist and Corporate Training Designer from the agency-experts skill. Compliance requests route to Legal Compliance Checker or Data Privacy Officer instead.
**Reasoning:** Testing showed their files are built on Chinese law, hiring sites, factories and tools despite generic names. The user chose removal over adapting them to US rules.
**Context:** Found during the first skill test run; consistent with the earlier rule excluding China-platform marketing roles. China-focused Podcast Strategist was dropped for the same reason before testing.

## 2026-12-10 — P&G AI Consulting: daily sales work moves from Grok Bot to Claude, home base in Google Drive
**Decision:** Run the consulting business's daily sales work in Claude instead of Grok Bot. A scheduled task runs every weekday at 6:40am Central in a fresh cloud session and leaves a daily pack in a "P&G AI Consulting" Google Drive folder: full AI Search Snapshots for 2 Collin County HVAC shops to visit that day, follow-ups due, Gmail drafts for approval (never sent automatically), and calendar events for booked calls. Outcomes are logged by the owner in a new "P&G Sales Tracker" Google Sheet, which the next run reads. The existing "DFW HVAC Companies – Sep 2026" sheet is the lead source (read-only). Search data comes from treg (about 3¢ per snapshot). Cold texting is not carried over.
**Reasoning:** Grok Bot's cold-SMS program produced 1 qualified reply and 56 opt-outs from 693 delivered texts, with compliance risk. The new plan leads with an in-person AI Search Snapshot and a free founding-client offer. Drive and Sheets survive between cloud sessions and open on a phone; the app's code repo is the wrong place for business files. Collin County was the owner's chosen starting area; 2 shops a day matches the 10-visits-a-week target.
**Context:** Owner chose each option one question at a time: daily sales work first, Google Drive + Sheet, automatic weekday runs, Collin County, 2 shops a day, logging in the tracker sheet. GoHighLevel isn't connected yet (needs its API key via the secure credential form), so texting history and its opt-out list aren't read live.
