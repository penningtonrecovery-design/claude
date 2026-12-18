# Setting up the Retell voice agent

Voice conversations run on a Retell agent that you configure in the Retell dashboard. The
app starts calls with that agent; it doesn't create or change the agent itself.

## 1. Create the agent

1. In the Retell dashboard, create a new agent using Retell's built-in LLM (single prompt).
   Current choice: **GPT 6 Sol** (see `decisions/log.md`, 2026-12-18).
2. Paste the voice prompt as the agent's prompt. Print it with:

   ```bash
   npm run voice-prompt
   ```

   It is built by `buildVoiceAgentPrompt()` in `src/lib/persona/system-prompt.ts`: the same
   persona the text conversation uses, plus voice-only speaking guidance
   (`VOICE_CALL_STYLE`), the `{{user_name}}` and `{{preferences}}` lines, and a closing
   reminder that the safety guidance comes first. Re-paste it whenever that file changes.

   The app fills the two dynamic variables when it starts each call: `user_name` is his
   first name, tidied up (`friendlyName()`), or "friend" if he gave none; `preferences` is
   his style preferences (and life context, only if memory is on), or "No special
   preferences." Reviewed knowledge-base entries are not sent to voice calls yet: they are
   chosen per message, which needs Retell's custom LLM integration.
3. Set the opening line:
   *"Hello, {{user_name}}. I'm glad you're here. What's on your mind today?"*
4. Speaking settings, so he doesn't cut himself off at every small sound and listens
   like a person: interruption sensitivity **0.6**, responsiveness **0.8**, backchannel
   **on** (frequency 0.5; words "mm-hm", "I see", "mm", "go on", "right"), voice speed
   **0.92**, one gentle check-in after 12 seconds of silence, end the call after 5 minutes
   of silence.

Retell won't edit a published agent's prompt or swap its prompt for another. To change
either, create a new agent with the new settings, publish it, and put its ID in
`RETELL_AGENT_ID` (then redeploy).

## 2. Choose the voice

Pick a warm, mature male voice and listen to a few samples before deciding. Aim for calm
and unhurried, not theatrical. Slightly slower speech often suits the persona.

## 3. Call length limit (important)

In the agent's call settings, set the **maximum call duration** to **30 minutes**. The app
allows each person 10 voice calls a day (and 3 a minute), but only Retell can end a call
that runs long, so this setting is what caps the cost of a single call. Retell's dashboard
wording may differ slightly; look for "max call duration" or "end call after".

## 4. Privacy settings (important)

Review the agent's **data storage** settings. Retell can store call recordings and
transcripts. Pick the most limited option that still lets you operate the service (the
SDK lists options such as `everything`, `everything_except_pii` and
`basic_attributes_only`). Then update the "Voice conversations" line on the privacy page
(`src/app/privacy/page.tsx`) to state exactly what is kept and for how long.

Also check Retell's data retention, its subprocessors, and whether you need a data
processing agreement.

## 5. Allowed domains and keys

- Put the **API key** in `RETELL_API_KEY` and the agent ID in `RETELL_AGENT_ID` in
  `.env.local` (and in Vercel's environment variables later). The key never reaches the
  browser: the app's `/api/voice/web-call` route adds it on the server.
- The browser SDK only sees short-lived call credentials.

## 6. Test it

1. `npm run dev`, sign in, finish onboarding, choose **Talk**, press **Start talking**.
2. Allow the microphone. You should hear the agent's opening line.
3. Check **Pause** (mutes your mic), interrupting him mid-sentence, and **End conversation**.

## Known gaps

- **Safety screening doesn't see voice in real time.** Text messages are screened before
  any model call; voice runs inside Retell. The prompt tells the agent how to respond to
  risk, but there is no deterministic crisis bypass for voice yet. Options to evaluate:
  Retell's post-call analysis or webhooks, or a custom LLM websocket so voice turns pass
  through the same safety pipeline as text.
- The live transcript stream is off, because Retell's SDK needs the API key in the
  browser for it. A transcript view would need a different design.
