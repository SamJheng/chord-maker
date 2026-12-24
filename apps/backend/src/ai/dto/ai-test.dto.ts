import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { AI_PROVIDERS, type AiProvider, type AiTestRequest } from 'shared';

export class AiTestDto implements AiTestRequest {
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
}
