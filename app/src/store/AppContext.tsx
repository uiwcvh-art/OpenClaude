import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform, useColorScheme } from 'react-native';
import { CcdtClient, makeUuid, normalizeBaseUrl, type ConnectionPhase } from '../protocol/client';
import { applyPayloadToTranscript, createEmptyTranscript, reduceEvents } from '../protocol/reducer';
import type {
  AccountQuota,
  AccountState,
  Effort,
  MessageQueue,
  ModelInfo,
  OnlineDevice,
  PermissionMode,
  Project,
  ServerMessage,
  Session,
  SessionTranscriptState,
} from '../protocol/types';
import {
  buildPalette,
  type AccentPresetKey,
  type SurfaceTone,
  type ThemeMode,
  type ThemePalette,
} from '../theme/tokens';
import {
  DEFAULT_MODELS,
  DEMO_ACCOUNT,
  DEMO_DEVICES,
  DEMO_PROJECTS,
  DEMO_QUOTA,
  DEMO_SESSIONS,
  DEMO_TRANSCRIPTS,
} from './demoData';
import { storageDelete, storageGet, storageSet } from './storage';

export type MainTab = 'chats' | 'projects' | 'code' | 'artifacts';
export type ViewMode = 'everyday' | 'engineering';

export interface ServerProfile {
  id: string;
  name: string;
  url: string;
  token: string;
}

export interface UserPreferences {
  themeMode: ThemeMode;
  surfaceTone: SurfaceTone;
  accentPreset: AccentPresetKey;
  motionEnabled: boolean;
  privacyAutoShield: boolean;
  privacyPiiGuard: boolean;
  privacyPinHash: string | null;
  useSerifFont: boolean;
  fontScale: number;
  viewMode: ViewMode;
  customPromptPrefix: string;
  applyCustomPrefix: boolean;
  quickPrompts: string[];
  pinnedSessionIds: string[];
  defaultModel: string | null;
  defaultEffort: Effort | null;
  defaultPermissionMode: PermissionMode;
}

const DEFAULT_PREFS: UserPreferences = {
  themeMode: 'light',
  surfaceTone: 'warm',
  accentPreset: 'cyan',
  motionEnabled: true,
  privacyAutoShield: true,
  privacyPiiGuard: true,
  privacyPinHash: null,
  useSerifFont: true,
  fontScale: 1.0,
  viewMode: 'everyday',
  customPromptPrefix: '',
  applyCustomPrefix: false,
  quickPrompts: [
    '帮我整理今天的待办和优先级',
    '用通俗的话解释这个概念',
    '帮我润色一段更自然的回复',
    '检查我电脑项目里的最新改动',
  ],
  pinnedSessionIds: ['demo-session-welcome'],
  defaultModel: 'opus',
  defaultEffort: 'high',
  defaultPermissionMode: 'auto',
};

const PREFS_KEY = 'openclaude_prefs_v1';
const PROFILES_KEY = 'openclaude_servers_v1';
const COOKIE_KEY = 'openclaude_cookie_v1';

export interface AppContextValue {
  // Theme
  palette: ThemePalette;
  prefs: UserPreferences;
  updatePrefs: (patch: Partial<UserPreferences>) => void;

  // Navigation
  activeTab: MainTab;
  setActiveTab: (tab: MainTab) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;

  // Connection & Server
  isDemoMode: boolean;
  connectionPhase: ConnectionPhase;
  connectionDetail?: string;
  serviceVersion?: string;
  serverProfiles: ServerProfile[];
  activeServerId: string | null;
  connectToServer: (params: {
    name?: string;
    url: string;
    token: string;
    totpCode?: string;
    saveProfile?: boolean;
  }) => Promise<void>;
  disconnectServer: () => void;
  removeServerProfile: (id: string) => void;

  // Workspace Data
  sessions: Session[];
  projects: Project[];
  devices: OnlineDevice[];
  account: AccountState | null;
  quota: AccountQuota | null;
  activeSessionId: string | null;
  activeSession: Session | null;
  activeTranscript: SessionTranscriptState;
  activeQueue: MessageQueue | null;
  availableModels: ModelInfo[];

