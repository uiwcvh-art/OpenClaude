import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Effort, ModelInfo, PermissionMode } from '../protocol/types';
import type { ThemePalette } from '../theme/tokens';

interface ModelPickerSheetProps {
  visible: boolean;
  onClose: () => void;
  palette: ThemePalette;
  models: ModelInfo[];
  selectedModel: string | null;
  selectedEffort: Effort | null;
  selectedPermission: PermissionMode;
  onSelect: (opts: {
    model?: string | null;
    effort?: Effort | null;
    permissionMode?: PermissionMode;
  }) => void;
}

const EFFORT_OPTIONS: { value: Effort; label: string }[] = [
  { value: 'low', label: '低' },
  { value: 'medium', label: '中' },
  { value: 'high', label: '高' },
  { value: 'xhigh', label: '极高' },
  { value: 'max', label: '最大' },
];

const PERMISSION_OPTIONS: { value: PermissionMode; label: string; desc: string }[] = [
  { value: 'auto', label: '自动', desc: '常规安全操作自动放行' },
  { value: 'acceptEdits', label: '自动改文件', desc: '文件编辑免确认，命令需确认' },
  { value: 'default', label: '每次确认', desc: '所有敏感操作弹窗确认' },
  { value: 'plan', label: '仅规划', desc: '只读分析，不修改文件' },
];

export const ModelPickerSheet: React.FC<ModelPickerSheetProps> = ({
  visible,
  onClose,
  palette,
  models,
  selectedModel,
  selectedEffort,
  selectedPermission,
  onSelect,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: palette.scrim }]} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.handleBar}>
            <View style={[styles.handle, { backgroundColor: palette.border }]} />
          </View>

          <View style={styles.header}>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeCircle, { backgroundColor: palette.surfaceSubtle }]}
              accessibilityLabel="关闭"
            >
              <Ionicons name="close" size={18} color={palette.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: palette.textPrimary }]}>选择模型</Text>
            <View style={{ width: 34 }} />
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            {models.map((m) => {
              const active =
                (selectedModel ?? 'default') === m.value ||
                (selectedModel === null && m.value === 'default');
              return (
                <TouchableOpacity
                  key={m.value}
                  activeOpacity={0.7}
                  onPress={() => onSelect({ model: m.value === 'default' ? null : m.value })}
                  style={[
                    styles.modelRow,
                    active && { backgroundColor: palette.accentSoft },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modelName, { color: palette.textPrimary }]}>
                      {m.displayName}
                    </Text>
                    <Text style={[styles.modelDesc, { color: palette.textMuted }]}>
                      {m.description}
                    </Text>
                  </View>
                  {active ? (
                    <Ionicons name="checkmark-circle" size={22} color={palette.accent} />
                  ) : null}
                </TouchableOpacity>
              );
            })}

            <View style={[styles.divider, { backgroundColor: palette.border }]} />

            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              推理强度 (Effort)
            </Text>
            <View style={styles.pillRow}>
              {EFFORT_OPTIONS.map((opt) => {
                const active = (selectedEffort ?? 'high') === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.75}
                    onPress={() => onSelect({ effort: opt.value })}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: active ? palette.accent : palette.surfaceSubtle,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        { color: active ? palette.onAccent : palette.textPrimary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.divider, { backgroundColor: palette.border }]} />

            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
              执行权限模式
            </Text>
            <View style={styles.permGrid}>
              {PERMISSION_OPTIONS.map((opt) => {
                const active = selectedPermission === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.75}
                    onPress={() => onSelect({ permissionMode: opt.value })}
                    style={[
                      styles.permCard,
                      {
                        backgroundColor: active ? palette.accentSoft : palette.surfaceSubtle,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.permLabel,
                        { color: active ? palette.accent : palette.textPrimary },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text numberOfLines={2} style={[styles.permDesc, { color: palette.textMuted }]}>
                      {opt.desc}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    maxHeight: '84%',
    paddingBottom: 24,
  },
  handleBar: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  modelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
    marginBottom: 4,
  },
  modelName: {
    fontSize: 15.5,
    fontWeight: '600',
    marginBottom: 2,
  },
  modelDesc: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  permGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  permCard: {
    width: '48.5%',
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
  },
  permLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  permDesc: {
    fontSize: 11.5,
    lineHeight: 15,
  },
});
