import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import type { ChatTurn } from '../protocol/types';
import type { ThemePalette } from '../theme/tokens';

interface ExtractedArtifact {
  id: string;
  language: string;
  title: string;
  code: string;
}

interface ArtifactsTabProps {
  turns: ChatTurn[];
  palette: ThemePalette;
}

const CODE_FENCE_RE = /```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g;

export const ArtifactsTab: React.FC<ArtifactsTabProps> = ({ turns, palette }) => {
  const [selected, setSelected] = useState<ExtractedArtifact | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const artifacts = useMemo(() => {
    const items: ExtractedArtifact[] = [];
    for (const turn of turns) {
      if (turn.role !== 'assistant' || !turn.text) continue;
      let match: RegExpExecArray | null;
      CODE_FENCE_RE.lastIndex = 0;
      let idx = 0;
      while ((match = CODE_FENCE_RE.exec(turn.text)) !== null) {
        const lang = (match[1] || 'text').toLowerCase();
        const code = match[2].trim();
        if (code.length < 12) continue;
        const firstLine = code.split('\n')[0].slice(0, 46);
        items.push({
          id: `${turn.id}-${idx++}`,
          language: lang,
          title: firstLine || `${lang} 代码片段`,
          code,
        });
      }
    }
    return items;
  }, [turns]);

  const handleCopy = async (item: ExtractedArtifact) => {
    await Clipboard.setStringAsync(item.code);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1500);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.heading, { color: palette.textPrimary }]}>产物 (Artifacts)</Text>
        <Text style={[styles.sub, { color: palette.textMuted }]}>
          自动从当前对话中提取的代码块、脚本与结构化片段，支持一键全屏阅读与复制
        </Text>

        {artifacts.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
            ]}
          >
            <Ionicons name="layers-outline" size={32} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              当前对话还没有代码产物
            </Text>
            <Text style={[styles.emptySub, { color: palette.textMuted }]}>
              打开包含代码块的对话，或让 OpenClaude 帮你写一段代码，就会自动收集到这里。
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {artifacts.map((art) => (
              <TouchableOpacity
                key={art.id}
                activeOpacity={0.78}
                onPress={() => setSelected(art)}
                style={[
                  styles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.langBadge, { backgroundColor: palette.accentSoft }]}>
                    <Text style={[styles.langText, { color: palette.accent }]}>
                      {art.language.toUpperCase()}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.cardTitle, { color: palette.textPrimary }]}
                  >
                    {art.title}
                  </Text>
                  <TouchableOpacity
                    onPress={() => void handleCopy(art)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={copiedId === art.id ? 'checkmark' : 'copy-outline'}
                      size={17}
                      color={copiedId === art.id ? palette.success : palette.textMuted}
                    />
                  </TouchableOpacity>
                </View>

                <Text
                  numberOfLines={4}
                  style={[
                    styles.preview,
                    { color: palette.textSecondary, backgroundColor: palette.codeBg },
                  ]}
                >
                  {art.code}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={Boolean(selected)}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        {selected && (
          <View style={[styles.modalRoot, { backgroundColor: palette.canvasBg }]}>
            <View style={[styles.modalHeader, { borderBottomColor: palette.border }]}>
              <TouchableOpacity
                onPress={() => setSelected(null)}
                style={[styles.closeCircle, { backgroundColor: palette.surfaceSubtle }]}
              >
                <Ionicons name="close" size={18} color={palette.textPrimary} />
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
                {selected.language.toUpperCase()} 产物预览
              </Text>
              <TouchableOpacity
                onPress={() => void handleCopy(selected)}
                style={[styles.copyPill, { backgroundColor: palette.accent }]}
              >
                <Ionicons
                  name={copiedId === selected.id ? 'checkmark' : 'copy-outline'}
                  size={14}
                  color={palette.onAccent}
                />
                <Text style={[styles.copyPillText, { color: palette.onAccent }]}>
                  {copiedId === selected.id ? '已复制' : '复制'}
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ flex: 1, padding: 16 }}>
              <Text
                selectable
                style={[
                  styles.fullCode,
                  { color: palette.textPrimary, backgroundColor: palette.codeBg },
                ]}
              >
                {selected.code}
              </Text>
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  sub: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 18,
  },
  list: {
    gap: 12,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  langBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  langText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  preview: {
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 17,
    padding: 10,
    borderRadius: 10,
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  modalRoot: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  copyPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  fullCode: {
    fontFamily: 'monospace',
    fontSize: 13,
    lineHeight: 20,
    padding: 14,
    borderRadius: 14,
  },
});
