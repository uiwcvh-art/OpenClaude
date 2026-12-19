import {
  PROTOCOL_VERSION,
  type Effort,
  type HistoryPage,
  type PermissionMode,
  type ServerMessage,
  type ServerResponseMessage,
  type WebLoginState,
} from './types';

export function makeUuid(): string {
  // Pure JS RFC 4122 v4 UUID (works identically in React Native Hermes & Web)
  const hex = '0123456789abcdef';
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  let out = '';
  for (let i = 0; i < 16; i++) {
    out += hex[bytes[i] >> 4] + hex[bytes[i] & 0x0f];
    if (i === 3 || i === 5 || i === 7 || i === 9) out += '-';
  }
  return out;
}

export function normalizeBaseUrl(rawUrl: string): string {
  let u = rawUrl.trim();
  if (!u) return '';
  if (u.startsWith('wss://')) u = 'https://' + u.slice(6);
  if (u.startsWith('ws://')) u = 'http://' + u.slice(5);
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  u = u.replace(/\/ws\/?$/i, '').replace(/\/+$/, '');
  return u;
}

export function toWebSocketUrl(baseUrl: string): string {
  const clean = normalizeBaseUrl(baseUrl);
  const wsBase = clean.startsWith('https://')
    ? 'wss://' + clean.slice(8)
    : 'ws://' + clean.slice(7);
  return `${wsBase}/api/ws`;
}

export type ConnectionPhase = 'disconnected' | 'authenticating' | 'connecting' | 'connected' | 'error';

export interface ClientCallbacks {
  onPhaseChange: (phase: ConnectionPhase, detail?: string) => void;
  onMessage: (message: ServerMessage) => void;
}

interface PendingRequest {
  resolve: (res: ServerResponseMessage) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Native + Web client for cc-desk-tunnel v0.3.30 (Protocol v36).
 */
export class CcdtClient {
  private baseUrl = '';
  private password = '';
  private totpCode?: string;
  private cookieHeader = '';
  private ws: WebSocket | null = null;
  private callbacks: ClientCallbacks;
  private pending = new Map<string, PendingRequest>();
  private historyParts = new Map<string, string>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private activityTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectAttempt = 0;
  private closedManually = false;

  constructor(callbacks: ClientCallbacks) {
    this.callbacks = callbacks;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public getCookieHeader(): string {
    return this.cookieHeader;
  }

  public async checkSession(baseUrl: string, cookieHeader?: string): Promise<WebLoginState> {
    const clean = normalizeBaseUrl(baseUrl);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (cookieHeader) headers.Cookie = cookieHeader;
    const resp = await fetch(`${clean}/api/session`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} checking /api/session`);
    }
    return (await resp.json()) as WebLoginState;
  }

  public async login(baseUrl: string, password: string, totpCode?: string): Promise<WebLoginState> {
    const clean = normalizeBaseUrl(baseUrl);
    const body: { password: string; code?: string } = { password };
    if (totpCode && /^\d{6}$/.test(totpCode.trim())) {
      body.code = totpCode.trim();
    }
    const resp = await fetch(`${clean}/api/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body),
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg = typeof data?.error === 'string' ? data.error : `登录失败 (HTTP ${resp.status})`;
      throw new Error(msg);
    }

    // In React Native / Node, capture Set-Cookie for explicit WS Cookie header
    const setCookie = resp.headers.get('set-cookie');
    if (setCookie) {
      const firstPair = setCookie.split(';')[0]?.trim();
      if (firstPair) this.cookieHeader = firstPair;
    }
    return data as WebLoginState;
  }

  public async connect(config: {
    baseUrl: string;
    password: string;
    totpCode?: string;
    savedCookie?: string;
  }): Promise<void> {
    this.disconnect();
    this.closedManually = false;
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
    this.password = config.password;
    this.totpCode = config.totpCode;
    this.cookieHeader = config.savedCookie ?? '';
    this.reconnectAttempt = 0;

    if (!this.baseUrl) {
      this.callbacks.onPhaseChange('error', '请填写服务端地址');
      return;
    }

    try {
      this.callbacks.onPhaseChange('authenticating', '正在验证服务端会话…');
      let authed = false;
      try {
        const state = await this.checkSession(this.baseUrl, this.cookieHeader || undefined);
        authed = state.authenticated === true;
      } catch {
        authed = false;
      }

      if (!authed) {
        if (!this.password) {
          throw new Error('需要服务凭据才能登录');
        }
        await this.login(this.baseUrl, this.password, this.totpCode);
      }

      this.openSocket();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onPhaseChange('error', msg);
      throw err;
    }
  }

