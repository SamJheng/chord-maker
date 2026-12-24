import { Module } from '@nestjs/common';
import { ChordProModule } from '../chordpro/chordpro.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { ClaudeProvider } from './providers/claude.provider';
import { GeminiProvider } from './providers/gemini.provider';
import { GrokProvider } from './providers/grok.provider';
import { LocalProvider } from './providers/local.provider';
import { OpenAiProvider } from './providers/openai.provider';

@Module({
  imports: [ChordProModule],
  controllers: [AiController],
  providers: [
    AiService,
    GrokProvider,
    GeminiProvider,
    ClaudeProvider,
    OpenAiProvider,
    LocalProvider,
  ],
})
export class AiModule {}
