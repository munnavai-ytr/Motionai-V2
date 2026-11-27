import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { buildDirectorSystemPrompt } from "@/lib/ai/director/prompt";
import {
  validateDirectorPayload,
  type ValidatedDirectorOutput,
} from "@/lib/ai/director/validate";
import { computeTotalDurationSeconds } from "@/lib/motion-kit/audit/rules";
import type {
  DirectorResult,
  VideoPlanSummary,
  VideoSpec,
} from "@/lib/motion-kit/types";

export interface DirectorConversationMessage {
  role: "user" | "assistant";
  content: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it in Settings > Secrets."
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function parseJsonResponse(rawText: string | undefined): unknown {
  if (!rawText) {
    throw new Error("Director model returned an empty response.");
  }
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(cleaned);
}

export function buildPlanSummary(spec: VideoSpec): VideoPlanSummary {
  return {
    title: spec.title,
    aspectRatio: spec.aspectRatio,
    totalDurationSeconds: computeTotalDurationSeconds(spec.scenes),
    sceneCount: spec.scenes.length,
    palette: spec.palette,
    mood: spec.mood,
    layoutsUsed: Array.from(new Set(spec.scenes.map((s) => s.layout))),
    autoFixCount: 0,
    errorCount: 0,
    warningCount: 0,
  };
}

export async function runDirector(params: {
  message: string;
  history?: DirectorConversationMessage[];
  currentSpec?: VideoSpec | null;
}): Promise<DirectorResult> {
  const ai = getGeminiClient();
  const systemInstruction = buildDirectorSystemPrompt(params.currentSpec);

  const historyLines = (params.history ?? [])
    .slice(-8)
    .map((m) => `${m.role === "user" ? "User" : "Director"}: ${m.content}`)
    .join("\n");

  const initialUserPrompt = historyLines
    ? `Conversation so far:\n${historyLines}\n\nLatest user request:\n${params.message}`
    : params.message;

  // Attempt 1
  const response1 = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: initialUserPrompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  let validated: ValidatedDirectorOutput | undefined;
  let lastErrors: string[] = [];

  try {
    const parsed1 = parseJsonResponse(response1.text);
    const check1 = validateDirectorPayload(parsed1, params.currentSpec);
    if (check1.valid && check1.output) {
      validated = check1.output;
    } else {
      lastErrors = check1.errors;
    }
  } catch (err) {
    lastErrors = [
      err instanceof Error ? err.message : "Invalid JSON returned by Director.",
    ];
  }

  // Attempt 2: Repair prompt if schema validation failed
  if (!validated) {
    const repairPrompt = `Your previous JSON response failed schema validation with these exact errors:
${lastErrors.map((e) => `- ${e}`).join("\n")}

Previous raw output:
${response1.text ?? "(empty)"}

Original user request:
${params.message}

Return a corrected JSON object that strictly satisfies every layout slot schema, maxChars, maxItems, palette, mood, and transition constraint.`;

    const response2 = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: repairPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed2 = parseJsonResponse(response2.text);
    const check2 = validateDirectorPayload(parsed2, params.currentSpec);
    if (!check2.valid || !check2.output) {
      throw new Error(
        `Director plan failed validation after repair: ${check2.errors.join("; ")}`
      );
    }
    validated = check2.output;
  }

  if (validated.kind === "clarify") {
    return {
      kind: "clarify",
      assistantMessage: validated.assistantMessage,
      clarifyingQuestion: validated.assistantMessage,
    };
  }

  return {
    kind: "video",
    assistantMessage: validated.assistantMessage,
    spec: validated.spec,
    summary: buildPlanSummary(validated.spec),
  };
}
