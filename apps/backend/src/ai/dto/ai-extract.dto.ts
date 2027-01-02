import { IsNotEmpty, IsString } from 'class-validator';
import type { AiExtractRequest } from 'shared';

export class AiExtractDto implements AiExtractRequest {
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
