import { useCallback, useState } from 'react';
import type { ParseResult } from 'shared';
import {
  exportSongPdf,
  type ExportSongPdfInput,
} from '../utils/exportSongPdf';

export function useSongPdfExport() {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const exportPdf = useCallback(
    async (input: ExportSongPdfInput & { preview: ParseResult }) => {
      setExporting(true);
      setExportError(null);
      try {
        await exportSongPdf(input);
      } catch (err) {
        setExportError(err instanceof Error ? err.message : '匯出 PDF 失敗');
      } finally {
        setExporting(false);
      }
    },
    [],
  );

  return { exporting, exportError, exportPdf, setExportError };
}
