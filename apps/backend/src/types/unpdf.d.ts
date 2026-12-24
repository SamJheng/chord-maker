declare module 'unpdf' {
  export interface PdfDocumentProxy {
    numPages: number;
  }

  export function getDocumentProxy(
    source: Uint8Array,
  ): Promise<PdfDocumentProxy>;

  export function extractText(
    source: PdfDocumentProxy,
    options?: { mergePages?: boolean },
  ): Promise<{ text: string | string[]; totalPages: number }>;

  export function renderPageAsImage(
    source: PdfDocumentProxy,
    pageNumber: number,
    options?: {
      canvasImport?: () => Promise<unknown>;
      scale?: number;
      format?: 'png' | 'jpeg' | 'webp';
    },
  ): Promise<Uint8Array | string>;
}