  private openSocket(): void {
    if (this.closedManually) return;
    this.callbacks.onPhaseChange('connecting', '正在建立加密通道…');

    const wsUrl = toWebSocketUrl(this.baseUrl);
    // React Native's WebSocket supports a 3rd options arg with headers (Cookie + Origin).
    // Browser WebSocket ignores/forbids 3rd arg and uses browser cookies automatically.
    const isNativeRN =
      typeof navigator !== 'undefined' && (navigator as { product?: string }).product === 'ReactNative';

    let ws: WebSocket;
    if (isNativeRN && this.cookieHeader) {
      const RNWebSocket = WebSocket as unknown as new (
        url: string,
        protocols?: string | string[],
        options?: { headers?: Record<string, string> },
      ) => WebSocket;
      ws = new RNWebSocket(wsUrl, undefined, {
        headers: {
          Cookie: this.cookieHeader,
          Origin: this.baseUrl,
        },
      });
    } else {
      ws = new WebSocket(wsUrl);
    }

    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempt = 0;
      ws.send(JSON.stringify({ type: 'web.auth', protocolVersion: PROTOCOL_VERSION }));
      this.startActivityKeepalive();
    };

    ws.onmessage = (ev) => {
      if (typeof ev.data !== 'string') return;
      let msg: ServerMessage;
      try {
        msg = JSON.parse(ev.data) as ServerMessage;
      } catch {
        return;
      }
      this.handleServerMessage(msg);
    };

    ws.onerror = () => {
      // onclose will handle retry
    };

