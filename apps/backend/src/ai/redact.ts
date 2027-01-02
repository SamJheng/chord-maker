export function redactSecret(text: string, secret: string): string {
  if (!secret) return text;
  return text.split(secret).join('[redacted]');
}

export function decodeBase64Payload(dataBase64: string): Buffer {
  const cleaned = dataBase64.replace(/^data:[^;]+;base64,/, '').trim();
  return Buffer.from(cleaned, 'base64');
}