  // Privacy & Security
  isPrivacyLocked: boolean;
  incognitoMode: boolean;
  setIncognitoMode: (v: boolean) => void;
  lockPrivacyNow: () => void;
  unlockPrivacyNow: () => void;
  wipeLocalData: () => Promise<void>;

  // Actions
  selectSession: (sessionId: string) => void;
  startNewChat: () => void;
  createProjectSession: (project: Project) => Promise<void>;
  sendPrompt: (text: string, attachments?: { name: string; kind: 'image' | 'file'; uri?: string }[]) => Promise<void>;
  queuePrompt: (text: string) => Promise<void>;
  cancelActiveRun: () => Promise<void>;
  replyApproval: (allowed: boolean, answers?: Record<string, string>) => Promise<void>;
  configureActiveSession: (opts: {
    model?: string | null;
    effort?: Effort | null;
    permissionMode?: PermissionMode;
  }) => Promise<void>;
  renameSession: (sessionId: string, title: string) => Promise<void>;
  deleteSession: (sessionId: string) => Promise<void>;
  compactActiveSession: () => Promise<void>;
  togglePinSession: (sessionId: string) => void;
  loadEarlierMessages: () => Promise<void>;
  exportActiveChatMarkdown: () => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();

  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [serverProfiles, setServerProfiles] = useState<ServerProfile[]>([]);
  const [activeServerId, setActiveServerId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<MainTab>('chats');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isPrivacyLocked, setIsPrivacyLocked] = useState(false);
  const [incognitoMode, setIncognitoMode] = useState(false);

  const [connectionPhase, setConnectionPhase] = useState<ConnectionPhase>('disconnected');
  const [connectionDetail, setConnectionDetail] = useState<string | undefined>(undefined);
  const [serviceVersion, setServiceVersion] = useState<string | undefined>(undefined);

  const [isDemoMode, setIsDemoMode] = useState(true);
  const [sessions, setSessions] = useState<Session[]>(DEMO_SESSIONS);
  const [projects, setProjects] = useState<Project[]>(DEMO_PROJECTS);
  const [devices, setDevices] = useState<OnlineDevice[]>(DEMO_DEVICES);
  const [account, setAccount] = useState<AccountState | null>(DEMO_ACCOUNT);
  const [quota, setQuota] = useState<AccountQuota | null>(DEMO_QUOTA);

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<Record<string, SessionTranscriptState>>(DEMO_TRANSCRIPTS);
  const [queues, setQueues] = useState<Record<string, MessageQueue>>({});

  const clientRef = useRef<CcdtClient | null>(null);
  const activeSessionIdRef = useRef<string | null>(activeSessionId);
  activeSessionIdRef.current = activeSessionId;

  const isDark = useMemo(() => {
    if (prefs.themeMode === 'system') return systemScheme === 'dark';
    return prefs.themeMode === 'dark';
  }, [prefs.themeMode, systemScheme]);

  const palette = useMemo(
    () => buildPalette(isDark, prefs.accentPreset, prefs.surfaceTone),
    [isDark, prefs.accentPreset, prefs.surfaceTone],
  );

