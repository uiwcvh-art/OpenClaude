import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AccountQuota, AccountState, Session } from '../protocol/types';
import type { MainTab } from '../store/AppContext';
import type { ThemePalette } from '../theme/tokens';
import { OpenClaudeLogo } from './OpenClaudeLogo';

interface HistoryDrawerProps {
  visible: boolean;
  onClose: () => void;
  palette: ThemePalette;
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  sessions: Session[];
  activeSessionId: string | null;
  pinnedSessionIds: string[];
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onTogglePin: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onOpenSettings: () => void;
  isDemoMode: boolean;
  connectionPhase: string;
  account: AccountState | null;
  quota: AccountQuota | null;
  motionEnabled?: boolean;
}

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, serif',
});

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  visible,
  onClose,
  palette,
  activeTab,
  onSelectTab,
  sessions,
  activeSessionId,
  pinnedSessionIds,
  onSelectSession,
  onNewChat,
  onTogglePin,
  onDeleteSession,
  onOpenSettings,
  isDemoMode,
  connectionPhase,
  account,
  quota,
  motionEnabled = true,
}) => {
  const [query, setQuery] = useState('');
  const slideX = useRef(new Animated.Value(-320)).current;
  const scrimOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    if (!motionEnabled) {
      slideX.setValue(0);
      scrimOpacity.setValue(1);
      return;
    }
    slideX.setValue(-320);
    scrimOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(slideX, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scrimOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [motionEnabled, scrimOpacity, slideX, visible]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? sessions.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            (s.projectPath && s.projectPath.toLowerCase().includes(q)),
        )
      : sessions;
    const pinned = list.filter((s) => pinnedSessionIds.includes(s.id));
    const regular = list.filter((s) => !pinnedSessionIds.includes(s.id));
    return { pinned, regular };
  }, [pinnedSessionIds, query, sessions]);

  const navItems: { key: MainTab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'chats', label: '对话 (Chats)', icon: 'chatbubble-ellipses-outline' },
    { key: 'projects', label: '项目 (Projects)', icon: 'folder-outline' },
    { key: 'code', label: '代码与设备 (Code)', icon: 'code-slash-outline' },
    { key: 'artifacts', label: '产物 (Artifacts)', icon: 'layers-outline' },
  ];

  const renderSessionRow = (s: Session, isPinned: boolean) => {
    const active = s.id === activeSessionId;
    return (
      <View
        key={s.id}
        style={[
          styles.sessionRow,
          active && { backgroundColor: palette.accentSoft },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onSelectSession(s.id)}
          style={styles.sessionMain}
        >
          <View
            style={[
              styles.sessionDot,
              {
                backgroundColor: s.activeRun
                  ? palette.accent
                  : active
                  ? palette.accent
                  : palette.textMuted,
              },
            ]}
          />
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={1}
              style={[
                styles.sessionTitle,
                { color: active ? palette.accent : palette.textPrimary },
              ]}
            >
              {s.title || '未命名对话'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onTogglePin(s.id)}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          style={styles.rowAction}
          accessibilityLabel={isPinned ? '取消置顶' : '置顶对话'}
        >
          <Ionicons
            name={isPinned ? 'pin' : 'pin-outline'}
            size={14}
            color={isPinned ? palette.accent : palette.textMuted}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onDeleteSession(s.id)}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          style={styles.rowAction}
          accessibilityLabel="删除对话"
        >
          <Ionicons name="trash-outline" size={14} color={palette.textMuted} />
        </TouchableOpacity>
      </View>
    );
  };

  const fiveHourPct =
    quota?.fiveHour?.utilization !== undefined
      ? Math.round(quota.fiveHour.utilization * (quota.fiveHour.utilization <= 1 ? 100 : 1))
      : null;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.drawer,
            {
              backgroundColor: palette.canvasBg,
              borderRightColor: palette.border,
              transform: [{ translateX: slideX }],
            },
          ]}
        >
          {/* Wordmark Header */}
          <View style={styles.topHeader}>
            <View style={styles.brandRow}>
              <OpenClaudeLogo size={24} color={palette.accent} />
              <Text style={[styles.wordmark, { color: palette.textPrimary }]}>OpenClaude</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: palette.surfaceSubtle }]}
              accessibilityLabel="关闭侧边栏"
            >
              <Ionicons name="close" size={18} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Primary Navigation (matches official Claude sidebar) */}
          <View style={styles.navBlock}>
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.7}
                  onPress={() => {
                    onSelectTab(item.key);
                    onClose();
                  }}
                  style={[
                    styles.navRow,
                    active && { backgroundColor: palette.surfaceSubtle },
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={19}
                    color={active ? palette.accent : palette.textSecondary}
                  />
                  <Text
                    style={[
                      styles.navLabel,
                      { color: active ? palette.textPrimary : palette.textSecondary },
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Search Input */}
          <View
            style={[
              styles.searchBox,
              { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
            ]}
          >
            <Ionicons name="search" size={15} color={palette.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="搜索历史对话…"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.searchInput,
                { color: palette.textPrimary },
                Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
              ]}
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={15} color={palette.textMuted} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Recents List */}
          <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={false}>
            {filtered.pinned.length > 0 && (
              <View style={styles.sectionBlock}>
                <Text style={[styles.sectionHeader, { color: palette.textMuted }]}>已置顶</Text>
                {filtered.pinned.map((s) => renderSessionRow(s, true))}
              </View>
            )}

            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionHeader, { color: palette.textMuted }]}>最近对话</Text>
              {filtered.regular.length === 0 && filtered.pinned.length === 0 ? (
                <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                  暂无匹配的对话记录
                </Text>
              ) : (
                filtered.regular.map((s) => renderSessionRow(s, false))
              )}
            </View>
          </ScrollView>

          {/* Footer: Account/Settings on left + "+ New chat" CTA pill on right */}
          <View style={[styles.footer, { borderTopColor: palette.border }]}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                onClose();
                onOpenSettings();
              }}
              style={styles.profileBtn}
            >
              <View style={[styles.avatar, { backgroundColor: palette.accentSoft }]}>
                <Text style={[styles.avatarText, { color: palette.accent }]}>
                  {(account?.email || 'O')[0].toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[styles.profileName, { color: palette.textPrimary }]}>
                  {isDemoMode ? '预览模式' : account?.subscriptionType || '已连接'}
                </Text>
                <Text numberOfLines={1} style={[styles.profileSub, { color: palette.textMuted }]}>
                  {isDemoMode
                    ? '点此配置服务端'
                    : fiveHourPct !== null
                    ? `5h 额度 ${fiveHourPct}%`
                    : connectionPhase}
                </Text>
              </View>
              <Ionicons name="settings-outline" size={17} color={palette.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onNewChat}
              style={[styles.newChatBtn, { backgroundColor: palette.accent }]}
              accessibilityRole="button"
              accessibilityLabel="新建对话"
            >
              <Ionicons name="add" size={18} color={palette.onAccent} />
              <Text style={[styles.newChatText, { color: palette.onAccent }]}>新对话</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <Animated.View style={[styles.scrim, { opacity: scrimOpacity }]}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: palette.scrim }]}
            onPress={onClose}
          />
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawer: {
    width: '80%',
    maxWidth: 320,
    height: '100%',
    borderRightWidth: 1,
    paddingTop: 18,
  },
  scrim: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '600',
    fontFamily: SERIF_FONT,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBlock: {
    paddingHorizontal: 12,
    gap: 2,
    marginBottom: 12,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  navLabel: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 14,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
  },
  listScroll: {
    flex: 1,
    paddingHorizontal: 10,
  },
  sectionBlock: {
    marginBottom: 14,
  },
  sectionHeader: {
    fontSize: 11.5,
    fontWeight: '700',
    paddingHorizontal: 10,
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 9,
    marginBottom: 2,
  },
  sessionMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  sessionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sessionTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  rowAction: {
    padding: 5,
  },
  emptyText: {
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  profileBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
  },
  profileName: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  profileSub: {
    fontSize: 11.5,
  },
  newChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    height: 38,
    borderRadius: 19,
  },
  newChatText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
