import { describe, expect, it } from "vitest";
import { buildCreateWebCallBody } from "@/lib/voice/retell";
import { buildSystemPrompt, buildVoiceAgentPrompt, friendlyName, VOICE_CALL_STYLE } from "./system-prompt";

describe("friendlyName", () => {
  it.each([
    ["douglas w pennington", "Douglas"],
    ["DOUGLAS", "Douglas"],
    ["  mike  ", "Mike"],
    ["DeShawn Jones", "DeShawn"],
    ["McKenzie", "McKenzie"],
    ["mary-jo", "Mary-Jo"],
    ["o'neil", "O'Neil"],
    ["José", "José"],
    ["Doug,", "Doug"],
    ["call me Doug", "Doug"],
    ["Call me doug.", "Doug"],
    ["my name is Douglas", "Douglas"],
    ["My name’s Doug", "Doug"],
    ["I'm Doug", "Doug"],
    ["you can just call me Big Mike", "Big"],
    ["Mr. Pennington", "Mr. Pennington"],
    ["dr smith", "Dr Smith"],
    ["J. Robert Smith", "Robert"],
    ["J. Smith", "J. Smith"],
    ["j.r.", "J.R"],
    ["Call me, Doug", "Doug"],
    ["My name is: Douglas", "Douglas"],
    ["I'm - Doug", "Doug"],
    ["J. R. Smith", "J. R. Smith"],
    ["J. R. Robert Smith", "Robert"],
    ["Mr. J. Smith", "Mr. Smith"],
    ["Dr John Smith", "Dr Smith"],
    ["Mr. T", "Mr. T"],
    ["Imogen", "Imogen"],
    ["Sir", "Sir"],
  ])("turns %j into %j", (input, expected) => {
    expect(friendlyName(input)).toBe(expected);
  });

  it("returns null when no name was given", () => {
    expect(friendlyName("")).toBeNull();
    expect(friendlyName("   ")).toBeNull();
    expect(friendlyName(null)).toBeNull();
    expect(friendlyName("call me")).toBe("Call");
  });

  it("is used for text chat and voice calls alike", () => {
    expect(buildSystemPrompt({ displayName: "douglas w pennington" })).toContain("call him Douglas.");
    const body = buildCreateWebCallBody({ agentId: "agent_x", displayName: "douglas w pennington" });
    expect(body.retell_llm_dynamic_variables.user_name).toBe("Douglas");
    expect(buildCreateWebCallBody({ agentId: "agent_x" }).retell_llm_dynamic_variables.user_name).toBe("friend");
  });
});

describe("voice agent prompt", () => {
  const prompt = buildVoiceAgentPrompt();

  it("includes the persona, the voice guidance and both dynamic variables", () => {
    expect(prompt).toContain("You are Fatherly Friend");
    expect(prompt).toContain(VOICE_CALL_STYLE);
    expect(prompt).toContain("{{user_name}}");
    expect(prompt).toContain("{{preferences}}");
  });

  it("keeps the crisis guidance and ends by putting safety first", () => {
    expect(prompt).toContain("988");
    expect(prompt.trim().endsWith("the SAFETY guidance above always comes first.")).toBe(true);
  });

  it("never invites him to invent a life story", () => {
    expect(VOICE_CALL_STYLE).toMatch(/never as a story about your own life/);
  });
});
