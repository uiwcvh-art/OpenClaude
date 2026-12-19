import React, { useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ApprovalSheet } from '../components/ApprovalSheet';
import { ArtifactsTab } from '../components/ArtifactsTab';
import { AttachmentSheet } from '../components/AttachmentSheet';
import { BottomNavBar } from '../components/BottomNavBar';
import { CodeTab } from '../components/CodeTab';
import { ComposerCard, type StagedAttachment } from '../components/ComposerCard';
import { HistoryDrawer } from '../components/HistoryDrawer';
import { MarkdownView } from '../components/MarkdownView';
import { ModelPickerSheet } from '../components/ModelPickerSheet';
import { BreathingGlow, FadeSlideIn, SpringPressable } from '../components/MotionPrimitives';
import { OpenClaudeLogo } from '../components/OpenClaudeLogo';
import { PrivacyLockOverlay } from '../components/PrivacyLockOverlay';
import { ProjectsTab } from '../components/ProjectsTab';
import { SensitivePromptModal } from '../components/SensitivePromptModal';
import { SettingsModal } from '../components/SettingsModal';
import { ThinkingToolPill } from '../components/ThinkingToolPill';
import { TopBar } from '../components/TopBar';
import {
  redactSensitiveText,
  scanSensitiveText,
  type SensitiveMatch,
} from '../security/privacy';
import { useApp } from '../store/AppContext';

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, serif',
});

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了，有什么我可以帮你的？';
  if (hour < 12) return '早上好，今天想聊点什么？';
  if (hour < 18) return '下午好，随时开始新对话';
  return '晚上好，有什么我可以帮你的？';
}

