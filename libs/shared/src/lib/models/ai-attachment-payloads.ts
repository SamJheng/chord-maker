import { AI_MAX_ATTACHMENTS } from './ai-limits';
import type { AiAttachmentPayload } from './ai.model';

/** Minimal attachment shape used when resolving payloads from thread messages. */
export interface AiAttachmentContentPart {
  type: string;
  image?: string;
  data?: string;
  mimeType?: string;
  filename?: string;
}

export interface AiAttachmentLike {
  id: string;
  name: string;
  contentType?: string;
  content?: readonly AiAttachmentContentPart[];
}

export interface AiAttachmentMessageLike {
  role: string;
  attachments?: readonly AiAttachmentLike[];
}

const DATA_URL_RE = /^data:([^;,]+);base64,(.+)$/;

/**
 * Rebuild an attachment payload from content parts written by the attachment
 * adapter `send()` (image data URL or file base64).
 */
export function payloadFromAttachmentContent(
  attachment: AiAttachmentLike,
): AiAttachmentPayload | null {
  for (const part of attachment.content ?? []) {
    if (part.type === 'image' && typeof part.image === 'string') {
      const match = DATA_URL_RE.exec(part.image);
      if (!match?.[2]) continue;
      return {
        filename: part.filename || attachment.name,
        mimeType: match[1] || attachment.contentType || 'image/png',
        dataBase64: match[2],
      };
    }

    if (
      part.type === 'file' &&
      typeof part.data === 'string' &&
      part.data.length > 0
    ) {
      return {
        filename: part.filename || attachment.name,
        mimeType: part.mimeType || attachment.contentType || 'application/pdf',
        dataBase64: part.data,
      };
    }
  }
  return null;
}

/**
 * Resolve one attachment by id from the live payload map, falling back to
 * content parts embedded on the message. Caches recovered payloads back into
 * the map. Throws a clear error instead of silently omitting data.
 */
export function resolveAttachmentPayload(
  attachment: AiAttachmentLike,
  payloads: Map<string, AiAttachmentPayload>,
): AiAttachmentPayload {
  const cached = payloads.get(attachment.id);
  if (cached?.dataBase64) {
    return cached;
  }

  const recovered = payloadFromAttachmentContent(attachment);
  if (recovered?.dataBase64) {
    payloads.set(attachment.id, recovered);
    return recovered;
  }

  throw new Error(
    `附件「${attachment.name}」的內容已無法讀取，請重新上傳後再試。`,
  );
}

/**
 * Choose which attachments to send with this chat turn:
 * - If the latest user message has attachments (send / edit / regenerate),
 *   use those only.
 * - Otherwise (follow-up without new files), include the most recent
 *   attachments from earlier user messages, newest first, up to
 *   AI_MAX_ATTACHMENTS.
 */
export function selectAttachmentsForRequest(
  messages: readonly AiAttachmentMessageLike[],
): AiAttachmentLike[] {
  let lastUserIndex = -1;
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === 'user') {
      lastUserIndex = index;
      break;
    }
  }
  if (lastUserIndex < 0) return [];

  const lastUser = messages[lastUserIndex];
  const lastAttachments = lastUser?.attachments ?? [];
  if (lastAttachments.length > 0) {
    return [...lastAttachments];
  }

  const selected: AiAttachmentLike[] = [];
  const seen = new Set<string>();

  for (let index = lastUserIndex - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== 'user') continue;

    for (const attachment of message.attachments ?? []) {
      if (seen.has(attachment.id)) continue;
      seen.add(attachment.id);
      selected.push(attachment);
      if (selected.length >= AI_MAX_ATTACHMENTS) {
        return selected;
      }
    }
  }

  return selected;
}

/** Resolve selected attachments for a chat request; never silently drops one. */
export function collectAiAttachmentsForRequest(
  messages: readonly AiAttachmentMessageLike[],
  payloads: Map<string, AiAttachmentPayload>,
): AiAttachmentPayload[] {
  return selectAttachmentsForRequest(messages).map((attachment) =>
    resolveAttachmentPayload(attachment, payloads),
  );
}

/**
 * Drop payload entries that are no longer referenced by thread messages or
 * the composer, so base64 blobs do not grow without bound across a long
 * conversation.
 */
export function pruneAttachmentPayloads(
  messages: readonly AiAttachmentMessageLike[],
  payloads: Map<string, AiAttachmentPayload>,
  retainIds: ReadonlySet<string> = new Set(),
): void {
  const liveIds = new Set(retainIds);
  for (const message of messages) {
    for (const attachment of message.attachments ?? []) {
      liveIds.add(attachment.id);
    }
  }

  for (const id of [...payloads.keys()]) {
    if (!liveIds.has(id)) {
      payloads.delete(id);
    }
  }
}
