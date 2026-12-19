import type {
  AskUserQuestionItem,
  ChatTurn,
  EventPayload,
  ModelInfo,
  PendingApproval,
  SessionEvent,
  SessionTranscriptState,
  ToolCallItem,
} from './types';

export function createEmptyTranscript(): SessionTranscriptState {
  return {
    turns: [],
    models: [],
    pendingApproval: null,
    lastSequence: 0,
    firstSequence: 0,
    hasEarlier: false,
    running: false,
  };
}

export function tryParseAskUserQuestions(inputRaw: string): AskUserQuestionItem[] | undefined {
  try {
    const parsed = JSON.parse(inputRaw);
    if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      return undefined;
    }
    const valid = parsed.questions.every(
      (q: unknown) =>
        typeof q === 'object' &&
        q !== null &&
        typeof (q as AskUserQuestionItem).question === 'string' &&
        Array.isArray((q as AskUserQuestionItem).options) &&
        (q as AskUserQuestionItem).options.every((o) => typeof o?.label === 'string'),
    );
    return valid ? (parsed.questions as AskUserQuestionItem[]) : undefined;
  } catch {
    return undefined;
  }
}

function getOrCreateAssistantTurn(turns: ChatTurn[], messageId: string, runId: string, createdAt: string): ChatTurn {
  const existing = turns.find((t) => t.id === messageId && t.role === 'assistant');
  if (existing) return existing;

  // If the last turn is an assistant turn for the same run without text yet (e.g. tools started before text),
  // reuse it when messageId is synthetic.
  const last = turns[turns.length - 1];
  if (last && last.role === 'assistant' && last.runId === runId && messageId.startsWith('run:')) {
    return last;
  }

  const created: ChatTurn = {
    id: messageId,
    role: 'assistant',
    text: '',
    thinking: '',
    tools: [],
    createdAt,
    runId,
  };
  turns.push(created);
  return created;
}

function findTool(turns: ChatTurn[], toolId: string): ToolCallItem | undefined {
  for (let i = turns.length - 1; i >= 0; i--) {
    const found = turns[i].tools.find((t) => t.id === toolId);
    if (found) return found;
  }
  return undefined;
}

/**
 * Pure deterministic reducer that applies a single cc-desk-tunnel EventPayload
 * (from either persisted `session.event` or live streaming `session.fragment`).
 */