export const MainShell: React.FC = () => {
  const {
    palette,
    prefs,
    updatePrefs,
    activeTab,
    setActiveTab,
    drawerOpen,
    setDrawerOpen,
    setSettingsOpen,
    isDemoMode,
    connectionPhase,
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
    deleteSession,
    compactActiveSession,
    togglePinSession,
    loadEarlierMessages,
    isPrivacyLocked,
    incognitoMode,
    lockPrivacyNow,
    unlockPrivacyNow,
  } = useApp();

  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [attachmentSheetOpen, setAttachmentSheetOpen] = useState(false);
  const [stagedAttachments, setStagedAttachments] = useState<StagedAttachment[]>([]);
  const [draftExternal, setDraftExternal] = useState<string>('');
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, 'up' | 'down'>>({});
  const [pendingSensitive, setPendingSensitive] = useState<{
    text: string;
    matches: SensitiveMatch[];
  } | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scrollRef = useRef<any>(null);

  const isHome = activeTab === 'chats' && !activeSessionId;

  const currentModelValue = activeSession?.model ?? prefs.defaultModel ?? 'default';
  const currentEffort = activeSession?.effort ?? prefs.defaultEffort ?? 'high';
  const currentPermission = activeSession?.permissionMode ?? prefs.defaultPermissionMode;

  const modelLabel = useMemo(() => {
    const found = availableModels.find((m) => m.value === currentModelValue);
    if (found) return found.displayName || found.value;
    if (!currentModelValue || currentModelValue === 'default') return 'Default';
    return currentModelValue;
  }, [availableModels, currentModelValue]);

  const dispatchPrompt = async (text: string) => {
    const toSend = stagedAttachments.map(({ name, kind, uri }) => ({ name, kind, uri }));
    setStagedAttachments([]);
    await sendPrompt(text, toSend);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
  };

  const handleSend = async (text: string) => {
    if (prefs.privacyPiiGuard) {
      const matches = scanSensitiveText(text);
      if (matches.length > 0) {
        setPendingSensitive({ text, matches });
        return;
      }
    }
    await dispatchPrompt(text);
  };

  const handlePickCamera = async () => {
    if (Platform.OS === 'web') {
      setStagedAttachments((prev) => [
        ...prev,
        { id: `att-${Date.now()}`, name: 'camera-capture.jpg', kind: 'image' },
      ]);
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setStagedAttachments((prev) => [
        ...prev,
        { id: `att-${Date.now()}`, name: a.fileName || 'photo.jpg', kind: 'image', uri: a.uri },
      ]);
    }
  };

  const handlePickGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setStagedAttachments((prev) => [
        ...prev,
        { id: `att-${Date.now()}`, name: a.fileName || 'image.png', kind: 'image', uri: a.uri },
      ]);
    }
  };

  const handlePickDocument = async () => {
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (!res.canceled && res.assets[0]) {
      const a = res.assets[0];
      setStagedAttachments((prev) => [
        ...prev,
        { id: `att-${Date.now()}`, name: a.name || 'document', kind: 'file', uri: a.uri },
      ]);
    }
  };

  const handleCopyTurn = async (turnId: string, text: string) => {
    await Clipboard.setStringAsync(text);
    setCopiedTurnId(turnId);
    setTimeout(() => setCopiedTurnId((prev) => (prev === turnId ? null : prev)), 1500);
  };

  const renderChatArea = () => {
    if (isHome) {
      return (
        <View style={styles.homeWrap}>
          <ScrollView
            contentContainerStyle={styles.homeCenter}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <FadeSlideIn enabled={prefs.motionEnabled} distance={12} style={styles.heroBlock}>
              <BreathingGlow color={palette.accent} enabled={prefs.motionEnabled} size={86}>
                <OpenClaudeLogo size={54} color={palette.accent} />
              </BreathingGlow>
              <Text style={[styles.heroGreeting, { color: palette.textPrimary }]}>
                {getGreeting()}
              </Text>
              <Text style={[styles.heroSub, { color: palette.textMuted }]}>
                {incognitoMode
                  ? '无痕隐私模式 · 本机不留存本地缓存'
                  : isDemoMode
                  ? '暖纸与青蓝自由切换 · 支持无缝直连 cc-desk-tunnel'
                  : '已直连你的云端 Claude Code 工作站'}
              </Text>
            </FadeSlideIn>

            {/* Quick Suggestion Chips */}
            <View style={styles.quickGrid}>
              {prefs.quickPrompts.slice(0, 4).map((prompt, idx) => (
                <SpringPressable
                  key={`${idx}-${prompt.slice(0, 8)}`}
                  enabled={prefs.motionEnabled}
                  onPress={() => setDraftExternal(prompt)}
                  containerStyle={styles.quickCardCell}
                  style={[
                    styles.quickCard,
                    { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
                  ]}
                >
                  <Text
                    numberOfLines={2}
                    style={[styles.quickCardText, { color: palette.textSecondary }]}
                  >
                    {prompt}
                  </Text>
                </SpringPressable>
              ))}
            </View>
          </ScrollView>

          <View style={styles.composerWrap}>
            <ComposerCard
              palette={palette}
              modelLabel={modelLabel}
              effort={currentEffort}
              running={activeTranscript.running}
              queuedCount={activeQueue?.items.length ?? 0}
              hasActiveSession={false}
              attachments={stagedAttachments}
              onRemoveAttachment={(id) =>
                setStagedAttachments((prev) => prev.filter((a) => a.id !== id))
              }
              onOpenAttachments={() => setAttachmentSheetOpen(true)}
              onOpenModelPicker={() => setModelPickerOpen(true)}
              onSend={handleSend}
              onCancelRun={() => void cancelActiveRun()}
              draftExternal={draftExternal}
              onDraftConsumed={() => setDraftExternal('')}
            />
          </View>
        </View>
      );
    }

    return (
      <View style={styles.chatWrap}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.chatList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            if (activeTranscript.running) {
              scrollRef.current?.scrollToEnd({ animated: true });
            }
          }}
        >
          {activeTranscript.hasEarlier && (
            <TouchableOpacity
              onPress={() => void loadEarlierMessages()}
              style={[
                styles.loadEarlierBtn,
                { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.loadEarlierText, { color: palette.accent }]}>
                加载更早的消息
              </Text>
            </TouchableOpacity>
          )}

          {activeTranscript.turns.length === 0 ? (
            <View style={styles.emptyChatHint}>
              <OpenClaudeLogo size={36} color={palette.accent} />
              <Text style={[styles.emptyChatText, { color: palette.textMuted }]}>
                在下方输入内容开始这段对话
              </Text>
            </View>
          ) : (
            activeTranscript.turns.map((turn, idx) => {
              const isLast = idx === activeTranscript.turns.length - 1;
              if (turn.role === 'user') {
                return (
                  <FadeSlideIn
                    key={turn.id}
                    enabled={prefs.motionEnabled}
                    distance={8}
                    style={styles.userRow}
                  >
                    <View
                      style={[
                        styles.userBubble,
                        { backgroundColor: palette.userBubble, borderColor: palette.border },
                      ]}
                    >
                      <Text
                        selectable
                        style={[
                          styles.userText,
                          {
                            color: palette.textPrimary,
                            fontSize: 15 * prefs.fontScale,
                            lineHeight: 22 * prefs.fontScale,
                          },
                        ]}
                      >
                        {turn.text}
                      </Text>
                    </View>
                  </FadeSlideIn>
                );
              }

              const isTurnRunning = isLast && activeTranscript.running;

              return (
                <FadeSlideIn
                  key={turn.id}
                  enabled={prefs.motionEnabled}
                  distance={8}
                  style={styles.assistantRow}
                >
                  <ThinkingToolPill
                    thinking={turn.thinking}
                    tools={turn.tools}
                    running={isTurnRunning}
                    engineeringMode={prefs.viewMode === 'engineering'}
                    palette={palette}
                  />

                  {turn.text ? (
                    <MarkdownView content={turn.text} />
                  ) : isTurnRunning ? (
                    <View style={styles.typingIndicator}>
                      <OpenClaudeLogo size={18} color={palette.accent} spinning />
                      <Text style={[styles.typingText, { color: palette.textMuted }]}>
                        OpenClaude 正在生成回复…
                      </Text>
                    </View>
                  ) : null}

                  {isLast && activeTranscript.error ? (
                    <View
                      style={[
                        styles.errorBox,
                        { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
                      ]}
                    >
                      <Ionicons name="alert-circle-outline" size={16} color={palette.danger} />
                      <Text style={[styles.errorText, { color: palette.danger }]}>
                        {activeTranscript.error}
                      </Text>
                    </View>
                  ) : null}

                  {/* Post-response action row matching Claude mobile app */}
                  {!isTurnRunning && turn.text ? (
                    <View style={styles.actionBar}>
                      <TouchableOpacity
                        onPress={() => void handleCopyTurn(turn.id, turn.text)}
                        style={styles.actionIcon}
                        accessibilityLabel="复制回复"
                      >
                        <Ionicons
                          name={copiedTurnId === turn.id ? 'checkmark' : 'copy-outline'}
                          size={16}
                          color={copiedTurnId === turn.id ? palette.success : palette.textMuted}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          setFeedbackMap((prev) => ({ ...prev, [turn.id]: 'up' }))
                        }
                        style={styles.actionIcon}
                        accessibilityLabel="有帮助"
                      >
                        <Ionicons
                          name={
                            feedbackMap[turn.id] === 'up' ? 'thumbs-up' : 'thumbs-up-outline'
                          }
                          size={16}
                          color={
                            feedbackMap[turn.id] === 'up' ? palette.accent : palette.textMuted
                          }
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() =>
                          setFeedbackMap((prev) => ({ ...prev, [turn.id]: 'down' }))
                        }
                        style={styles.actionIcon}
                        accessibilityLabel="待改进"
                      >
                        <Ionicons
                          name={
                            feedbackMap[turn.id] === 'down'
                              ? 'thumbs-down'
                              : 'thumbs-down-outline'
                          }
                          size={16}
                          color={
                            feedbackMap[turn.id] === 'down' ? palette.danger : palette.textMuted
                          }
                        />
                      </TouchableOpacity>
                      {turn.stats?.outputTokens ? (
                        <Text style={[styles.statsText, { color: palette.textMuted }]}>
                          {turn.stats.outputTokens} tokens
                          {turn.stats.durationMs
                            ? ` · ${(turn.stats.durationMs / 1000).toFixed(1)}s`
                            : ''}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </FadeSlideIn>
              );
            })
          )}
        </ScrollView>

        <View style={styles.composerWrap}>
          <ComposerCard
            palette={palette}
            modelLabel={modelLabel}
            effort={currentEffort}
            running={activeTranscript.running}
            queuedCount={activeQueue?.items.length ?? 0}
            hasActiveSession
            attachments={stagedAttachments}
            onRemoveAttachment={(id) =>
              setStagedAttachments((prev) => prev.filter((a) => a.id !== id))
            }
            onOpenAttachments={() => setAttachmentSheetOpen(true)}
            onOpenModelPicker={() => setModelPickerOpen(true)}
            onSend={handleSend}
            onQueue={queuePrompt}
            onCancelRun={() => void cancelActiveRun()}
            draftExternal={draftExternal}
            onDraftConsumed={() => setDraftExternal('')}
          />
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safeRoot, { backgroundColor: palette.shellBg }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TopBar
          title={activeTab === 'chats' ? activeSession?.title : undefined}
          isHome={isHome}
          onOpenMenu={() => setDrawerOpen(true)}
          onNewChat={startNewChat}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleViewMode={() =>
            updatePrefs({
              viewMode: prefs.viewMode === 'engineering' ? 'everyday' : 'engineering',
            })
          }
          onLockPrivacy={lockPrivacyNow}
        />

        {/* Material 3 Expressive rounded inner sheet canvas */}
        <View
          style={[
            styles.canvasCard,
            { backgroundColor: palette.canvasBg, borderColor: palette.border },
          ]}
        >
          {activeTab === 'chats' && renderChatArea()}
          {activeTab === 'projects' && (
            <ProjectsTab
              projects={projects}
              palette={palette}
              onStartProjectSession={(proj) => void createProjectSession(proj)}
            />
          )}
          {activeTab === 'code' && (
            <CodeTab
              devices={devices}
              palette={palette}
              isDemoMode={isDemoMode}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}
          {activeTab === 'artifacts' && (
            <ArtifactsTab turns={activeTranscript.turns} palette={palette} />
          )}
        </View>

        <BottomNavBar />
      </KeyboardAvoidingView>

      {/* Sheets & Modals */}
      <HistoryDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        palette={palette}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        sessions={sessions}
        activeSessionId={activeSessionId}
        pinnedSessionIds={prefs.pinnedSessionIds}
        onSelectSession={selectSession}
        onNewChat={startNewChat}
        onTogglePin={togglePinSession}
        onDeleteSession={(id) => void deleteSession(id)}
        onOpenSettings={() => setSettingsOpen(true)}
        isDemoMode={isDemoMode}
        connectionPhase={connectionPhase}
        account={account}
        quota={quota}
        motionEnabled={prefs.motionEnabled}
      />

      <ModelPickerSheet
        visible={modelPickerOpen}
        onClose={() => setModelPickerOpen(false)}
        palette={palette}
        models={availableModels}
        selectedModel={currentModelValue}
        selectedEffort={currentEffort}
        selectedPermission={currentPermission}
        onSelect={(opts) => void configureActiveSession(opts)}
      />

      <AttachmentSheet
        visible={attachmentSheetOpen}
        onClose={() => setAttachmentSheetOpen(false)}
        palette={palette}
        engineeringMode={prefs.viewMode === 'engineering'}
        onToggleEngineeringMode={(v) =>
          updatePrefs({ viewMode: v ? 'engineering' : 'everyday' })
        }
        onPickCamera={() => void handlePickCamera()}
        onPickGallery={() => void handlePickGallery()}
        onPickDocument={() => void handlePickDocument()}
        onCompactSession={() => void compactActiveSession()}
        canCompact={Boolean(activeSessionId && !isDemoMode)}
        quickPrompts={prefs.quickPrompts}
        onInsertPrompt={(p) => setDraftExternal(p)}
      />

      <ApprovalSheet
        pending={activeTranscript.pendingApproval}
        palette={palette}
        onReply={replyApproval}
      />

      <SensitivePromptModal
        visible={Boolean(pendingSensitive)}
        matches={pendingSensitive?.matches ?? []}
        palette={palette}
        onSendRedacted={() => {
          if (!pendingSensitive) return;
          const redacted = redactSensitiveText(pendingSensitive.text);
          setPendingSensitive(null);
          void dispatchPrompt(redacted);
        }}
        onSendOriginal={() => {
          if (!pendingSensitive) return;
          const orig = pendingSensitive.text;
          setPendingSensitive(null);
          void dispatchPrompt(orig);
        }}
        onCancel={() => {
          if (pendingSensitive) setDraftExternal(pendingSensitive.text);
          setPendingSensitive(null);
        }}
      />

      <SettingsModal />

      <PrivacyLockOverlay
        visible={isPrivacyLocked}
        pinHash={prefs.privacyPinHash}
        palette={palette}
        motionEnabled={prefs.motionEnabled}
        onUnlock={unlockPrivacyNow}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  canvasCard: {
    flex: 1,
    marginHorizontal: 8,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  homeWrap: {
    flex: 1,
    justifyContent: 'space-between',
  },
  homeCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  heroBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },
  heroGreeting: {
    fontSize: 25,
    fontFamily: SERIF_FONT,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 18,
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  heroSub: {
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  quickCardCell: {
    width: '47.5%',
  },
  quickCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  quickCardText: {
    fontSize: 13,
    lineHeight: 18,
  },
  chatWrap: {
    flex: 1,
  },
  chatList: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 20,
  },
  loadEarlierBtn: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  loadEarlierText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  emptyChatHint: {
    alignItems: 'center',
    paddingVertical: 64,
    gap: 12,
  },
  emptyChatText: {
    fontSize: 14,
  },
  userRow: {
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  userBubble: {
    maxWidth: '84%',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 20,
    borderBottomRightRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  userText: {
    fontWeight: '400',
  },
  assistantRow: {
    marginBottom: 22,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  typingText: {
    fontSize: 13.5,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
  },
  errorText: {
    fontSize: 13,
    flex: 1,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  actionIcon: {
    padding: 4,
  },
  statsText: {
    fontSize: 11.5,
    marginLeft: 'auto',
  },
  composerWrap: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 12,
  },
});
