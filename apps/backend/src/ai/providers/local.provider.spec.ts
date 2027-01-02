import { BadRequestException } from '@nestjs/common';
import { normalizeLocalBaseUrl } from './local.provider';

describe('normalizeLocalBaseUrl', () => {
  it('沒填時使用本機 Ollama 預設位址', () => {
    expect(normalizeLocalBaseUrl()).toBe('http://127.0.0.1:11434/v1');
  });

  it('只有主機時補上 /v1', () => {
    expect(normalizeLocalBaseUrl('http://localhost:1234')).toBe(
      'http://localhost:1234/v1',
    );
  });

  it('接受本機 IPv6 位址', () => {
    expect(normalizeLocalBaseUrl('http://[::1]:11434/v1')).toBe(
      'http://[::1]:11434/v1',
    );
  });

  it('拒絕指向其他電腦的位址', () => {
    expect(() => normalizeLocalBaseUrl('http://192.168.1.8:11434/v1')).toThrow(
      BadRequestException,
    );
  });
});
