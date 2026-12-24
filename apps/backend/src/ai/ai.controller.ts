import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiChatDto } from './dto/ai-chat.dto';
import { AiExtractDto } from './dto/ai-extract.dto';
import { AiTestDto } from './dto/ai-test.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /** POST /api/ai/chat — 多輪對話並產出 ChordPro 草稿 */
  @Post('chat')
  chat(@Body() dto: AiChatDto) {
    return this.aiService.chat(dto);
  }

  /** POST /api/ai/attachments — 抽取 PDF 文字，掃描件標記需視覺辨識 */
  @Post('attachments')
  extract(@Body() dto: AiExtractDto) {
    return this.aiService.extract(dto);
  }

  /** POST /api/ai/test — 測試供應商金鑰與模型是否可用 */
  @Post('test')
  test(@Body() dto: AiTestDto) {
    return this.aiService.test(dto);
  }
}
