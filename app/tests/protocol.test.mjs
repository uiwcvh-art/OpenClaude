import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Allow extensionless relative TypeScript imports (e.g. './types' -> './types.ts') in Node test runner
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (specifier.startsWith('.') && !specifier.endsWith('.ts')) {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw err;
    }
  },
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const reducerMod = await import(pathToFileURL(path.join(rootDir, 'src/protocol/reducer.ts')).href);
const clientMod = await import(pathToFileURL(path.join(rootDir, 'src/protocol/client.ts')).href);
const typesMod = await import(pathToFileURL(path.join(rootDir, 'src/protocol/types.ts')).href);
const privacyMod = await import(pathToFileURL(path.join(rootDir, 'src/security/privacy.ts')).href);
const tokensMod = await import(pathToFileURL(path.join(rootDir, 'src/theme/tokens.ts')).href);

test('Protocol version matches cc-desk-tunnel v0.3.30 (v36)', () => {
  assert.equal(typesMod.PROTOCOL_VERSION, 36);
});

test('normalizeBaseUrl handles trailing slashes and bare hostnames', () => {
  assert.equal(clientMod.normalizeBaseUrl('https://example.com///'), 'https://example.com');
  assert.equal(clientMod.normalizeBaseUrl('http://127.0.0.1:8080/'), 'http://127.0.0.1:8080');
  assert.equal(clientMod.normalizeBaseUrl('my-node.example.com'), 'https://my-node.example.com');
});

test('toWebSocketUrl converts https->wss and http->ws properly', () => {
  assert.equal(clientMod.toWebSocketUrl('https://example.com'), 'wss://example.com/api/ws');
  assert.equal(clientMod.toWebSocketUrl('http://localhost:8787/'), 'ws://localhost:8787/api/ws');
});

test('reducer streams user, thinking, text deltas, tool calls, and turn stats deterministically', () => {
  let state = reducerMod.createEmptyTranscript();

  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:00Z',
    { type: 'message.user', text: '帮我检查一下 README' },
    1,
  );
  assert.equal(state.turns.length, 1);
  assert.equal(state.turns[0].role, 'user');
  assert.equal(state.turns[0].text, '帮我检查一下 README');

  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:01Z',
    { type: 'thinking.delta', text: '先读取 README.md' },
    2,
  );
  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:02Z',
    { type: 'tool.requested', toolId: 'tc1', name: 'Read', input: '{"file_path":"README.md"}' },
    3,
  );
  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:03Z',
    { type: 'tool.result', toolId: 'tc1', output: '# OpenClaude', status: 'completed' },
    4,
  );
  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:04Z',
    { type: 'text.delta', text: '已检查完毕，' },
  );
  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:05Z',
    { type: 'text.delta', text: '结构完整。' },
  );
  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:06Z',
    { type: 'turn.stats', outputTokens: 42, durationMs: 1200 },
    5,
  );
  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r1',
    '2026-12-20T00:00:07Z',
    { type: 'run.status', status: 'completed' },
    6,
  );

  assert.equal(state.turns.length, 2);
  const assistant = state.turns[1];
  assert.equal(assistant.role, 'assistant');
  assert.equal(assistant.thinking, '先读取 README.md');
  assert.equal(assistant.text, '已检查完毕，结构完整。');
  assert.equal(assistant.tools.length, 1);
  assert.equal(assistant.tools[0].status, 'completed');
  assert.equal(assistant.tools[0].output, '# OpenClaude');
  assert.equal(assistant.stats?.outputTokens, 42);
  assert.equal(state.running, false);
  assert.equal(state.lastSequence, 6);
});

test('reducer parses AskUserQuestion approval payloads and clears on approval.resolved', () => {
  let state = reducerMod.createEmptyTranscript();
  const qJson = JSON.stringify({
    questions: [
      {
        header: '主题',
        question: '你喜欢哪种色调？',
        multiSelect: false,
        options: [
          { label: '青蓝', description: '清爽耐看' },
          { label: '深海', description: '夜间护眼' },
        ],
      },
    ],
  });

  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r2',
    '2026-12-20T00:00:59Z',
    {
      type: 'tool.requested',
      toolId: 'tool-q-1',
      name: 'AskUserQuestion',
      input: qJson,
    },
    9,
  );

  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r2',
    '2026-12-20T00:01:00Z',
    {
      type: 'approval.requested',
      approvalId: 'ap-1',
      toolId: 'tool-q-1',
    },
    10,
  );

  assert.ok(state.pendingApproval);
  assert.equal(state.pendingApproval.approvalId, 'ap-1');
  assert.equal(state.pendingApproval.questions?.length, 1);
  assert.equal(state.pendingApproval.questions?.[0].options[0].label, '青蓝');

  state = reducerMod.applyPayloadToTranscript(
    state,
    's1',
    'r2',
    '2026-12-20T00:01:05Z',
    { type: 'approval.resolved', approvalId: 'ap-1', allowed: true },
    11,
  );
  assert.equal(state.pendingApproval, null);
});

test('no hardcoded secrets or credentials exist in app/src', () => {
  const forbidden = ['sk-ant-', 'ghp_', 'gho_', 'PROXY_TOKEN=', '-----BEGIN PRIVATE KEY-----'];
  const srcDir = path.join(rootDir, 'src');
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|json)$/.test(entry.name) && entry.name !== 'privacy.ts') {
        const content = fs.readFileSync(full, 'utf8');
        for (const bad of forbidden) {
          assert.equal(
            content.includes(bad),
            false,
            `Forbidden string "${bad}" found in ${full}`,
          );
        }
      }
    }
  };
  walk(srcDir);
});

test('privacy guard detects and redacts API keys, phones, and hashes PINs deterministically', () => {
  const sample = 'My key is sk-ant-api03-ABCDEF1234567890XYZ and phone 13812345678';
  const matches = privacyMod.scanSensitiveText(sample);
  assert.equal(matches.length, 2);
  const redacted = privacyMod.redactSensitiveText(sample);
  assert.equal(redacted.includes('sk-ant-'), false);
  assert.equal(redacted.includes('13812345678'), false);
  assert.ok(redacted.includes('[REDACTED_API_KEY]'));
  assert.ok(redacted.includes('[REDACTED_PHONE]'));

  const h1 = privacyMod.hashPin('2580');
  const h2 = privacyMod.hashPin('2580');
  const h3 = privacyMod.hashPin('1234');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
});

test('warm paper & warm accent palettes build cleanly for light and dark modes', () => {
  const warmLight = tokensMod.buildPalette(false, 'amber', 'warm');
  assert.equal(warmLight.tone, 'warm');
  assert.equal(warmLight.canvasBg, '#FCF9F3');
  assert.equal(warmLight.accent, '#C2652E');

  const warmDark = tokensMod.buildPalette(true, 'terracotta', 'warm');
  assert.equal(warmDark.tone, 'warm');
  assert.equal(warmDark.isDark, true);
  assert.equal(warmDark.accent, '#E98765');
});
