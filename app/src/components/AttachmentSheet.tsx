import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemePalette } from '../theme/tokens';

interface AttachmentSheetProps {
  visible: boolean;
  onClose: () => void;
  palette: ThemePalette;
  engineeringMode: boolean;
  onToggleEngineeringMode: (v: boolean) => void;
  onPickCamera: () => void;
  onPickGallery: () => void;
  onPickDocument: () => void;
  onCompactSession?: () => void;
  canCompact: boolean;
  quickPrompts: string[];
  onInsertPrompt: (prompt: string) => void;
}

export const AttachmentSheet: React.FC<AttachmentSheetProps> = ({
  visible,
  onClose,
  palette,
  engineeringMode,
  onToggleEngineeringMode,
  onPickCamera,
  onPickGallery,
  onPickDocument,
  onCompactSession,
  canCompact,
  quickPrompts,
  onInsertPrompt,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.backdrop, { backgroundColor: palette.scrim }]} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.sheet, { backgroundColor: palette.surface, borderColor: palette.border }]}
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
            <Text style={[styles.title, { color: palette.textPrimary }]}>添加到对话</Text>
            <View style={{ width: 34 }} />
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {/* 3 equal-width rounded-square tiles matching official Claude mobile sheet */}
            <View style={styles.tileRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  onPickCamera();
                }}
                style={[styles.tile, { backgroundColor: palette.surfaceSubtle }]}
              >
                <Ionicons name="camera-outline" size={26} color={palette.textPrimary} />
                <Text style={[styles.tileLabel, { color: palette.textPrimary }]}>拍照</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  onPickGallery();
                }}
                style={[styles.tile, { backgroundColor: palette.surfaceSubtle }]}
              >
                <Ionicons name="images-outline" size={26} color={palette.textPrimary} />
                <Text style={[styles.tileLabel, { color: palette.textPrimary }]}>相册</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  onPickDocument();
                }}
                style={[styles.tile, { backgroundColor: palette.surfaceSubtle }]}
              >
                <Ionicons name="document-attach-outline" size={26} color={palette.textPrimary} />
                <Text style={[styles.tileLabel, { color: palette.textPrimary }]}>文件</Text>
              </TouchableOpacity>
            </View>

            <View style={[styles.divider, { backgroundColor: palette.border }]} />

            <View style={styles.actionRow}>
              <View style={styles.actionLeft}>
                <Ionicons name="terminal-outline" size={20} color={palette.accent} />
                <View>
                  <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                    工程模式视图
                  </Text>
                  <Text style={[styles.actionSub, { color: palette.textMuted }]}>
                    展开工具输入/输出与项目路径详情
                  </Text>
                </View>
              </View>
              <Switch
                value={engineeringMode}
                onValueChange={onToggleEngineeringMode}
                trackColor={{ false: palette.border, true: palette.accent }}
                thumbColor="#FFFFFF"
              />
            </View>

            {canCompact && onCompactSession ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  onCompactSession();
                  onClose();
                }}
                style={styles.actionRow}
              >
                <View style={styles.actionLeft}>
                  <Ionicons name="contract-outline" size={20} color={palette.textSecondary} />
                  <View>
                    <Text style={[styles.actionTitle, { color: palette.textPrimary }]}>
                      压缩当前上下文 (/compact)
                    </Text>
                    <Text style={[styles.actionSub, { color: palette.textMuted }]}>
                      精简长对话历史，节省 Token 额度
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
              </TouchableOpacity>
            ) : null}

            {quickPrompts.length > 0 && (
              <>
                <View style={[styles.divider, { backgroundColor: palette.border }]} />
                <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
                  快捷提示词
                </Text>
                <View style={styles.promptList}>
                  {quickPrompts.map((p, idx) => (
                    <TouchableOpacity
                      key={`${idx}-${p.slice(0, 10)}`}
                      activeOpacity={0.75}
                      onPress={() => {
                        onInsertPrompt(p);
                        onClose();
                      }}
                      style={[
                        styles.promptChip,
                        { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
                      ]}
                    >
                      <Ionicons name="flash-outline" size={14} color={palette.accent} />
                      <Text numberOfLines={1} style={[styles.promptText, { color: palette.textPrimary }]}>
                        {p}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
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
    maxHeight: '80%',
    paddingBottom: 26,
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
    paddingBottom: 12,
  },
  tileRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  tile: {
    flex: 1,
    height: 92,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tileLabel: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  actionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
  promptList: {
    gap: 8,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  promptText: {
    fontSize: 13.5,
    flex: 1,
  },
});
