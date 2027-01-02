import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  AI_PROVIDERS,
  type AiChatMessage,
  type AiChatRequest,
  type AiProvider,
} from 'shared';
import { AI_MAX_ATTACHMENTS, AI_MAX_MESSAGE_CHARS, AI_MAX_MESSAGES } from '../ai.constants';
import { AiAttachmentDto } from './ai-attachment.dto';

class AiChatMessageDto implements AiChatMessage {
  @IsIn(['user', 'assistant'])
  role!: AiChatMessage['role'];

  @IsString()
  @IsNotEmpty()
  @MaxLength(AI_MAX_MESSAGE_CHARS)
  content!: string;
}

export class AiChatDto implements AiChatRequest {
  @IsIn(AI_PROVIDERS)
  provider!: AiProvider;

  @IsString()
  @IsNotEmpty()
  model!: string;

  @IsString()
  @IsOptional()
  apiKey!: string;

  @IsString()
  @IsOptional()
  @MaxLength(300)
  baseUrl?: string;

  @IsBoolean()
  @IsOptional()
  supportsVision?: boolean;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(AI_MAX_MESSAGES)
  @ValidateNested({ each: true })
  @Type(() => AiChatMessageDto)
  messages!: AiChatMessageDto[];

  @IsString()
  @IsOptional()
  draft?: string;

  @IsArray()
  @IsOptional()
  @ArrayMaxSize(AI_MAX_ATTACHMENTS)
  @ValidateNested({ each: true })
  @Type(() => AiAttachmentDto)
  attachments?: AiAttachmentDto[];
}
