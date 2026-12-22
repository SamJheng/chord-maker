import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { ParseResult } from 'shared';
import {
  SongPdfDocument,
  type SongPdfMeta,
} from '../components/SongPdfDocument';
import songPdfCss from '../styles/song-pdf.css?inline';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const PAGE_MARGIN_MM = 10;
const PDF_PAGE_WIDTH_PX = 794;

export interface ExportSongPdfInput extends SongPdfMeta {
  preview: ParseResult;
}

export async function exportSongPdf({
  preview,
  ...meta
}: ExportSongPdfInput): Promise<void> {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = `${PDF_PAGE_WIDTH_PX}px`;
  iframe.style.height = '1123px';
  iframe.style.border = '0';
  iframe.style.pointerEvents = 'none';
  iframe.src = 'about:blank';
  document.body.appendChild(iframe);
  await waitForIframeLoad(iframe);

  const iframeDoc = iframe.contentDocument;
  if (!iframeDoc) {
    iframe.remove();
    throw new Error('無法建立 PDF 版面');
  }

  iframeDoc.open();
  iframeDoc.write(
    `<!doctype html><html><head><meta charset="utf-8"><style>${songPdfCss}</style></head><body></body></html>`,
  );
  iframeDoc.close();

  const mount = iframeDoc.body;
  if (!mount) {
    iframe.remove();
    throw new Error('無法建立 PDF 版面');
  }

  const root = createRoot(mount);

  try {
    flushSync(() => {
      root.render(createElement(SongPdfDocument, { meta, preview }));
    });

    await document.fonts.ready;
    await waitForNextFrame();

    const target = iframeDoc.querySelector('.song-pdf-document');
    if (!target) {
      throw new Error('無法建立 PDF 版面');
    }

    const htmlTarget = target as HTMLElement;
    iframe.style.height = `${Math.max(htmlTarget.scrollHeight, 1)}px`;
    await waitForNextFrame();

    const canvas = await html2canvas(htmlTarget, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      windowWidth: PDF_PAGE_WIDTH_PX,
      windowHeight: htmlTarget.scrollHeight,
    });

    const pdf = canvasToPdf(canvas);
    pdf.save(`${sanitizeFilename(meta.title)}.pdf`);
  } finally {
    root.unmount();
    iframe.remove();
  }
}

function canvasToPdf(canvas: HTMLCanvasElement): jsPDF {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const contentWidth = A4_WIDTH_MM - PAGE_MARGIN_MM * 2;
  const contentHeight = A4_HEIGHT_MM - PAGE_MARGIN_MM * 2;
  const pxPerMm = canvas.width / contentWidth;
  const pageHeightPx = Math.max(1, Math.floor(contentHeight * pxPerMm));

  let renderedPx = 0;
  let pageIndex = 0;

  while (renderedPx < canvas.height) {
    const sliceHeight = Math.min(pageHeightPx, canvas.height - renderedPx);
    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = canvas.width;
    pageCanvas.height = sliceHeight;

    const context = pageCanvas.getContext('2d');
    if (!context) {
      throw new Error('無法建立 PDF 頁面');
    }

    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    context.drawImage(
      canvas,
      0,
      renderedPx,
      canvas.width,
      sliceHeight,
      0,
      0,
      canvas.width,
      sliceHeight,
    );

    if (pageIndex > 0) {
      pdf.addPage();
    }

    pdf.addImage(
      pageCanvas.toDataURL('image/jpeg', 0.92),
      'JPEG',
      PAGE_MARGIN_MM,
      PAGE_MARGIN_MM,
      contentWidth,
      sliceHeight / pxPerMm,
    );

    renderedPx += sliceHeight;
    pageIndex += 1;
  }

  return pdf;
}

function sanitizeFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, ' ');
  return cleaned || 'chord-sheet';
}

function waitForNextFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

function waitForIframeLoad(iframe: HTMLIFrameElement): Promise<void> {
  if (iframe.contentDocument?.readyState === 'complete') {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    iframe.addEventListener('load', () => resolve(), { once: true });
    iframe.addEventListener(
      'error',
      () => reject(new Error('無法建立 PDF 版面')),
      { once: true },
    );
  });
}
