import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../store/AppContext';

interface Props {
  title?: string;
  isHome: boolean;
  onOpenMenu: () => void;
  onNewChat: () => void;
  onOpenSettings: () => void;
  onToggleViewMode: () => void;
  onLockPrivacy: () => void;
}

export const TopBar: React.FC<Props> = ({
  title,
  isHome,
  onOpenMenu,
  onNewChat,
  onOpenSettings,
  onToggleViewMode,
  onLockPrivacy,
}) => {
  const { palette, prefs, isDemoMode, connectionPhase, incognitoMode } = useApp();

  const statusColor = isDemoMode
    ? palette.textMuted
    : connectionPhase === 'connected'
      ? palette.success
      : connectionPhase === 'error'
        ? palette.danger
        : palette.warning;

  return (
    <View style={[styles.container, { backgroundColor: palette.shellBg }]}>
      {/* Left: Floating circular two-line staggered menu button */}
      <TouchableOpacity
        accessibilityLabel="打开侧边栏"
        onPress={onOpenMenu}
        activeOpacity={0.72}
        style={[
          styles.circleBtn,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            shadowColor: palette.shadow,
          },
        ]}
      >
        <View style={styles.staggeredMenu}>
          <View style={[styles.menuLineLong, { backgroundColor: palette.textPrimary }]} />
          <View style={[styles.menuLineShort, { backgroundColor: palette.textPrimary }]} />
        </View>
      </TouchableOpacity>

      {/* Center: Title or subtle connection badge */}
      <TouchableOpacity
        onPress={onOpenSettings}
        activeOpacity={0.75}
        style={styles.centerWrap}
      >
        {title ? (
          <View style={styles.titleRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text
              numberOfLines={1}
              style={[styles.titleText, { color: palette.textPrimary }]}
            >
              {title}
            </Text>
          </View>
        ) : (
          <View style={[styles.statusPill, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusLabel, { color: palette.textSecondary }]}>
              {isDemoMode
                ? '本地预览 · 点击连服务端'
                : connectionPhase === 'connected'
                  ? '已连接云端'
                  : '连接中…'}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Right: Grouped pill matching Claude Android Material 3 header */}
      <View
        style={[
          styles.rightPill,
          {
            backgroundColor: palette.surface,
            borderColor: palette.border,
            shadowColor: palette.shadow,
          },
        ]}
      >
        <TouchableOpacity
          accessibilityLabel="隐私锁屏"
          onPress={onLockPrivacy}
          activeOpacity={0.7}
          style={styles.pillIconBtn}
        >
          <Ionicons
            name={incognitoMode ? 'eye-off-outline' : 'lock-closed-outline'}
            size={18}
            color={incognitoMode ? palette.accent : palette.textPrimary}
          />
        </TouchableOpacity>

        <View style={[styles.pillDivider, { backgroundColor: palette.border }]} />

        <TouchableOpacity
          accessibilityLabel={isHome ? '切换日常/工程模式' : '新建对话'}
          onPress={isHome ? onToggleViewMode : onNewChat}
          activeOpacity={0.7}
          style={styles.pillIconBtn}
        >
          <Ionicons
            name={isHome ? (prefs.viewMode === 'engineering' ? 'terminal-outline' : 'sparkles-outline') : 'create-outline'}
            size={19}
            color={isHome && prefs.viewMode === 'engineering' ? palette.accent : palette.textPrimary}
          />
        </TouchableOpacity>

        <View style={[styles.pillDivider, { backgroundColor: palette.border }]} />

        <TouchableOpacity
          accessibilityLabel="设置"
          onPress={onOpenSettings}
          activeOpacity={0.7}
          style={styles.pillIconBtn}
        >
          <Ionicons name="ellipsis-horizontal" size={19} color={palette.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 8px rgba(8, 30, 44, 0.06)' },
    }),
  },
  staggeredMenu: {
    gap: 4.5,
    alignItems: 'flex-start',
  },
  menuLineLong: {
    width: 16,
    height: 2,
    borderRadius: 1,
  },
  menuLineShort: {
    width: 11,
    height: 2,
    borderRadius: 1,
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
  },
  titleText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  rightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 4,
    ...Platform.select({
      ios: { shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 8px rgba(8, 30, 44, 0.06)' },
    }),
  },
  pillIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillDivider: {
    width: StyleSheet.hairlineWidth,
    height: 16,
  },
});
