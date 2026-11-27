import { NextRequest, NextResponse } from "next/server";
import {
  runDirector,
  type DirectorConversationMessage,
} from "@/lib/ai/director";
import type { VideoSpec } from "@/lib/motion-kit/types";

interface DirectorRequestBody {
  message?: unknown;
  history?: unknown;
  currentSpec?: unknown;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as DirectorRequestBody;
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!message) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    const history: DirectorConversationMessage[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (item): item is DirectorConversationMessage =>
              Boolean(
                item &&
                  typeof item === "object" &&
                  (item.role === "user" || item.role === "assistant") &&
                  typeof item.content === "string"
              )
          )
          .slice(-10)
      : [];

    const currentSpec =
      body.currentSpec && typeof body.currentSpec === "object"
        ? (body.currentSpec as VideoSpec)
        : null;

    const result = await runDirector({
      message,
      history,
      currentSpec,
    });

    return NextResponse.json({ result });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to plan video.";
    const status = message.includes("GEMINI_API_KEY") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
