import type {
  AiChatRequest,
  AiChatResponse,
  AiExtractRequest,
  AiExtractResult,
  AiTestRequest,
  AiTestResponse,
} from 'shared';
import { apiClient } from './client';

const AI_TIMEOUT_MS = 120_000;

export async function chatWithAi(
  dto: AiChatRequest,
  signal?: AbortSignal,
): Promise<AiChatResponse> {
  const { data } = await apiClient.post<AiChatResponse>('/ai/chat', dto, {
    timeout: AI_TIMEOUT_MS,
    signal,
  });
  return data;
}

export async function extractAiAttachment(
  dto: AiExtractRequest,
  signal?: AbortSignal,
): Promise<AiExtractResult> {
  const { data } = await apiClient.post<AiExtractResult>('/ai/attachments', dto, {
    timeout: AI_TIMEOUT_MS,
    signal,
  });
  return data;
}

export async function testAiConnection(
  dto: AiTestRequest,
): Promise<AiTestResponse> {
  const { data } = await apiClient.post<AiTestResponse>('/ai/test', dto, {
    timeout: AI_TIMEOUT_MS,
  });
  return data;
}
