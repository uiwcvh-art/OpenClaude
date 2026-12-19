import React, { useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Effort } from '../protocol/types';
import type { ThemePalette } from '../theme/tokens';

export interface StagedAttachment {
  id: string;
  name: string;
  kind: 'image' | 'file';
  uri?: string;
}

interface ComposerCardProps {
  palette: ThemePalette;
  modelLabel: string;
  effort?: Effort | null;
  running: boolean;
  queuedCount?: number;
  hasActiveSession: boolean;
  attachments: StagedAttachment[];
  onRemoveAttachment: (id: string) => void;
  onOpenAttachments: () => void;
  onOpenModelPicker: () => void;
  onSend: (text: string) => Promise<void> | void;
  onQueue?: (text: string) => Promise<void> | void;
  onCancelRun: () => void;
  draftExternal?: string;
  onDraftConsumed?: () => void;
}

const EFFORT_SHORT: Record<Effort, string> = {
  low: '低',
  medium: '中',
  high: '高',
  xhigh: '极高',
  max: '最大',
};

export const ComposerCard: React.FC<ComposerCardProps> = ({
  palette,
  modelLabel,
  effort,
  running,
  queuedCount = 0,
  hasActiveSession,
  attachments,
  onRemoveAttachment,
  onOpenAttachments,
  onOpenModelPicker,
  onSend,
  onQueue,
  onCancelRun,
  draftExternal,
  onDraftConsumed,
}) => {
  const [text, setText] = useState('');

  React.useEffect(() => {
    if (draftExternal && draftExternal.length > 0) {
      setText(draftExternal);
      onDraftConsumed?.();
    }
  }, [draftExternal, onDraftConsumed]);

  const hasContent = text.trim().length > 0 || attachments.length > 0;

  const handlePrimaryAction = async () => {
    if (running && !hasContent) {
      onCancelRun();
      return;
    }
    if (!hasContent) return;
    const payload = text;
    setText('');
    if (running && onQueue) {
      await onQueue(payload);
    } else {
      await onSend(payload);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          shadowColor: palette.shadow,
        },
      ]}
    >
      {attachments.length > 0 && (
        <View style={styles.attachmentsRow}>
          {attachments.map((att) => (
            <View
              key={att.id}
              style={[
                styles.attChip,
                { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
              ]}
            >
              <Ionicons
                name={att.kind === 'image' ? 'image-outline' : 'document-text-outline'}
                size={14}
                color={palette.accent}
              />
              <Text numberOfLines={1} style={[styles.attName, { color: palette.textPrimary }]}>
                {att.name}
              </Text>
              <TouchableOpacity
                onPress={() => onRemoveAttachment(att.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={`移除 ${att.name}`}
              >
                <Ionicons name="close-circle" size={16} color={palette.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={hasActiveSession ? '回复 OpenClaude…' : '向 OpenClaude 提问…'}
        placeholderTextColor={palette.textMuted}
        multiline
        maxLength={12000}
        onKeyPress={(e) => {
          if (Platform.OS === 'web') {
            const ne = e.nativeEvent as unknown as { key?: string; shiftKey?: boolean };
            if (ne.key === 'Enter' && !ne.shiftKey && hasContent) {
              e.preventDefault?.();
              void handlePrimaryAction();
            }
          }
        }}
        style={[
          styles.input,
          {
            color: palette.textPrimary,
          },
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
        ]}
      />

      <View style={styles.bottomRow}>
        <View style={styles.leftActions}>
          <TouchableOpacity
            onPress={onOpenAttachments}
            activeOpacity={0.7}
            style={[
              styles.plusBtn,
              { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
            ]}
            accessibilityRole="button"
            accessibilityLabel="添加到对话"
          >
            <Ionicons name="add" size={20} color={palette.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onOpenModelPicker}
            activeOpacity={0.7}
            style={[
              styles.modelPill,
              { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
            ]}
            accessibilityRole="button"
            accessibilityLabel="切换模型和推理强度"
          >
            <Text numberOfLines={1} style={[styles.modelText, { color: palette.textPrimary }]}>
              {modelLabel}
            </Text>
            {effort ? (
              <Text style={[styles.effortBadge, { color: palette.accent }]}>
                {EFFORT_SHORT[effort]}
              </Text>
            ) : null}
            <Ionicons name="chevron-down" size={13} color={palette.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.rightActions}>
          {queuedCount > 0 && (
            <View style={[styles.queueBadge, { backgroundColor: palette.accentSoft }]}>
              <Text style={[styles.queueText, { color: palette.accent }]}>队列 {queuedCount}</Text>
            </View>
          )}

          {running && hasContent ? (
            <TouchableOpacity
              onPress={onCancelRun}
              activeOpacity={0.75}
              style={[styles.iconCircle, { backgroundColor: palette.surfaceSubtle }]}
              accessibilityLabel="停止生成"
            >
              <Ionicons name="stop" size={15} color={palette.danger} />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={() => void handlePrimaryAction()}
            activeOpacity={0.8}
            disabled={!running && !hasContent}
            style={[
              styles.sendBtn,
              {
                backgroundColor: running && !hasContent
                  ? palette.textPrimary
                  : hasContent
                  ? palette.accent
                  : palette.surfaceSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={running && !hasContent ? '停止生成' : '发送消息'}
          >
            {running && !hasContent ? (
              <Ionicons name="stop" size={15} color={palette.canvasBg} />
            ) : (
              <Ionicons
                name="arrow-up"
                size={18}
                color={hasContent ? palette.onAccent : palette.textMuted}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  attachmentsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  attChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 180,
  },
  attName: {
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
  },
  input: {
    fontSize: 15.5,
    lineHeight: 22,
    minHeight: 38,
    maxHeight: 132,
    paddingTop: 2,
    paddingBottom: 8,
    textAlignVertical: 'top',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  plusBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 17,
    borderWidth: 1,
    maxWidth: 190,
  },
  modelText: {
    fontSize: 13,
    fontWeight: '600',
  },
  effortBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  queueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  queueText: {
    fontSize: 11,
    fontWeight: '600',
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
