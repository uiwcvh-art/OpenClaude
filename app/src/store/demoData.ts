import type {
  AccountQuota,
  AccountState,
  ModelInfo,
  OnlineDevice,
  Project,
  Session,
  SessionTranscriptState,
} from '../protocol/types';

export const DEFAULT_MODELS: ModelInfo[] = [
  {
    value: 'default',
    displayName: 'Default',
    description: '跟随服务端推荐模型',
    supportedEffortLevels: ['low', 'medium', 'high', 'xhigh', 'max'],
  },
  {
    value: 'opus',
    displayName: 'Opus 5.5',
    description: '复杂推理、架构设计与深度创作',
    supportedEffortLevels: ['low', 'medium', 'high', 'xhigh', 'max'],
  },
  {
    value: 'sonnet',
    displayName: 'Sonnet 5.5',
    description: '日常问答、快速编码与均衡体验',
    supportedEffortLevels: ['low', 'medium', 'high'],
  },
  {
    value: 'haiku',
    displayName: 'Haiku 5.5',
    description: '极速轻量问答与即时润色',
    supportedEffortLevels: ['low', 'medium'],
  },
];

export const DEMO_DEVICES: OnlineDevice[] = [
  {
    id: 'demo-pc-1',
    name: 'Home-Workstation',
    platform: 'win32',
    ready: true,
    shells: ['pwsh', 'bash'],
    shell: 'pwsh',
    mcps: [
      { name: 'computer-use', ccName: 'home-computer-use', transport: 'stdio', state: 'ready', tools: 16 },
      { name: 'filesystem-fast', ccName: 'home-fs', transport: 'stdio', state: 'ready', tools: 9 },
    ],
    bg: [
      { id: 'bg-1', name: 'astro-dev', command: 'npm run dev -- --port 4321', state: 'running', pid: 18420 },
    ],
  },
  {
    id: 'demo-server-1',
    name: 'Cloud Gateway',
    platform: 'linux',
    ready: true,
    server: true,
  },
];

export const DEMO_PROJECTS: Project[] = [
  {
    device: DEMO_DEVICES[0],
    path: 'C:\\Projects\\OpenClaude',
    name: 'OpenClaude',
    pinned: true,
    updatedAt: new Date(Date.now() - 12 * 60_000).toISOString(),
  },
  {
    device: DEMO_DEVICES[0],
    path: 'C:\\Projects\\personal-blog',
    name: '个人博客',
    updatedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
  },
];

