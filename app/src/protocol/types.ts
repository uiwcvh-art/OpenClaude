/**
 * Contract-first TypeScript definitions matching cc-desk-tunnel v0.3.30 (Protocol v36).
 * Strictly derived from packages/protocol/src/index.ts & web.ts.
 */

export const PROTOCOL_VERSION = 36;

export type PermissionMode = 'auto' | 'acceptEdits' | 'default' | 'plan' | 'bypassPermissions';
export type PlanMode = 'auto' | 'acceptEdits' | 'default';
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';
export type RunStatus = 'queued' | 'running' | 'awaiting_approval' | 'completed' | 'cancelled' | 'failed';
export type WaitingKind = 'approval' | 'question' | 'background';
export type DevicePlatform = 'win32' | 'darwin' | 'linux';
export type DeviceShell = 'pwsh' | 'bash' | 'zsh';

export interface Device {
  id: string;
  name: string;
  platform?: DevicePlatform;
}

export interface DeviceMcpSummary {
  name: string;
  ccName?: string;
  transport: 'stdio' | 'http' | 'sse';
  state: 'idle' | 'connecting' | 'ready' | 'error';
  tools?: number;
  error?: string;
}

export interface BgServiceSummary {
  id: string;
  name: string;
  command: string;
  state: string;
  pid?: number;
}

export interface OnlineDevice extends Device {
  ready: boolean;
  server?: true;
  shells?: DeviceShell[];
  shell?: DeviceShell;
  mcps?: DeviceMcpSummary[];
  bg?: BgServiceSummary[];
}

export interface Project {
  device: Device;
  path: string;
  name?: string;
  pinned?: boolean;
  updatedAt?: string;
}

export interface ModelInfo {
  value: string;
  displayName?: string;
  description?: string;
  resolvedModel?: string;
  supportedEffortLevels?: Effort[];
}

export interface RateLimitWindow {
  name?: string;
  utilization?: number;
  resetsAt?: string | null;
}

export interface AccountQuota {
  windows?: RateLimitWindow[];
  fiveHour?: { utilization: number; resetsAt?: string | null };
  sevenDay?: { utilization: number; resetsAt?: string | null };
  measuredAt?: string;
  [key: string]: unknown;
}

export interface AccountState {
  loggedIn: boolean;
  use?: 'subscription' | 'api-key';
  authMethod?: string;
  email?: string;
  organization?: string;
  subscriptionType?: string;
  loginExpiresAt?: string;
}

export interface ServiceIdentity {
  name?: string;
  color?: string;
  icon?: string;
}

export interface ActiveRunSummary {
  runId: string;
  status: RunStatus;
  waiting?: WaitingKind;
  surface?: 'sdk' | 'terminal';
}

export interface Session {
  id: string;
  title: string;
  autoTitle?: boolean;
  projectPath: string;
  device?: Device;
  permissionMode: PermissionMode;
  modeBeforePlan?: PlanMode;
  model: string | null;
  effort: Effort | null;
  muted?: boolean;
  queued?: { count: number; paused: boolean };
  createdAt: string;
  updatedAt: string;
  activeRun?: ActiveRunSummary | null;
}

export interface QueueItem {
  id: string;
  text?: string;
  compact?: boolean;
  createdAt?: string;
}

export interface MessageQueue {
  items: QueueItem[];
  paused: boolean;
}

export interface AskUserQuestionOption {
  label: string;
  description?: string;
}

export interface AskUserQuestionItem {
  question: string;
  header?: string;
  multiSelect?: boolean;
  options: AskUserQuestionOption[];
}

export interface EventPayload {
  type: string;
  [key: string]: unknown;
}

export interface SessionEvent {
  sessionId: string;
  runId: string;
  sequence: number;
  createdAt: string;
  payload: EventPayload;
}

export interface HistoryPage {
  requestId: string;
  session: Session;
  events: SessionEvent[];
  mode: 'replace' | 'prepend' | 'append';
  firstSequence: number;
  lastSequence: number;
  hasEarlier: boolean;
  reset?: true;
}

export interface WebSession {
  id: string;
  name: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
}

export interface WebLoginState {
  authenticated: boolean;
  session?: WebSession;
  totpEnabled: boolean;
  selfSigned: boolean;
  url?: string;
}

export interface ReadyMessage {
  type: 'ready';
  protocolVersion: number;
  connectionId: string;
  adapter: 'simulation' | 'claude-code';
  model?: string;
  version: string;
  sessions: Session[];
  projects: Project[];
  historyId?: string;
  serverDeviceId: string;
  browser?: { sessionId: string; serverDeviceId: string; selfSigned: boolean };
  quota?: AccountQuota;
  identity?: ServiceIdentity;
}

export interface ServerResponseMessage {
  type: 'response';
  requestId: string;
  ok: boolean;
  sessionId?: string;
  code?: string;
  message?: string;
}

export type ServerMessage =
  | ReadyMessage
  | ServerResponseMessage
  | ({ type: 'session.snapshot' } & HistoryPage)
  | { type: 'session.history.part'; requestId: string; sessionId: string; data: string; last: boolean }
  | { type: 'session.updated'; session: Session }
  | { type: 'session.deleted'; sessionId: string }
  | { type: 'session.queue'; sessionId: string; queue: MessageQueue }
  | { type: 'session.event'; event: SessionEvent }
  | { type: 'session.fragment'; sessionId: string; runId: string; payload: EventPayload }
  | { type: 'devices'; devices: OnlineDevice[] }
  | { type: 'projects'; projects: Project[] }
  | ({ type: 'quota' } & AccountQuota)
  | ({ type: 'account.state' } & AccountState)
  | { type: 'identity.state'; identity: ServiceIdentity | null }
  | { type: 'connection.error'; code: string; message: string; service?: string }
  | { type: '__unknown__'; [key: string]: unknown };

// ---- Client-side UI View Models ----

export interface ToolCallItem {
  id: string;
  name: string;
  input: string;
  output?: string;
  status: 'running' | 'approval' | 'completed' | 'failed' | 'denied' | 'cancelled';
  target?: string;
  startedAt: string;
  endedAt?: string;
}

export interface PendingApproval {
  approvalId: string;
  toolId: string;
  runId: string;
  sessionId: string;
  toolName: string;
  inputRaw: string;
  kind: 'approval' | 'question' | 'plan';
  questions?: AskUserQuestionItem[];
  reason?: string;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant' | 'system';
  text: string;
  thinking?: string;
  tools: ToolCallItem[];
  createdAt: string;
  runId?: string;
  attachments?: { name: string; kind: 'image' | 'file'; uri?: string }[];
  stats?: {
    inputTokens?: number;
    outputTokens?: number;
    costUsd?: number;
    durationMs?: number;
  };
}

export interface SessionTranscriptState {
  turns: ChatTurn[];
  models: ModelInfo[];
  contextPercent?: number;
  contextUsed?: number;
  contextWindow?: number;
  pendingApproval: PendingApproval | null;
  lastSequence: number;
  firstSequence: number;
  hasEarlier: boolean;
  running: boolean;
  error?: string;
}
