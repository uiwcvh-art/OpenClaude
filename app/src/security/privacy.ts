/**
 * Client-side privacy utilities:
 * 1. Pre-send sensitive credential / PII detection & redaction (runs 100% locally).
 * 2. Local PIN digest helper (avoids storing raw 4-digit PIN in plaintext).
 */

export interface SensitiveMatch {
  kind: string;
  label: string;
  preview: string;
}

interface SensitiveRule {
  kind: string;
  label: string;
  regex: RegExp;
  replacement: string;
}

const RULES: SensitiveRule[] = [
  {
    kind: 'private_key',
    label: '私钥内容 (Private Key)',
    regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    replacement: '[REDACTED_PRIVATE_KEY]',
  },
  {
    kind: 'anthropic_key',
    label: 'Anthropic API Key',
    regex: /\bsk-ant-[a-zA-Z0-9_-]{16,}\b/g,
    replacement: '[REDACTED_API_KEY]',
  },
  {
    kind: 'openai_key',
    label: 'OpenAI / 通用 API Key',
    regex: /\bsk-(?!ant-)(?:proj-)?[a-zA-Z0-9_-]{20,}\b/g,
    replacement: '[REDACTED_API_KEY]',
  },
  {
    kind: 'github_token',
    label: 'GitHub Token',
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[a-zA-Z0-9]{20,}\b/g,
    replacement: '[REDACTED_GITHUB_TOKEN]',
  },
  {
    kind: 'google_key',
    label: 'Google API Key',
    regex: /\bAIza[0-9A-Za-z_-]{30,}\b/g,
    replacement: '[REDACTED_GOOGLE_KEY]',
  },
  {
    kind: 'jwt',
    label: 'JWT / Bearer 凭据',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    replacement: '[REDACTED_JWT]',
  },
  {
    kind: 'cn_phone',
    label: '中国大陆手机号',
    regex: /(?<!\d)1[3-9]\d{9}(?!\d)/g,
    replacement: '[REDACTED_PHONE]',
  },
  {
    kind: 'cn_id',
    label: '18 位身份证号',
    regex: /(?<!\d)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g,
    replacement: '[REDACTED_ID_CARD]',
  },
];

function maskPreview(raw: string): string {
  if (raw.length <= 10) return '****';
  return `${raw.slice(0, 4)}…${raw.slice(-4)}`;
}

export function scanSensitiveText(text: string): SensitiveMatch[] {
  if (!text) return [];
  const matches: SensitiveMatch[] = [];
  for (const rule of RULES) {
    rule.regex.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = rule.regex.exec(text)) !== null) {
      matches.push({
        kind: rule.kind,
        label: rule.label,
        preview: maskPreview(m[0]),
      });
      if (matches.length >= 12) return matches;
    }
  }
  return matches;
}

export function redactSensitiveText(text: string): string {
  let out = text;
  for (const rule of RULES) {
    rule.regex.lastIndex = 0;
    out = out.replace(rule.regex, rule.replacement);
  }
  return out;
}

/**
 * Deterministic salted local PIN hash (for on-device privacy lock verification only).
 */
export function hashPin(pin: string): string {
  const input = `openclaude-pin-v1:${pin.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
