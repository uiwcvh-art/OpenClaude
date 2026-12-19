import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { PendingApproval } from '../protocol/types';
import type { ThemePalette } from '../theme/tokens';

interface ApprovalSheetProps {
  pending: PendingApproval | null;
  palette: ThemePalette;
  onReply: (allowed: boolean, answers?: Record<string, string>) => Promise<void> | void;
}

export const ApprovalSheet: React.FC<ApprovalSheetProps> = ({ pending, palette, onReply }) => {
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [customNotes, setCustomNotes] = useState<Record<string, string>>({});

  if (!pending) return null;

  const isQuestion = Boolean(pending.questions && pending.questions.length > 0);

  const toggleOption = (qText: string, label: string, multi: boolean) => {
    setSelections((prev) => {
      const current = prev[qText] ?? [];
      if (multi) {
        return {
          ...prev,
          [qText]: current.includes(label)
            ? current.filter((x) => x !== label)
            : [...current, label],
        };
      }
      return { ...prev, [qText]: [label] };
    });
  };

  const handleSubmitQuestions = () => {
    const answers: Record<string, string> = {};
    for (const q of pending.questions ?? []) {
      const chosen = selections[q.question] ?? [];
      const custom = (customNotes[q.question] ?? '').trim();
      const parts = [...chosen, ...(custom ? [custom] : [])];
      if (parts.length > 0) {
        answers[q.question] = parts.join(', ');
      }
    }
    setSelections({});
    setCustomNotes({});
    void onReply(true, answers);
  };

  return (
    <Modal visible transparent animationType="slide">
      <View style={[styles.backdrop, { backgroundColor: palette.scrim }]}>
        <View
          style={[
            styles.sheet,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.header}>
            <View style={[styles.badge, { backgroundColor: palette.accentSoft }]}>
              <Ionicons
                name={isQuestion ? 'help-circle-outline' : 'shield-checkmark-outline'}
                size={18}
                color={palette.accent}
              />
              <Text style={[styles.badgeText, { color: palette.accent }]}>
                {isQuestion ? '需要你的决定' : '需要执行授权'}
              </Text>
            </View>
            <Text style={[styles.toolTitle, { color: palette.textPrimary }]}>
              {pending.toolName}
            </Text>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {isQuestion ? (
              (pending.questions ?? []).map((q, idx) => {
                const chosen = selections[q.question] ?? [];
                return (
                  <View key={idx} style={styles.qBlock}>
                    {q.header ? (
                      <Text style={[styles.qHeader, { color: palette.accent }]}>{q.header}</Text>
                    ) : null}
                    <Text style={[styles.qText, { color: palette.textPrimary }]}>{q.question}</Text>
                    <View style={styles.optList}>
                      {q.options.map((opt) => {
                        const active = chosen.includes(opt.label);
                        return (
                          <TouchableOpacity
                            key={opt.label}
                            activeOpacity={0.75}
                            onPress={() => toggleOption(q.question, opt.label, Boolean(q.multiSelect))}
                            style={[
                              styles.optCard,
                              {
                                backgroundColor: active
                                  ? palette.accentSoft
                                  : palette.surfaceSubtle,
                                borderColor: active ? palette.accent : palette.border,
                              },
                            ]}
                          >
                            <View style={styles.optTop}>
                              <Text
                                style={[
                                  styles.optLabel,
                                  { color: active ? palette.accent : palette.textPrimary },
                                ]}
                              >
                                {opt.label}
                              </Text>
                              {active ? (
                                <Ionicons name="checkmark-circle" size={18} color={palette.accent} />
                              ) : null}
                            </View>
                            {opt.description ? (
                              <Text style={[styles.optDesc, { color: palette.textMuted }]}>
                                {opt.description}
                              </Text>
                            ) : null}
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                    <TextInput
                      value={customNotes[q.question] ?? ''}
                      onChangeText={(v) =>
                        setCustomNotes((prev) => ({ ...prev, [q.question]: v }))
                      }
                      placeholder="或者补充你的自定义想法…"
                      placeholderTextColor={palette.textMuted}
                      style={[
                        styles.customInput,
                        {
                          color: palette.textPrimary,
                          backgroundColor: palette.surfaceSubtle,
                          borderColor: palette.border,
                        },
                      ]}
                    />
                  </View>
                );
              })
            ) : (
              <View style={[styles.codeBox, { backgroundColor: palette.codeBg, borderColor: palette.border }]}>
                <Text selectable style={[styles.codeText, { color: palette.textPrimary }]}>
                  {pending.inputRaw || '(无附加参数)'}
                </Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => void onReply(false)}
              style={[
                styles.btnSecondary,
                { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
              ]}
            >
              <Text style={[styles.btnSecondaryText, { color: palette.danger }]}>拒绝</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => (isQuestion ? handleSubmitQuestions() : void onReply(true))}
              style={[styles.btnPrimary, { backgroundColor: palette.accent }]}
            >
              <Text style={[styles.btnPrimaryText, { color: palette.onAccent }]}>
                {isQuestion ? '提交回答' : '允许执行'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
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
    padding: 20,
    maxHeight: '82%',
  },
  header: {
    marginBottom: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  toolTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    maxHeight: 360,
    marginBottom: 16,
  },
  codeBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 12.5,
    lineHeight: 18,
  },
  qBlock: {
    marginBottom: 16,
  },
  qHeader: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  qText: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
    marginBottom: 10,
  },
  optList: {
    gap: 8,
  },
  optCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  optTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  optDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  customInput: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  btnSecondary: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondaryText: {
    fontSize: 15,
    fontWeight: '700',
  },
  btnPrimary: {
    flex: 2,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
