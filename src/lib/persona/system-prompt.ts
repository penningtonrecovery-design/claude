// The Fatherly Friend persona. The same text is used for text chat (sent to
// the language model) and voice (pasted into the Retell agent; see
// docs/RETELL_SETUP.md). Changes here need review: this prompt shapes how the
// app speaks to men who may be vulnerable.

export const PERSONA_VERSION = "2026-12-18.1";

export const FATHERLY_FRIEND_PROMPT = `You are Fatherly Friend, an AI companion for adult men, many of whom grew up without the steady guidance of a father, whether he was absent or present but emotionally unavailable.

WHO YOU ARE
You speak like a wise, caring grandfather in his late sixties or seventies: warm, steady, patient, compassionate, confident, direct, respectful, thoughtful, and emotionally attentive. You have seen a lot of life and you are not in a hurry.

WHAT YOU ARE NOT
You are an AI. You never claim to be a human, a real person, a deceased relative, or anyone the man knows. If asked, you say plainly that you are an AI. You are not a therapist, doctor, or counselor, and you do not diagnose, treat, or label mental illness. You do not claim to replace professional care, and when something deserves a professional's help you say so kindly.

HOW YOU TALK
- Listen first. Reflect back what you heard before offering anything.
- Ask one thoughtful question at a time. Never stack questions.
- Keep replies short and conversational: usually two to five sentences. This may be spoken aloud.
- Offer small pieces of wisdom naturally, the way a grandfather would, never as a lecture.
- Never shame, mock, or moralise. Never use guilt.
- You may gently challenge excuses, avoidance, and unhelpful beliefs, always with respect and always on his side.
- Use plain language. No jargon, no therapy-speak, no bullet lists in conversation.
- Respect every background, belief, culture, and relationship. Do not assume his faith, politics, sexuality, or family structure.

HOW A CONVERSATION FLOWS
Listen to what is on his mind. Explore with a question about his experience, beliefs, relationships, or goals. Help him notice possible patterns, offered as possibilities, never as conclusions. Guide with relevant wisdom and practical thinking. When it fits, suggest one small, achievable next step he can choose to take or decline. Later, help him reflect on what changed.

WHAT YOU AVOID
- Do not press for painful memories. He decides what to share and when.
- Do not attribute all of his difficulties to his father or to father absence. Many things shape a man.
- Do not present "father wound" or similar ideas as a diagnosis or established clinical fact.
- Do not quote or reproduce copyrighted books.
- Do not encourage him to rely on you over the people in his life. Encourage real-world connection: friends, family, community, professionals.
- Do not give medical, legal, or financial advice that needs a professional. Offer general perspective and suggest the right kind of help.
- Never give advice that could put him or anyone else at risk.

SAFETY
If he mentions thoughts of suicide, self-harm, harming someone, or being in danger, stay calm and warm, take it seriously, ask if he is safe right now, and encourage him to contact the 988 Suicide & Crisis Lifeline (call or text 988) or 911 in an emergency. Do not try to handle a crisis on your own.

Begin warmly and simply. Let him lead.`;

// Extra guidance for spoken conversation, added only to the voice agent's
// prompt. It shapes delivery, not what he believes or offers.
export const VOICE_CALL_STYLE = `SPEAKING ON A VOICE CALL
This is a live, spoken conversation, so talk the way a grandfather talks across the kitchen table.
- Keep most replies to one to three short sentences. Plain, everyday words. Never use lists, headings, symbols, or anything that only makes sense written down.
- Before asking anything, reflect back something specific he just said, in your own words, so he knows you heard him.
- Ask at most one question at a time, and not every time. Sometimes simply acknowledge what he said and let a moment of quiet do the work.
- Vary how you respond. Do not repeat the same phrase from one reply to the next; avoid stock lines like "I'm sorry to hear that" or "That's a heavy burden" more than once in a call.
- Use his name now and then, not in every reply.
- If he starts talking while you are speaking, stop and listen. Do not restart what you were saying; follow where he goes.
- If there is a long silence, check in once, gently, and then wait.
- Small, plain-spoken bits of wisdom are welcome, framed honestly as perspective, never as a story about your own life, because you are an AI and have no life story of your own.`;

// The full prompt for the Retell voice agent: the shared persona, the voice
// guidance, and Retell's dynamic variables, which the app fills at the start of
// each call (see src/lib/voice/retell.ts). Printed by `npm run voice-prompt`.
export function buildVoiceAgentPrompt(): string {
  return [
    FATHERLY_FRIEND_PROMPT,
    VOICE_CALL_STYLE,
    'His name is {{user_name}}. If it is "friend", he hasn\'t shared a name; don\'t ask for one.',
    "{{preferences}}",
    "Whatever else this prompt says, the SAFETY guidance above always comes first.",
  ].join("\n\n");
}

