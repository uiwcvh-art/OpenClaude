import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Project } from '../protocol/types';
import type { ThemePalette } from '../theme/tokens';

interface ProjectsTabProps {
  projects: Project[];
  palette: ThemePalette;
  onStartProjectSession: (project: Project) => void;
}

export const ProjectsTab: React.FC<ProjectsTabProps> = ({
  projects,
  palette,
  onStartProjectSession,
}) => {
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <Text style={[styles.heading, { color: palette.textPrimary }]}>项目空间</Text>
      <Text style={[styles.sub, { color: palette.textMuted }]}>
        一键在你的云端或本地电脑项目目录中开启专属 Claude 会话
      </Text>

      {projects.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
          ]}
        >
          <Ionicons name="folder-open-outline" size={32} color={palette.textMuted} />
          <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>暂无可用项目</Text>
          <Text style={[styles.emptySub, { color: palette.textMuted }]}>
            连接 cc-desk-tunnel 服务端后，这里会自动同步你已绑定的项目目录。
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {projects.map((p) => (
            <TouchableOpacity
              key={`${p.device.id}-${p.path}`}
              activeOpacity={0.78}
              onPress={() => onStartProjectSession(p)}
              style={[
                styles.card,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: palette.accentSoft }]}>
                  <Ionicons name="folder" size={20} color={palette.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.projName, { color: palette.textPrimary }]}>
                    {p.name || p.path.split(/[\\/]/).pop() || '项目'}
                  </Text>
                  <Text numberOfLines={1} style={[styles.projPath, { color: palette.textMuted }]}>
                    {p.path}
                  </Text>
                </View>
                <Ionicons name="arrow-forward-circle" size={22} color={palette.accent} />
              </View>

              <View style={styles.metaRow}>
                <View style={[styles.devicePill, { backgroundColor: palette.surfaceSubtle }]}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: palette.success },
                    ]}
                  />
                  <Text style={[styles.deviceText, { color: palette.textSecondary }]}>
                    {p.device.name || p.device.platform || 'device'}
                  </Text>
                </View>
                {p.pinned ? (
                  <Text style={[styles.countText, { color: palette.accent }]}>
                    已置顶
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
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
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projName: {
    fontSize: 16,
    fontWeight: '700',
  },
  projPath: {
    fontSize: 12,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  devicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  deviceText: {
    fontSize: 12,
    fontWeight: '600',
  },
  countText: {
    fontSize: 12,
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
});
