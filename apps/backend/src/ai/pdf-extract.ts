import { BadRequestException } from '@nestjs/common';
import {
  AI_MAX_PDF_PAGES,
  AI_MIN_PDF_TEXT_CHARS,
} from './ai.constants';

export interface PdfExtractOutput {
  extractedText: string | null;
  needsVision: boolean;
  pageCount: number;
}

export interface RenderedPdfPage {
  mimeType: 'image/png';
  dataBase64: string;
}

async function loadUnpdf() {
  return import('unpdf');
}

export async function extractPdfText(buffer: Buffer): Promise<PdfExtractOutput> {
  try {
    const { extractText, getDocumentProxy } = await loadUnpdf();
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const pageCount = pdf.numPages;

    if (pageCount > AI_MAX_PDF_PAGES) {
      throw new BadRequestException(`PDF 最多 ${AI_MAX_PDF_PAGES} 頁`);
    }

    const { text } = await extractText(pdf, { mergePages: true });
    const extractedText = normalizePdfText(text);
    const needsVision = extractedText.replace(/\s+/g, '').length < AI_MIN_PDF_TEXT_CHARS;

    return {
      extractedText: extractedText || null,
      needsVision,
      pageCount,
    };
  } catch (err) {
    if (err instanceof BadRequestException) throw err;
    throw new BadRequestException('無法讀取 PDF，請確認檔案是否損壞');
  }
}

export async function renderPdfPages(buffer: Buffer): Promise<RenderedPdfPage[]> {
  const { getDocumentProxy, renderPageAsImage } = await loadUnpdf();
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const pageCount = Math.min(pdf.numPages, AI_MAX_PDF_PAGES);
  const pages: RenderedPdfPage[] = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    const image = await renderPageAsImage(pdf, pageNumber, {
      canvasImport: () => import('@napi-rs/canvas'),
      scale: 1.4,
      format: 'png',
    });
    const bytes = typeof image === 'string' ? dataUrlToBuffer(image) : Buffer.from(image);
    pages.push({
      mimeType: 'image/png',
      dataBase64: bytes.toString('base64'),
    });
  }

  return pages;
}

function normalizePdfText(text: string | string[]): string {
  const joined = Array.isArray(text) ? text.join('\n\n') : text;
  return joined.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').trim();
}

function dataUrlToBuffer(dataUrl: string): Buffer {
  const base64 = dataUrl.replace(/^data:[^;]+;base64,/, '');
  return Buffer.from(base64, 'base64');
}
