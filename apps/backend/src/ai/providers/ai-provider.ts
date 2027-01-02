import type { AiChatMessage } from 'shared';

export interface AiMediaPart {
  mimeType: string;
  dataBase64: string;
}

export interface AiCompleteInput {
  apiKey: string;
  model: string;
  system: string;
  messages: AiChatMessage[];
  images?: AiMediaPart[];
  pdfs?: AiMediaPart[];
  baseUrl?: string;
}

export interface AiProviderClient {
  complete(input: AiCompleteInput): Promise<string>;
  test(apiKey: string, model: string, baseUrl?: string): Promise<void>;
}