    ws.onclose = (ev) => {
      this.stopActivityKeepalive();
      this.rejectAllPending(new Error(`连接已关闭 (${ev.code})`));
      if (this.closedManually) {
        this.callbacks.onPhaseChange('disconnected');
        return;
      }

      if (ev.code === 4001) {
        // Session expired -> attempt silent re-login if we have password and no TOTP blocker
        this.callbacks.onPhaseChange('authenticating', '会话已过期，正在自动续登…');
        if (this.password && !this.totpCode) {
          this.login(this.baseUrl, this.password)
            .then(() => this.openSocket())
            .catch((e) =>
              this.callbacks.onPhaseChange('error', e instanceof Error ? e.message : '自动续登失败'),
            );
          return;
        }
        this.callbacks.onPhaseChange('error', '登录已过期，请在设置中重新连接');
        return;
      }

      this.scheduleReconnect();
    };
  }

  private handleServerMessage(msg: ServerMessage): void {
    if (msg.type === 'ready') {
      this.callbacks.onPhaseChange('connected', `v${msg.version}`);
      this.callbacks.onMessage(msg);
      return;
    }

    if (msg.type === 'session.history.part') {
      const part = msg as {
        type: 'session.history.part';
        requestId: string;
        sessionId: string;
        data: string;
        last: boolean;
      };
      const prev = this.historyParts.get(part.requestId) ?? '';
      const combined = prev + part.data;
      if (!part.last) {
        this.historyParts.set(part.requestId, combined);
        return;
      }
      this.historyParts.delete(part.requestId);
      try {
        const parsed = JSON.parse(combined) as HistoryPage;
        this.callbacks.onMessage({ type: 'session.snapshot', ...parsed });
      } catch {
        // ignore malformed chunk
      }
      return;
    }

    if (msg.type === 'response') {
      const res = msg as ServerResponseMessage;
      const waiter = this.pending.get(res.requestId);
      if (waiter) {
        clearTimeout(waiter.timer);
        this.pending.delete(res.requestId);
        if (res.ok) waiter.resolve(res);
        else waiter.reject(new Error(res.message || res.code || '请求被服务端拒绝'));
      }
    }

    this.callbacks.onMessage(msg);
  }

  private startActivityKeepalive(): void {
    this.stopActivityKeepalive();
    this.activityTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        try {
          this.ws.send(JSON.stringify({ type: 'web.activity' }));
        } catch {
          // ignore
        }
      }
    }, 60_000);
  }

  private stopActivityKeepalive(): void {
    if (this.activityTimer) {
      clearInterval(this.activityTimer);
      this.activityTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.closedManually || this.reconnectTimer) return;
    const delay = Math.min(15_000, 1500 * Math.pow(1.6, this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.callbacks.onPhaseChange('connecting', `网络波动，${Math.round(delay / 1000)}s 后重连…`);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.openSocket();
    }, delay);
  }

  private rejectAllPending(err: Error): void {
    for (const [key, item] of this.pending.entries()) {
      clearTimeout(item.timer);
      item.reject(err);
      this.pending.delete(key);
    }
  }

  public disconnect(): void {
    this.closedManually = true;
    this.stopActivityKeepalive();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.historyParts.clear();
    this.rejectAllPending(new Error('已断开连接'));
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.callbacks.onPhaseChange('disconnected');
  }

  public sendCommand(payload: Record<string, unknown>, timeoutMs = 20_000): Promise<ServerResponseMessage> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('尚未连接到服务端'));
    }
    const requestId = makeUuid();
    const frame = { ...payload, requestId };
    return new Promise<ServerResponseMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        reject(new Error('服务端响应超时'));
      }, timeoutMs);
      this.pending.set(requestId, { resolve, reject, timer });
      this.ws!.send(JSON.stringify(frame));
    });
  }

  // ---- High-level typed commands (Protocol v36) ----

  public createServerSession(title = '新会话'): Promise<ServerResponseMessage> {
    return this.sendCommand({ type: 'server.session.create', title, autoTitle: true });
  }

  public createProjectSession(
    projectPath: string,
    deviceId: string,
    title = '新会话',
  ): Promise<ServerResponseMessage> {
    return this.sendCommand({
      type: 'session.create',
      title,
      autoTitle: true,
      projectPath,
      deviceId,
    });
  }

  public subscribeSession(sessionId: string, afterSequence = 0): Promise<ServerResponseMessage> {
    return this.sendCommand({ type: 'session.subscribe', sessionId, afterSequence });
  }

  public loadEarlierHistory(sessionId: string, beforeSequence: number): Promise<ServerResponseMessage> {
    return this.sendCommand({
      type: 'session.history',
      sessionId,
      beforeSequence,
      afterSequence: 0,
    });
  }

  public sendMessage(sessionId: string, text: string): Promise<ServerResponseMessage> {
    return this.sendCommand({
      type: 'message.send',
      sessionId,
      text,
      scenario: 'chat',
    });
  }

  public queueMessage(sessionId: string, text: string): Promise<ServerResponseMessage> {
    return this.sendCommand({
      type: 'queue.add',
      sessionId,
      itemId: makeUuid(),
      text,
      scenario: 'chat',
    });
  }

  public cancelRun(sessionId: string): Promise<ServerResponseMessage> {
    return this.sendCommand({ type: 'run.cancel', sessionId });
  }

  public configureSession(
    sessionId: string,
    opts: { permissionMode: PermissionMode; model?: string | null; effort?: Effort | null },
  ): Promise<ServerResponseMessage> {
    return this.sendCommand({
      type: 'session.configure',
      sessionId,
      permissionMode: opts.permissionMode,
      ...(opts.model !== undefined ? { model: opts.model } : {}),
      ...(opts.effort !== undefined ? { effort: opts.effort } : {}),
    });
  }

  public replyApproval(params: {
    sessionId: string;
    runId: string;
    approvalId: string;
    allowed: boolean;
    answers?: Record<string, string>;
  }): Promise<ServerResponseMessage> {
    return this.sendCommand({
      type: 'approval.reply',
      sessionId: params.sessionId,
      runId: params.runId,
      approvalId: params.approvalId,
      allowed: params.allowed,
      ...(params.answers ? { answers: params.answers } : {}),
    });
  }

  public renameSession(sessionId: string, title: string): Promise<ServerResponseMessage> {
    return this.sendCommand({ type: 'session.rename', sessionId, title });
  }

  public deleteSession(sessionId: string): Promise<ServerResponseMessage> {
    return this.sendCommand({ type: 'session.delete', sessionId });
  }

  public compactSession(sessionId: string): Promise<ServerResponseMessage> {
    return this.sendCommand({ type: 'session.compact', sessionId });
  }

  public refreshAccount(): Promise<ServerResponseMessage> {
    return this.sendCommand({ type: 'account.status' });
  }
}
