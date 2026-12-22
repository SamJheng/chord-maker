import { Body, Controller, Post } from '@nestjs/common';
import { ChordProService } from './chordpro.service';
import { ParseChordProDto } from './dto/parse-chordpro.dto';

@Controller('chordpro')
export class ChordProController {
  constructor(private readonly chordProService: ChordProService) {}

  /** POST /api/chordpro/parse — 解析 ChordPro，可選擇轉調與 capo */
  @Post('parse')
  parse(@Body() dto: ParseChordProDto) {
    return this.chordProService.parse(dto.content, {
      transpose: dto.transpose,
      capo: dto.capo,
      applyCapo: dto.applyCapo,
    });
  }
}
