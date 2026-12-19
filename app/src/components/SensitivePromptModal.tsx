import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { SensitiveMatch } from '../security/privacy';
import type { ThemePalette } from '../theme/tokens';

interface SensitivePromptModalProps {
  visible: boolean;
  matches: SensitiveMatch[];
  palette: ThemePalette;
  onSendRedacted: () => void;
  onSendOriginal: () => void;
  onCancel: () => void;
}

export const SensitivePromptModal: React.FC<SensitivePromptModalProps> = ({
  visible,
  matches,
  palette,
  onSendRedacted,
  onSendOriginal,
  onCancel,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={[styles.backdrop, { backgroundColor: palette.scrim }]} onPress={onCancel}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <View style={[styles.iconWrap, { backgroundColor: palette.accentSoft }]}>
            <Ionicons name="shield-half" size={24} color={palette.accent} />
          </View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            检测到可能的敏感信息
          </Text>
          <Text style={[styles.desc, { color: palette.textMuted }]}>
            发送前本机隐私守卫发现了以下内容，建议自动打码脱敏后再发送：
          </Text>

          <View style={styles.list}>
            {matches.slice(0, 4).map((m, i) => (
              <View
                key={`${m.kind}-${i}`}
                style={[
                  styles.item,
                  { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.itemLabel, { color: palette.textPrimary }]}>{m.label}</Text>
                <Text style={[styles.itemPreview, { color: palette.accent }]}>{m.preview}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            activeOpacity={0.82}
            onPress={onSendRedacted}
            style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
          >
            <Text style={[styles.primaryText, { color: palette.onAccent }]}>
              自动脱敏后发送（推荐）
            </Text>
          </TouchableOpacity>

          <View style={styles.rowBtns}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onCancel}
              style={[
                styles.secondaryBtn,
                { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
              ]}
            >
              <Text style={[styles.secondaryText, { color: palette.textPrimary }]}>返回修改</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={onSendOriginal}
              style={[
                styles.secondaryBtn,
                { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
              ]}
            >
              <Text style={[styles.secondaryText, { color: palette.danger }]}>仍按原文发送</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: 14,
  },
  list: {
    gap: 8,
    marginBottom: 16,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  itemLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  itemPreview: {
    fontSize: 12,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  primaryBtn: {
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  primaryText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  rowBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
