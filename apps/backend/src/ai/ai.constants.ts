export {
  AI_HISTORY_LIMIT,
  AI_JSON_BODY_LIMIT,
  AI_JSON_BODY_LIMIT_MB,
  AI_MAX_ATTACHMENT_BYTES,
  AI_MAX_ATTACHMENTS,
  AI_MAX_MESSAGE_CHARS,
  AI_MAX_MESSAGES,
  AI_MAX_PDF_PAGES,
  AI_MIN_PDF_TEXT_CHARS,
  AI_REQUEST_TIMEOUT_MS,
} from 'shared';

export const AI_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;
