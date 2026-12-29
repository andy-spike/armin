export const AI_SETUP_PLATFORMS = [
  "claude",
  "chatgpt",
  "gemini",
  "claude-code",
  "codex",
  "other",
] as const;

export type AiSetupPlatform = (typeof AI_SETUP_PLATFORMS)[number];
