import { IsNotEmpty, IsString } from 'class-validator';
import type { AiAttachmentPayload } from 'shared';

export class AiAttachmentDto implements AiAttachmentPayload {
  @IsString()
  @IsNotEmpty()
  filename!: string;

  @IsString()
  @IsNotEmpty()
  mimeType!: string;

  @IsString()
  @IsNotEmpty()
  dataBase64!: string;
}