export function applyPayloadToTranscript(
  state: SessionTranscriptState,
  sessionId: string,
  runId: string,
  createdAt: string,
  payload: EventPayload,
  sequence?: number,
): SessionTranscriptState {
  const turns = state.turns.map((t) => ({ ...t, tools: t.tools.map((tool) => ({ ...tool })) }));
  let models: ModelInfo[] = state.models;
  let contextPercent = state.contextPercent;
  let contextUsed = state.contextUsed;
  let contextWindow = state.contextWindow;
  let pendingApproval: PendingApproval | null = state.pendingApproval;
  let running = state.running;
  let error = state.error;

  switch (payload.type) {
    case 'message.user': {
      const text = typeof payload.text === 'string' ? payload.text : '';
      const id = `user:${sequence ?? createdAt}:${runId}`;
      if (!turns.some((t) => t.id === id)) {
        turns.push({
          id,
          role: 'user',
          text,
          tools: [],
          createdAt,
          runId,
        });
      }
      error = undefined;
      break;
    }

    case 'text.delta': {
      const messageId = typeof payload.messageId === 'string' ? payload.messageId : `run:${runId}`;
      const delta = typeof payload.text === 'string' ? payload.text : '';
      const turn = getOrCreateAssistantTurn(turns, messageId, runId, createdAt);
      turn.text += delta;
      break;
    }

    case 'thinking.delta': {
      const messageId = typeof payload.messageId === 'string' ? payload.messageId : `run:${runId}`;
      const delta = typeof payload.text === 'string' ? payload.text : '';
      const turn = getOrCreateAssistantTurn(turns, messageId, runId, createdAt);
      turn.thinking = (turn.thinking ?? '') + delta;
      break;
    }

    case 'tool.requested': {
      const toolId = String(payload.toolId ?? '');
      const name = String(payload.name ?? 'Tool');
      const input = typeof payload.input === 'string' ? payload.input : JSON.stringify(payload.input ?? {});
      const target = typeof payload.target === 'string' ? payload.target : undefined;
      const turn = getOrCreateAssistantTurn(turns, `run:${runId}`, runId, createdAt);
      const existing = turn.tools.find((t) => t.id === toolId);
      if (existing) {
        existing.input = input;
      } else {
        turn.tools.push({
          id: toolId,
          name,
          input,
          status: 'running',
          target,
          startedAt: createdAt,
        });
      }
      break;
    }

    case 'tool.input.delta': {
      const toolId = String(payload.toolId ?? '');
      const delta = typeof payload.text === 'string' ? payload.text : '';
      const tool = findTool(turns, toolId);
      if (tool) {
        if (tool.input === '{}') tool.input = delta;
        else tool.input += delta;
      }
      break;
    }

    case 'tool.input': {
      const toolId = String(payload.toolId ?? '');
      const input = typeof payload.input === 'string' ? payload.input : JSON.stringify(payload.input ?? {});
      const tool = findTool(turns, toolId);
      if (tool) {
        tool.input = input;
      }
      break;
    }

    case 'tool.result': {
      const toolId = String(payload.toolId ?? '');
      const output = typeof payload.output === 'string' ? payload.output : '';
      const status = (payload.status as ToolCallItem['status']) ?? 'completed';
      const tool = findTool(turns, toolId);
      if (tool) {
        tool.output = output;
        tool.status = status;
        tool.endedAt = createdAt;
      }
      if (pendingApproval?.toolId === toolId) {
        pendingApproval = null;
      }
      break;
    }

    case 'approval.requested': {
      const approvalId = String(payload.approvalId ?? '');
      const toolId = String(payload.toolId ?? '');
      const tool = findTool(turns, toolId);
      if (tool) tool.status = 'approval';
      const toolName = tool?.name ?? 'Tool';
      const inputRaw = tool?.input ?? '{}';
      const questions = toolName === 'AskUserQuestion' ? tryParseAskUserQuestions(inputRaw) : undefined;
      const kind = questions ? 'question' : toolName === 'ExitPlanMode' ? 'plan' : 'approval';
      const reason = typeof payload.reason === 'string' ? payload.reason : undefined;
      pendingApproval = {
        approvalId,
        toolId,
        runId,
        sessionId,
        toolName,
        inputRaw,
        kind,
        questions,
        reason,
      };
      break;
    }

    case 'approval.resolved': {
      const approvalId = String(payload.approvalId ?? '');
      const allowed = payload.allowed === true;
      if (pendingApproval?.approvalId === approvalId) {
        const tool = findTool(turns, pendingApproval.toolId);
        if (tool && tool.status === 'approval') {
          tool.status = allowed ? 'running' : 'denied';
        }
        pendingApproval = null;
      }
      break;
    }

    case 'run.status': {
      const status = String(payload.status ?? '');
      running = status === 'running' || status === 'queued' || status === 'awaiting_approval';
      if (status === 'completed' || status === 'cancelled' || status === 'failed') {
        pendingApproval = null;
      }
      break;
    }

    case 'run.error': {
      error = typeof payload.message === 'string' ? payload.message : 'Run failed';
      running = false;
      pendingApproval = null;
      break;
    }

    case 'native.capabilities': {
      if (Array.isArray(payload.models)) {
        models = payload.models as ModelInfo[];
      }
      break;
    }

    case 'native.metrics': {
      const ctx = payload.context as
        | { usedTokens?: number; windowTokens?: number; percentage?: number }
        | null
        | undefined;
      if (ctx) {
        if (typeof ctx.percentage === 'number') contextPercent = ctx.percentage;
        if (typeof ctx.usedTokens === 'number') contextUsed = ctx.usedTokens;
        if (typeof ctx.windowTokens === 'number') contextWindow = ctx.windowTokens;
      }
      break;
    }

    case 'turn.stats': {
      const messageId = typeof payload.messageId === 'string' ? payload.messageId : undefined;
      const targetTurn = messageId
        ? turns.find((t) => t.id === messageId)
        : [...turns].reverse().find((t) => t.role === 'assistant' && t.runId === runId);
      if (targetTurn) {
        targetTurn.stats = {
          inputTokens: typeof payload.inputTokens === 'number' ? payload.inputTokens : undefined,
          outputTokens: typeof payload.outputTokens === 'number' ? payload.outputTokens : undefined,
          costUsd: typeof payload.costUsd === 'number' ? payload.costUsd : undefined,
          durationMs: typeof payload.modelMs === 'number' ? payload.modelMs : undefined,
        };
      }
      break;
    }

    default:
      break;
  }

  return {
    ...state,
    turns,
    models,
    contextPercent,
    contextUsed,
    contextWindow,
    pendingApproval,
    running,
    error,
    lastSequence: sequence ? Math.max(state.lastSequence, sequence) : state.lastSequence,
  };
}

export function reduceEvents(events: SessionEvent[], base?: SessionTranscriptState): SessionTranscriptState {
  let next = base ? { ...base } : createEmptyTranscript();
  for (const ev of events) {
    next = applyPayloadToTranscript(next, ev.sessionId, ev.runId, ev.createdAt, ev.payload, ev.sequence);
  }
  return next;
}
