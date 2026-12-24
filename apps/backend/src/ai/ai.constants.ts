export const AI_MAX_ATTACHMENTS = 3;
export const AI_MAX_ATTACHMENT_BYTES = 8 * 1024 * 1024;
export const AI_MAX_PDF_PAGES = 8;
export const AI_MAX_MESSAGES = 16;
export const AI_HISTORY_LIMIT = 8;
export const AI_MAX_MESSAGE_CHARS = 20_000;
export const AI_REQUEST_TIMEOUT_MS = 60_000;
export const AI_MIN_PDF_TEXT_CHARS = 40;

export const AI_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;