  const handleServerMessage = useCallback((msg: ServerMessage) => {
    switch (msg.type) {
      case 'ready': {
        setIsDemoMode(false);
        setServiceVersion(msg.version);
        setSessions(msg.sessions ?? []);
        setProjects(msg.projects ?? []);
        if (msg.quota) setQuota(msg.quota);
        setTranscripts({});
        setQueues({});
        // Request account status once connected
        clientRef.current?.refreshAccount().catch(() => {});
        // Persist cookie if native
        const cookie = clientRef.current?.getCookieHeader();
        if (cookie) void storageSet(COOKIE_KEY, cookie);
        break;
      }

      case 'devices': {
        if (Array.isArray(msg.devices)) setDevices(msg.devices);
        break;
      }

      case 'projects': {
        if (Array.isArray(msg.projects)) setProjects(msg.projects);
        break;
      }

      case 'quota': {
        setQuota(msg as AccountQuota);
        break;
      }

      case 'account.state': {
        setAccount(msg as AccountState);
        break;
      }

      case 'session.updated': {
        const updated = msg.session;
        setSessions((prev) => {
          const idx = prev.findIndex((s) => s.id === updated.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = updated;
            return copy.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
          }
          return [updated, ...prev];
        });
        break;
      }

      case 'session.deleted': {
        const deletedId = msg.sessionId;
        setSessions((prev) => prev.filter((s) => s.id !== deletedId));
        setTranscripts((prev) => {
          const next = { ...prev };
          delete next[deletedId];
          return next;
        });
        if (activeSessionIdRef.current === deletedId) {
          setActiveSessionId(null);
        }
        break;
      }

      case 'session.queue': {
        setQueues((prev) => ({ ...prev, [msg.sessionId]: msg.queue }));
        break;
      }

      case 'session.snapshot': {
        const sid = msg.session.id;
        setSessions((prev) => {
          const idx = prev.findIndex((s) => s.id === sid);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = msg.session;
            return copy;
          }
          return [msg.session, ...prev];
        });
        setTranscripts((prev) => {
          const current = prev[sid] ?? createEmptyTranscript();
          if (msg.mode === 'replace' || msg.reset) {
            const reduced = reduceEvents(msg.events, {
              ...createEmptyTranscript(),
              models: current.models,
            });
            return {
              ...prev,
              [sid]: {
                ...reduced,
                firstSequence: msg.firstSequence,
                lastSequence: msg.lastSequence,
                hasEarlier: msg.hasEarlier,
                running: Boolean(msg.session.activeRun),
              },
            };
          }
          if (msg.mode === 'prepend') {
            const older = reduceEvents(msg.events, createEmptyTranscript());
            return {
              ...prev,
              [sid]: {
                ...current,
                turns: [...older.turns, ...current.turns],
                firstSequence: msg.firstSequence,
                hasEarlier: msg.hasEarlier,
              },
            };
          }
          // append
          const merged = reduceEvents(msg.events, current);
          return {
            ...prev,
            [sid]: {
              ...merged,
              lastSequence: Math.max(current.lastSequence, msg.lastSequence),
              running: Boolean(msg.session.activeRun) || merged.running,
            },
          };
        });
        break;
      }

      case 'session.event': {
        const ev = msg.event;
        setTranscripts((prev) => {
          const current = prev[ev.sessionId] ?? createEmptyTranscript();
          return {
            ...prev,
            [ev.sessionId]: applyPayloadToTranscript(
              current,
              ev.sessionId,
              ev.runId,
              ev.createdAt,
              ev.payload,
              ev.sequence,
            ),
          };
        });
        break;
      }

      case 'session.fragment': {
        setTranscripts((prev) => {
          const current = prev[msg.sessionId] ?? createEmptyTranscript();
          return {
            ...prev,
            [msg.sessionId]: applyPayloadToTranscript(
              current,
              msg.sessionId,
              msg.runId,
              new Date().toISOString(),
              msg.payload,
            ),
          };
        });
        break;
      }

      default:
        break;
    }
  }, []);

  // Initialize protocol client once
  useEffect(() => {
    const client = new CcdtClient({
      onPhaseChange: (phase, detail) => {
        setConnectionPhase(phase);
        setConnectionDetail(detail);
      },
      onMessage: handleServerMessage,
    });
    clientRef.current = client;
    return () => {
      client.disconnect();
    };
  }, [handleServerMessage]);

  // Hydrate persisted preferences and server profiles on mount
  useEffect(() => {
    (async () => {
      const savedPrefs = await storageGet(PREFS_KEY);
      if (savedPrefs) {
        try {
          setPrefs((prev) => ({ ...prev, ...JSON.parse(savedPrefs) }));
        } catch {
          // ignore
        }
      }
      const savedProfiles = await storageGet(PROFILES_KEY);
      if (savedProfiles) {
        try {
          const parsed = JSON.parse(savedProfiles) as { profiles?: ServerProfile[]; activeId?: string | null };
          if (Array.isArray(parsed.profiles)) setServerProfiles(parsed.profiles);
          if (parsed.activeId) setActiveServerId(parsed.activeId);
        } catch {
          // ignore
        }
      }
    })();
  }, []);

  // Re-subscribe when returning to foreground on mobile & trigger auto privacy shield
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if ((nextState === 'background' || nextState === 'inactive') && prefs.privacyAutoShield) {
        setIsPrivacyLocked(true);
      }
      if (nextState === 'active' && !isDemoMode && activeSessionIdRef.current) {
        const sid = activeSessionIdRef.current;
        const seq = transcripts[sid]?.lastSequence ?? 0;
        clientRef.current?.subscribeSession(sid, seq).catch(() => {});
      }
    });
    return () => sub.remove();
  }, [isDemoMode, prefs.privacyAutoShield, transcripts]);

  // Web tab visibility auto privacy shield
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onVis = () => {
      if (document.hidden && prefs.privacyAutoShield) {
        setIsPrivacyLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [prefs.privacyAutoShield]);

  const lockPrivacyNow = useCallback(() => setIsPrivacyLocked(true), []);
  const unlockPrivacyNow = useCallback(() => setIsPrivacyLocked(false), []);

  const wipeLocalData = useCallback(async () => {
    clientRef.current?.disconnect();
    await Promise.all([
      storageDelete(PREFS_KEY),
      storageDelete(PROFILES_KEY),
      storageDelete(COOKIE_KEY),
    ]);
    setPrefs(DEFAULT_PREFS);
    setServerProfiles([]);
    setActiveServerId(null);
    setIsDemoMode(true);
    setSessions(DEMO_SESSIONS);
    setProjects(DEMO_PROJECTS);
    setDevices(DEMO_DEVICES);
    setAccount(DEMO_ACCOUNT);
    setQuota(DEMO_QUOTA);
    setTranscripts(DEMO_TRANSCRIPTS);
    setActiveSessionId(null);
    setIncognitoMode(false);
    setIsPrivacyLocked(false);
    setServiceVersion(undefined);
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      void storageSet(PREFS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const connectToServer = useCallback(
    async (params: { name?: string; url: string; token: string; totpCode?: string; saveProfile?: boolean }) => {
      const cleanUrl = normalizeBaseUrl(params.url);
      const savedCookie = (await storageGet(COOKIE_KEY)) ?? undefined;
      await clientRef.current?.connect({
        baseUrl: cleanUrl,
        password: params.token,
        totpCode: params.totpCode,
        savedCookie,
      });

      if (params.saveProfile !== false) {
        setServerProfiles((prev) => {
          const existing = prev.find((p) => normalizeBaseUrl(p.url) === cleanUrl);
          const profileId = existing?.id ?? makeUuid();
          const profile: ServerProfile = {
            id: profileId,
            name: params.name?.trim() || cleanUrl.replace(/^https?:\/\//, ''),
            url: cleanUrl,
            token: params.token,
          };
          const next = existing ? prev.map((p) => (p.id === profileId ? profile : p)) : [profile, ...prev];
          setActiveServerId(profileId);
          void storageSet(PROFILES_KEY, JSON.stringify({ profiles: next, activeId: profileId }));
          return next;
        });
      }
    },
    [],
  );

  const disconnectServer = useCallback(() => {
    clientRef.current?.disconnect();
    setIsDemoMode(true);
    setSessions(DEMO_SESSIONS);
    setProjects(DEMO_PROJECTS);
    setDevices(DEMO_DEVICES);
    setAccount(DEMO_ACCOUNT);
    setQuota(DEMO_QUOTA);
    setTranscripts(DEMO_TRANSCRIPTS);
    setActiveSessionId(null);
    setServiceVersion(undefined);
  }, []);

  const removeServerProfile = useCallback((id: string) => {
    setServerProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      void storageSet(PROFILES_KEY, JSON.stringify({ profiles: next, activeId: null }));
      return next;
    });
  }, []);

  const selectSession = useCallback(
    (sessionId: string) => {
      setActiveSessionId(sessionId);
      setActiveTab('chats');
      setDrawerOpen(false);
      if (!isDemoMode) {
        const lastSeq = transcripts[sessionId]?.lastSequence ?? 0;
        clientRef.current?.subscribeSession(sessionId, lastSeq).catch(() => {});
      }
    },
    [isDemoMode, transcripts],
  );

  const startNewChat = useCallback(() => {
    setActiveSessionId(null);
    setActiveTab('chats');
    setDrawerOpen(false);
  }, []);

  const createProjectSession = useCallback(
    async (project: Project) => {
      if (isDemoMode) {
        const id = `demo-${Date.now()}`;
        const now = new Date().toISOString();
        const session: Session = {
          id,
          title: `${project.name || '项目'} 新会话`,
          projectPath: project.path,
          device: project.device,
          permissionMode: prefs.defaultPermissionMode,
          model: prefs.defaultModel,
          effort: prefs.defaultEffort,
          createdAt: now,
          updatedAt: now,
        };
        setSessions((prev) => [session, ...prev]);
        setTranscripts((prev) => ({ ...prev, [id]: { ...createEmptyTranscript(), models: DEFAULT_MODELS } }));
        setActiveSessionId(id);
        setActiveTab('chats');
        return;
      }

      const res = await clientRef.current?.createProjectSession(
        project.path,
        project.device.id,
        `${project.name || '项目'} 新会话`,
      );
      if (res?.sessionId) {
        setActiveSessionId(res.sessionId);
        setActiveTab('chats');
        await clientRef.current?.subscribeSession(res.sessionId, 0);
      }
    },
    [isDemoMode, prefs.defaultEffort, prefs.defaultModel, prefs.defaultPermissionMode],
  );

  const sendPrompt = useCallback(
    async (rawText: string, attachments?: { name: string; kind: 'image' | 'file'; uri?: string }[]) => {
      const trimmed = rawText.trim();
      if (!trimmed && (!attachments || attachments.length === 0)) return;

      const attachmentNote =
        attachments && attachments.length > 0
          ? `[附件: ${attachments.map((a) => a.name).join(', ')}]\n\n`
          : '';
      const prefix =
        prefs.applyCustomPrefix && prefs.customPromptPrefix.trim()
          ? `${prefs.customPromptPrefix.trim()}\n\n`
          : '';
      const fullText = `${prefix}${attachmentNote}${trimmed}`;

      if (isDemoMode) {
        let sid = activeSessionId;
        const now = new Date().toISOString();
        if (!sid) {
          sid = `demo-${Date.now()}`;
          const newSession: Session = {
            id: sid,
            title: trimmed.slice(0, 24) || '新对话',
            projectPath: '/data/workspace',
            device: DEMO_DEVICES[1],
            permissionMode: prefs.defaultPermissionMode,
            model: prefs.defaultModel,
            effort: prefs.defaultEffort,
            createdAt: now,
            updatedAt: now,
          };
          setSessions((prev) => [newSession, ...prev]);
          setActiveSessionId(sid);
        }

        const userTurnId = `demo-u-${Date.now()}`;
        const assistantTurnId = `demo-a-${Date.now() + 1}`;
        setTranscripts((prev) => {
          const base = prev[sid!] ?? { ...createEmptyTranscript(), models: DEFAULT_MODELS };
          return {
            ...prev,
            [sid!]: {
              ...base,
              running: true,
              turns: [
                ...base.turns,
                {
                  id: userTurnId,
                  role: 'user',
                  text: trimmed || '(已发送附件)',
                  tools: [],
                  createdAt: now,
                  attachments,
                },
                {
                  id: assistantTurnId,
                  role: 'assistant',
                  thinking: '当前处于离线演示模式，正在模拟流式输出与青蓝卡片渲染效果…',
                  text: '',
                  tools: [],
                  createdAt: now,
                },
              ],
            },
          };
        });

        const demoReply = `收到你的消息：「${trimmed.slice(0, 40)}」\n\n当前 **OpenClaude** 正运行在本地预览模式。点左上角菜单 → **设置 → 连接服务端**，填入你的 \`cc-desk-tunnel\` 地址与凭据后，这里就会直接联通你云端的 Claude Code（完整支持流式输出、模型/推理强度切换、单手审批卡片与家里电脑项目）。`;
        let cursor = 0;
        const step = () => {
          cursor = Math.min(demoReply.length, cursor + 14);
          const slice = demoReply.slice(0, cursor);
          const done = cursor >= demoReply.length;
          setTranscripts((prev) => {
            const cur = prev[sid!];
            if (!cur) return prev;
            return {
              ...prev,
              [sid!]: {
                ...cur,
                running: !done,
                turns: cur.turns.map((t) =>
                  t.id === assistantTurnId
                    ? { ...t, text: slice, stats: done ? { outputTokens: 128, durationMs: 920 } : undefined }
                    : t,
                ),
              },
            };
          });
          if (!done) setTimeout(step, 35);
        };
        setTimeout(step, 260);
        return;
      }

      // Live cc-desk-tunnel mode
      let sid = activeSessionId;
      if (!sid) {
        const res = await clientRef.current?.createServerSession(trimmed.slice(0, 32) || '新会话');
        if (!res?.sessionId) throw new Error('未能创建新会话');
        sid = res.sessionId;
        setActiveSessionId(sid);
        await clientRef.current?.subscribeSession(sid, 0);
        if (prefs.defaultModel || prefs.defaultEffort) {
          await clientRef.current
            ?.configureSession(sid, {
              permissionMode: prefs.defaultPermissionMode,
              model: prefs.defaultModel,
              effort: prefs.defaultEffort,
            })
            .catch(() => {});
        }
      }
      await clientRef.current?.sendMessage(sid, fullText);
    },
    [
      activeSessionId,
      isDemoMode,
      prefs.applyCustomPrefix,
      prefs.customPromptPrefix,
      prefs.defaultEffort,
      prefs.defaultModel,
      prefs.defaultPermissionMode,
    ],
  );

  const queuePrompt = useCallback(
    async (text: string) => {
      if (!activeSessionId || !text.trim() || isDemoMode) return;
      await clientRef.current?.queueMessage(activeSessionId, text.trim());
    },
    [activeSessionId, isDemoMode],
  );

  const cancelActiveRun = useCallback(async () => {
    if (!activeSessionId) return;
    if (isDemoMode) {
      setTranscripts((prev) => {
        const cur = prev[activeSessionId];
        if (!cur) return prev;
        return { ...prev, [activeSessionId]: { ...cur, running: false } };
      });
      return;
    }
    await clientRef.current?.cancelRun(activeSessionId);
  }, [activeSessionId, isDemoMode]);

  const replyApproval = useCallback(
    async (allowed: boolean, answers?: Record<string, string>) => {
      if (!activeSessionId) return;
      const pending = transcripts[activeSessionId]?.pendingApproval;
      if (!pending) return;
      if (isDemoMode) {
        setTranscripts((prev) => {
          const cur = prev[activeSessionId];
          if (!cur) return prev;
          return { ...prev, [activeSessionId]: { ...cur, pendingApproval: null } };
        });
        return;
      }
      await clientRef.current?.replyApproval({
        sessionId: pending.sessionId,
        runId: pending.runId,
        approvalId: pending.approvalId,
        allowed,
        answers,
      });
    },
    [activeSessionId, isDemoMode, transcripts],
  );

  const configureActiveSession = useCallback(
    async (opts: { model?: string | null; effort?: Effort | null; permissionMode?: PermissionMode }) => {
      // Update defaults when on blank new-chat screen
      if (!activeSessionId) {
        updatePrefs({
          ...(opts.model !== undefined ? { defaultModel: opts.model } : {}),
          ...(opts.effort !== undefined ? { defaultEffort: opts.effort } : {}),
          ...(opts.permissionMode !== undefined ? { defaultPermissionMode: opts.permissionMode } : {}),
        });
        return;
      }

      const session = sessions.find((s) => s.id === activeSessionId);
      const nextPermission = opts.permissionMode ?? session?.permissionMode ?? 'auto';
      const nextModel = opts.model !== undefined ? opts.model : session?.model ?? null;
      const nextEffort = opts.effort !== undefined ? opts.effort : session?.effort ?? null;

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? { ...s, permissionMode: nextPermission, model: nextModel, effort: nextEffort }
            : s,
        ),
      );

      if (!isDemoMode) {
        await clientRef.current?.configureSession(activeSessionId, {
          permissionMode: nextPermission,
          model: nextModel,
          effort: nextEffort,
        });
      }
    },
    [activeSessionId, isDemoMode, sessions, updatePrefs],
  );

  const renameSession = useCallback(
    async (sessionId: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? { ...s, title: clean } : s)));
      if (!isDemoMode) {
        await clientRef.current?.renameSession(sessionId, clean);
      }
    },
    [isDemoMode],
  );

  const deleteSession = useCallback(
    async (sessionId: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) setActiveSessionId(null);
      if (!isDemoMode) {
        await clientRef.current?.deleteSession(sessionId);
      }
    },
    [activeSessionId, isDemoMode],
  );

  const compactActiveSession = useCallback(async () => {
    if (!activeSessionId || isDemoMode) return;
    await clientRef.current?.compactSession(activeSessionId);
  }, [activeSessionId, isDemoMode]);

  const togglePinSession = useCallback(
    (sessionId: string) => {
      const exists = prefs.pinnedSessionIds.includes(sessionId);
      const next = exists
        ? prefs.pinnedSessionIds.filter((id) => id !== sessionId)
        : [sessionId, ...prefs.pinnedSessionIds];
      updatePrefs({ pinnedSessionIds: next });
    },
    [prefs.pinnedSessionIds, updatePrefs],
  );

  const loadEarlierMessages = useCallback(async () => {
    if (!activeSessionId || isDemoMode) return;
    const t = transcripts[activeSessionId];
    if (!t || !t.hasEarlier || t.firstSequence <= 1) return;
    await clientRef.current?.loadEarlierHistory(activeSessionId, t.firstSequence);
  }, [activeSessionId, isDemoMode, transcripts]);

  const activeSession = useMemo(
    () => (activeSessionId ? sessions.find((s) => s.id === activeSessionId) ?? null : null),
    [activeSessionId, sessions],
  );

  const activeTranscript = useMemo(() => {
    if (!activeSessionId) return createEmptyTranscript();
    return transcripts[activeSessionId] ?? createEmptyTranscript();
  }, [activeSessionId, transcripts]);

  const activeQueue = useMemo(
    () => (activeSessionId ? queues[activeSessionId] ?? null : null),
    [activeSessionId, queues],
  );

  const availableModels = useMemo(() => {
    if (activeTranscript.models.length > 0) return activeTranscript.models;
    for (const tr of Object.values(transcripts)) {
      if (tr.models.length > 0) return tr.models;
    }
    return DEFAULT_MODELS;
  }, [activeTranscript.models, transcripts]);

  const exportActiveChatMarkdown = useCallback(() => {
    const title = activeSession?.title ?? 'OpenClaude 对话';
    const lines = [`# ${title}\n`];
    for (const turn of activeTranscript.turns) {
      lines.push(turn.role === 'user' ? '## 我\n' : '## OpenClaude\n');
      if (turn.thinking) {
        lines.push(`> 思考摘要：${turn.thinking.slice(0, 300)}\n`);
      }
      lines.push(`${turn.text}\n`);
    }
    return lines.join('\n');
  }, [activeSession?.title, activeTranscript.turns]);

  const value: AppContextValue = {
    palette,
    prefs,
    updatePrefs,
    activeTab,
    setActiveTab,
    drawerOpen,
    setDrawerOpen,
    settingsOpen,
    setSettingsOpen,
    isDemoMode,
    connectionPhase,
    connectionDetail,
    serviceVersion,
    serverProfiles,
    activeServerId,
    connectToServer,
    disconnectServer,
    removeServerProfile,
    sessions,
    projects,
    devices,
    account,
    quota,
    activeSessionId,
    activeSession,
    activeTranscript,
    activeQueue,
    availableModels,
    selectSession,
    startNewChat,
    createProjectSession,
    sendPrompt,
    queuePrompt,
    cancelActiveRun,
    replyApproval,
    configureActiveSession,
    renameSession,
    deleteSession,
    compactActiveSession,
    togglePinSession,
    loadEarlierMessages,
    exportActiveChatMarkdown,
    isPrivacyLocked,
    incognitoMode,
    setIncognitoMode,
    lockPrivacyNow,
    unlockPrivacyNow,
    wipeLocalData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
