import {
  generateId,
  type AttachmentAdapter,
  type CompleteAttachment,
  type PendingAttachment,
} from '@assistant-ui/react';
import { AI_MAX_ATTACHMENTS, type AiAttachmentPayload } from 'shared';
import { extractAiAttachment } from '../../api';
import { fileToBase64, guessMimeType } from '../../utils/filePayload';

const ACCEPT =
  '.pdf,application/pdf,image/jpeg,image/png,image/webp,image/gif';

export class ChordProAttachmentAdapter implements AttachmentAdapter {
  public accept = ACCEPT;
  /** Composer attachments not yet sent; retained when pruning payloads. */
  public readonly pendingIds = new Set<string>();

  constructor(private readonly payloads: Map<string, AiAttachmentPayload>) {}

  public async add(state: { file: File }): Promise<PendingAttachment> {
    if (this.pendingIds.size >= AI_MAX_ATTACHMENTS) {
      throw new Error(`一次最多附加 ${AI_MAX_ATTACHMENTS} 個檔案`);
    }

    const mimeType = guessMimeType(state.file);
    const dataBase64 = await fileToBase64(state.file);
    await extractAiAttachment({
      filename: state.file.name,
      mimeType,
      dataBase64,
    });

    const id = generateId();
    this.pendingIds.add(id);
    this.payloads.set(id, {
      filename: state.file.name,
      mimeType,
      dataBase64,
    });

    return {
      id,
      type: mimeType.startsWith('image/') ? 'image' : 'document',
      name: state.file.name,
      contentType: mimeType,
      file: state.file,
      status: { type: 'requires-action', reason: 'composer-send' },
    };
  }

  public async send(
    attachment: PendingAttachment,
  ): Promise<CompleteAttachment> {
    this.pendingIds.delete(attachment.id);
    const payload = this.payloads.get(attachment.id);
    const mimeType = payload?.mimeType ?? attachment.contentType ?? 'application/pdf';
    const dataBase64 = payload?.dataBase64 ?? '';
    const isImage = mimeType.startsWith('image/');

    return {
      ...attachment,
      status: { type: 'complete' },
      content: isImage
        ? [
            {
              type: 'image',
              image: `data:${mimeType};base64,${dataBase64}`,
              filename: attachment.name,
            },
          ]
        : [
            {
              type: 'file',
              filename: attachment.name,
              data: dataBase64,
              mimeType,
            },
          ],
    };
  }

  public async remove(attachment: { id: string }): Promise<void> {
    this.pendingIds.delete(attachment.id);
    this.payloads.delete(attachment.id);
  }
}