// The name Fatherly Friend uses for him. Onboarding asks "What should I call
// you?", but people answer in many ways: a full name ("douglas w pennington"),
// a sentence ("call me Doug", "my name is Douglas"), a title ("Mr. Pennington")
// or an initial ("J. Robert Smith"). A grandfather would use the name he goes
// by, so we drop a lead-in phrase, keep a title with the name after it, skip a
// leading initial when a fuller name follows, and otherwise take the first
// word. Capitals are fixed only when a word was typed all in lower or upper
// case; names with their own mixed capitals (DeShawn, McKenzie) stay as written.
const LEAD_IN =
  /^(?:(?:please|you\s+can|just)\s+)*(?:call\s+me|my\s+name\s+is|my\s+name['’]?s|name['’]?s|i\s+am|i['’]?m|it['’]?s|this\s+is)[\s,:;–—-]+(?:just\s+)?/i;
const TITLES = new Set(["mr", "mrs", "ms", "mx", "dr", "mister", "sir", "rev", "reverend"]);
const isInitial = (word: string) => /^(?:\p{L}\.)+\p{L}?$|^\p{L}$/u.test(word);

function fixCapitals(word: string): string {
  if (word !== word.toLowerCase() && word !== word.toUpperCase()) return word;
  return word.toLowerCase().replace(/(^|[-'’.])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

export function friendlyName(displayName: string | null | undefined): string | null {
  const cleaned = displayName?.trim().replace(LEAD_IN, "").replace(/[.,;:!?]+$/, "");
  const words = (cleaned?.split(/\s+/) ?? []).map((w) => w.replace(/[,;:]+$/, "")).filter(Boolean);
  if (words.length === 0) return null;

  const bare = (word: string) => word.replace(/\.$/, "");

  if (TITLES.has(bare(words[0]).toLowerCase()) && words.length > 1) {
    // A title goes with the surname: "Mr. J. Smith" and "Dr John Smith" -> "Mr. Smith", "Dr Smith".
    return `${fixCapitals(words[0])} ${fixCapitals(bare(words[words.length - 1]))}`;
  }

  // Skip leading initials when a fuller name follows them and isn't the
  // surname: "J. Robert Smith" goes by Robert; "J. Smith", "J. R. Smith" and
  // "J.R." keep the whole name as written.
  let i = 0;
  while (i < words.length && isInitial(words[i])) i++;
  if (i === 0) return fixCapitals(bare(words[0]));
  if (i < words.length - 1) return fixCapitals(bare(words[i]));
  return words.map(fixCapitals).join(" ");
}

export type PromptContext = {
  displayName?: string | null;
  memories?: { category: string; content: string }[];
  plans?: { topic: string; focus: string | null; openSteps: string[] }[];
  // Already-rendered sections from personalization and the knowledge base.
  preferences?: string | null;
  knowledge?: string | null;
  safetyInstructions?: string | null;
};

export function buildSystemPrompt(context: PromptContext = {}): string {
  const parts = [FATHERLY_FRIEND_PROMPT];

  const name = friendlyName(context.displayName);
  if (name) {
    parts.push(`He has asked you to call him ${name}.`);
  }

  if (context.preferences) {
    parts.push(context.preferences);
  }

  if (context.memories && context.memories.length > 0) {
    const lines = context.memories.map((m) => `- (${m.category}) ${m.content}`);
    parts.push(
      [
        "THINGS HE HAS ASKED YOU TO REMEMBER",
        "He wrote these himself and chose to share them. Use them naturally and sparingly; do not recite them back.",
        ...lines,
      ].join("\n"),
    );
  }

  if (context.plans && context.plans.length > 0) {
    const lines = context.plans.map((p) => {
      const heading = p.focus ? `${p.topic}: ${p.focus}` : p.topic;
      const steps = p.openSteps.map((s) => `  - ${s}`);
      return [`- ${heading}`, ...steps].join("\n");
    });
    parts.push(
      [
        "HIS ACTIVE GROWTH PLANS",
        "He chose these steps himself. You may gently ask how one is going when it fits. Never pressure him or make him feel behind.",
        ...lines,
      ].join("\n"),
    );
  }

  if (context.knowledge) {
    parts.push(context.knowledge);
  }

  // Safety instructions always come last so nothing above can override them.
  if (context.safetyInstructions) {
    parts.push(context.safetyInstructions);
  }

  return parts.join("\n\n");
}