export const DEMO_SESSIONS: Session[] = [
  {
    id: 'demo-session-welcome',
    title: '周末轻松朋友聚餐菜单',
    projectPath: '/data/workspace',
    device: DEMO_DEVICES[1],
    permissionMode: 'auto',
    model: 'opus',
    effort: 'high',
    createdAt: new Date(Date.now() - 18 * 60_000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
  },
  {
    id: 'demo-session-code',
    title: '排查移动端 WebSocket 断线重连',
    projectPath: 'C:\\Projects\\OpenClaude',
    device: DEMO_DEVICES[0],
    permissionMode: 'auto',
    model: 'sonnet',
    effort: 'medium',
    createdAt: new Date(Date.now() - 26 * 3600_000).toISOString(),
    updatedAt: new Date(Date.now() - 25 * 3600_000).toISOString(),
  },
];

export const DEMO_TRANSCRIPTS: Record<string, SessionTranscriptState> = {
  'demo-session-welcome': {
    models: DEFAULT_MODELS,
    contextPercent: 14,
    contextUsed: 42000,
    contextWindow: 300000,
    pendingApproval: null,
    firstSequence: 1,
    lastSequence: 2,
    hasEarlier: false,
    running: false,
    turns: [
      {
        id: 'demo-u1',
        role: 'user',
        text: '帮我规划一顿 4 个人的周末轻松聚餐菜单，提前半小时能搞定，不要太油腻。',
        tools: [],
        createdAt: new Date(Date.now() - 15 * 60_000).toISOString(),
      },
      {
        id: 'demo-a1',
        role: 'assistant',
        thinking:
          '用户需要 4 人份、30 分钟内可完成的清爽聚餐菜单。适合采用「1 锅主菜 + 1 道烤箱/空气炸锅菜 + 1 道凉拌 + 1 道快手饮品」的并行备菜策略，避免同时抢灶台。',
        text: `### 清爽轻松的 4 人聚餐菜单

整套菜按 **“一锅炖 + 一烤盘 + 一凉拌”** 并行安排，灶台不打架，30 分钟刚好齐上桌：

- **主菜：柠檬黄油煎三文鱼配芦笋** — 10 分钟平底锅一锅出，挤一点鲜柠檬汁非常解腻。
- **硬菜：迷迭香烤小土豆 & 蒜香口蘑** — 丢进烤箱 200°C 烤 22 分钟，完全不用盯。
- **爽口凉菜：油醋汁无花果芝麻菜沙拉** — 配一点帕玛森芝士碎和烤核桃，5 分钟拌好。
- **主食：法棍切片配蒜香黄油** — 最后 3 分钟进烤箱复烤到外脆里软。

\`\`\`markdown
# 30 分钟并行时间线
00:00  土豆与口蘑拌橄榄油进烤箱 (22 min)
00:05  洗切沙拉与芦笋，调油醋汁
00:15  平底锅中火煎三文鱼 + 芦笋 (10 min)
00:25  法棍进烤箱复烤，摆盘上桌
\`\`\`

如果你想换成**中式家常风**或者加上**采购清单**，直接告诉我～`,
        tools: [],
        createdAt: new Date(Date.now() - 14 * 60_000).toISOString(),
        stats: { outputTokens: 312, durationMs: 2400 },
      },
    ],
  },
  'demo-session-code': {
    models: DEFAULT_MODELS,
    contextPercent: 28,
    contextUsed: 84000,
    contextWindow: 300000,
    pendingApproval: null,
    firstSequence: 1,
    lastSequence: 3,
    hasEarlier: false,
    running: false,
    turns: [
      {
        id: 'demo-u2',
        role: 'user',
        text: '帮我看一下客户端 WebSocket 在手机切后台 45 秒后断线的自动重连逻辑。',
        tools: [],
        createdAt: new Date(Date.now() - 25 * 3600_000).toISOString(),
      },
      {
        id: 'demo-a2',
        role: 'assistant',
        thinking: '检查 client.ts 中的 onclose 与指数退避重连，确认 4001 会话过期时是否触发静默续登。',
        text: `已经核对过连接层实现，核心优化点有两处：

1. **4001 会话超时静默续登**：收到关闭码 \`4001\` 时自动用加密保存的服务凭据重新调用 \`POST /api/login\`，无需手动再输 64 位 Token。
2. **切回前台即时重连**：监听应用 \`AppState\` 从后台回到 \`active\`，跳过退避等待直接重连并补拉 \`afterSequence\` 之后的增量事件。

\`\`\`ts
// 指数退避 + 前台瞬时恢复
const delay = Math.min(15_000, 1500 * Math.pow(1.6, attempt));
\`\`\``,
        tools: [
          {
            id: 'demo-tool-1',
            name: 'Read',
            input: '{"file_path": "src/protocol/client.ts", "offset": 120, "limit": 80}',
            output: 'Read 80 lines from src/protocol/client.ts (OK)',
            status: 'completed',
            target: 'Windows',
            startedAt: new Date(Date.now() - 25 * 3600_000).toISOString(),
            endedAt: new Date(Date.now() - 25 * 3600_000 + 800).toISOString(),
          },
          {
            id: 'demo-tool-2',
            name: 'Bash',
            input: '{"command": "npm test -- protocol.test.ts"}',
            output: 'PASS tests/protocol.test.ts (12/12 passed in 0.42s)',
            status: 'completed',
            target: 'Windows',
            startedAt: new Date(Date.now() - 25 * 3600_000 + 900).toISOString(),
            endedAt: new Date(Date.now() - 25 * 3600_000 + 2100).toISOString(),
          },
        ],
        createdAt: new Date(Date.now() - 25 * 3600_000 + 2500).toISOString(),
        stats: { outputTokens: 428, durationMs: 3100 },
      },
    ],
  },
};

export const DEMO_ACCOUNT: AccountState = {
  loggedIn: true,
  use: 'subscription',
  authMethod: 'claude.ai',
  subscriptionType: 'pro',
};

export const DEMO_QUOTA: AccountQuota = {
  fiveHour: { utilization: 32, resetsAt: new Date(Date.now() + 2.5 * 3600_000).toISOString() },
  sevenDay: { utilization: 18, resetsAt: new Date(Date.now() + 4 * 86400_000).toISOString() },
};
