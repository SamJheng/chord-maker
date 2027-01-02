import { useMemo, useRef, type ReactNode } from 'react';
import {
  AuiConfig,
  AssistantRuntimeProvider,
  Suggestions,
  makeAssistantDataUI,
  useLocalRuntime,
  type ChatModelAdapter,
  type ThreadMessage,
} from '@assistant-ui/react';
import {
  AI_PROVIDER_LABELS,
  collectAiAttachmentsForRequest,
  limitAiChatHistory,
  pruneAttachmentPayloads,
  type AiAttachmentPayload,
  type AiChatMessage,
  type AiProvider,
} from 'shared';
import { chatWithAi } from '../../api';
import { isProviderReady, loadAiSettings } from '../../utils/aiSettings';
import { ChordProAttachmentAdapter } from './chordProAttachmentAdapter';
import {
  ChordProMessageCard,
  type ChordProMessageData,
} from './ChordProMessageCard';

const QUICK_PROMPTS = [
  '依這段歌詞配和弦',
  '改成新手比較好按的和弦',
  '轉成 Am，並加上調性與歌名',
  '把這份 PDF 的歌詞做成 ChordPro',
];

const ChordProDataUI = makeAssistantDataUI<ChordProMessageData>({
  name: 'chordpro',
  render: ({ data }) => <ChordProMessageCard data={data} />,
});

interface Props {
  provider: AiProvider;
  children: ReactNode;
}

export function ChordMakerRuntimeProvider({ provider, children }: Props) {
  const providerRef = useRef(provider);
  const draftRef = useRef('');
  const payloadsRef = useRef(new Map<string, AiAttachmentPayload>());
  const attachmentAdapterRef = useRef<ChordProAttachmentAdapter | null>(null);
  providerRef.current = provider;

  const adapter = useMemo<ChatModelAdapter>(
    () => ({
      async run({ messages, abortSignal }) {
        const settings = loadAiSettings();
        const currentProvider = providerRef.current;
        const current = settings.providers[currentProvider];

        if (!isProviderReady(settings, currentProvider)) {
          throw new Error(
            currentProvider === 'local'
              ? '尚未設定本地模型，請先到設定頁填寫位址與模型名稱。'
              : `尚未設定 ${AI_PROVIDER_LABELS[currentProvider]} API key，請先到設定頁填寫。`,
          );
        }

        const chatMessages = limitAiChatHistory(toAiMessages(messages));
        if (chatMessages.length === 0 || chatMessages.at(-1)?.role !== 'user') {
          throw new Error('請先輸入訊息');
        }

        const attachments = collectAiAttachmentsForRequest(
          messages,
          payloadsRef.current,
        );
        const draft = latestDraft(messages) || draftRef.current || undefined;

        try {
          const result = await chatWithAi(
            {
              provider: currentProvider,
              model: current.model,
              apiKey: current.apiKey,
              baseUrl: currentProvider === 'local' ? current.baseUrl : undefined,
              supportsVision:
                currentProvider === 'local' ? current.supportsVision : undefined,
              messages: chatMessages,
              draft,
              attachments: attachments.length ? attachments : undefined,
            },
            abortSignal,
          );

          if (result.chordpro) {
            draftRef.current = result.chordpro;
          }

          pruneAttachmentPayloads(
            messages,
            payloadsRef.current,
            attachmentAdapterRef.current?.pendingIds ?? new Set(),
          );

          return {
            content: [
              { type: 'text', text: result.message },
              ...(result.chordpro
                ? [
                    {
                      type: 'data' as const,
                      name: 'chordpro',
                      data: {
                        chordpro: result.chordpro,
                        preview: result.preview,
                        parseError: result.parseError,
                      },
                    },
                  ]
                : []),
            ],
          };
        } catch (err) {
          if (abortSignal.aborted) throw err;
          throw err instanceof Error ? err : new Error('AI 對話失敗');
        }
      },
    }),
    [],
  );

  const attachmentAdapter = useMemo(() => {
    const instance = new ChordProAttachmentAdapter(payloadsRef.current);
    attachmentAdapterRef.current = instance;
    return instance;
  }, []);

  const runtime = useLocalRuntime(adapter, {
    adapters: { attachments: attachmentAdapter },
  });

  const config = useMemo(
    () =>
      AuiConfig({
        suggestions: Suggestions(QUICK_PROMPTS),
      }),
    [],
  );

  return (
    <AssistantRuntimeProvider runtime={runtime} config={config}>
      <ChordProDataUI />
      {children}
    </AssistantRuntimeProvider>
  );
}

function toAiMessages(messages: readonly ThreadMessage[]): AiChatMessage[] {
  return messages.flatMap((message) => {
    if (message.role !== 'user' && message.role !== 'assistant') return [];
    const text = message.content
      .filter((part) => part.type === 'text')
      .map((part) => part.text)
      .join('')
      .trim();
    const hasAttachments =
      message.role === 'user' && message.attachments.length > 0;
    const content =
      text || (hasAttachments ? '請根據附件產生 ChordPro' : '');
    if (!content) return [];
    return [{ role: message.role, content }];
  });
}

function latestDraft(messages: readonly ThreadMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role !== 'assistant') continue;
    for (const part of message.content) {
      if (part.type === 'data' && part.name === 'chordpro') {
        const data = part.data as ChordProMessageData;
        if (data.chordpro?.trim()) return data.chordpro;
      }
    }
  }
  return '';
}
