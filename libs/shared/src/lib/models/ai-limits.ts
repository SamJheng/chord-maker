/** Shared AI request limits used by frontend and backend. */

export const AI_MAX_ATTACHMENTS = 3;
export const AI_MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;
export const AI_MAX_PDF_PAGES = 8;
/** Max messages accepted in a chat request (DTO / client). */
export const AI_MAX_MESSAGES = 8;
/** Messages retained when calling the model (same as AI_MAX_MESSAGES). */
export const AI_HISTORY_LIMIT = AI_MAX_MESSAGES;
export const AI_MAX_MESSAGE_CHARS = 20_000;
export const AI_REQUEST_TIMEOUT_MS = 60_000;
export const AI_MIN_PDF_TEXT_CHARS = 40;

/**
 * Express JSON body limit. Base64 expands ~4/3, so the limit must cover
 * AI_MAX_ATTACHMENTS full-size attachments plus request metadata headroom.
 */
export const AI_JSON_BODY_LIMIT_MB =
  Math.ceil((AI_MAX_ATTACHMENTS * AI_MAX_ATTACHMENT_BYTES * 4) / 3 / (1024 * 1024)) +
  4;
export const AI_JSON_BODY_LIMIT = `${AI_JSON_BODY_LIMIT_MB}mb`;

export interface AiHistoryMessage {
  role: string;
}

/**
 * Keep the most recent history window and ensure it starts with a user turn
 * (Anthropic Claude and Gemini reject histories that begin with assistant).
 */
export function limitAiChatHistory<T extends AiHistoryMessage>(messages: T[]): T[] {
  const window =
    messages.length <= AI_HISTORY_LIMIT
      ? messages
      : messages.slice(-AI_HISTORY_LIMIT);

  const firstUserIndex = window.findIndex((message) => message.role === 'user');
  if (firstUserIndex <= 0) return window;
  return window.slice(firstUserIndex);
}
