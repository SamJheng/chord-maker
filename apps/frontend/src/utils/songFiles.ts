export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function chordProFilename(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, ' ');
  return `${cleaned || 'chord-sheet'}.cho`;
}

export async function readTextFile(file: File): Promise<string> {
  return file.text();
}

export function titleFromFilename(filename: string): string {
  return filename.replace(/\.(cho|chopro|crd|pro|txt)$/i, '').trim();
}
