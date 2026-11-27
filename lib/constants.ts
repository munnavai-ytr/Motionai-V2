export const APP_NAME = "Kinoframe";
export const APP_TAGLINE = "Conversational motion studio";
export const APP_DESCRIPTION =
  "A chat-first studio for planning and crafting short motion-graphics videos.";

export const DEFAULT_THREAD_TITLE = "Untitled Motion";

export const PLACEHOLDER_ASSISTANT_REPLY =
  "Got it — video generation is coming in the next phase!";

export const STARTER_PROMPTS = [
  {
    title: "Product launch teaser",
    prompt:
      "Create a 15-second vertical product teaser with bold kinetic typography for our new desktop synthesizer.",
  },
  {
    title: "SaaS feature announcement",
    prompt:
      "Plan a 20-second 16:9 explainer showing how instant timeline sync works in 3 crisp beats.",
  },
  {
    title: "Event keynote opener",
    prompt:
      "Draft an energetic 10-second title sequence introducing our annual design summit in dark carbon and vermilion.",
  },
] as const;
