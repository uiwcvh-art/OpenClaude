import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { OnlineDevice } from '../protocol/types';
import type { ThemePalette } from '../theme/tokens';

interface CodeTabProps {
  devices: OnlineDevice[];
  palette: ThemePalette;
  isDemoMode: boolean;
  onOpenSettings: () => void;
}

export const CodeTab: React.FC<CodeTabProps> = ({
  devices,
  palette,
  isDemoMode,
  onOpenSettings,
}) => {
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: palette.textPrimary }]}>代码与在线设备</Text>
          <Text style={[styles.sub, { color: palette.textMuted }]}>
            查看通过 cc-desk-tunnel 接入的云端主机、本地电脑与内置工具节点
          </Text>
        </View>
      </View>

      {isDemoMode && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onOpenSettings}
          style={[
            styles.banner,
            { backgroundColor: palette.accentSoft, borderColor: palette.accent },
          ]}
        >
          <Ionicons name="cloud-offline-outline" size={20} color={palette.accent} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.bannerTitle, { color: palette.accent }]}>
              当前为本地预览模式
            </Text>
            <Text style={[styles.bannerSub, { color: palette.textSecondary }]}>
              点此前往设置，填入你的 cc-desk-tunnel 地址即可实时接管远端设备。
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={palette.accent} />
        </TouchableOpacity>
      )}

      <View style={styles.list}>
        {devices.map((d) => (
          <View
            key={d.id}
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: palette.surfaceSubtle }]}>
                <Ionicons
                  name={
                    d.platform === 'win32'
                      ? 'desktop-outline'
                      : d.platform === 'darwin'
                      ? 'laptop-outline'
                      : 'server-outline'
                  }
                  size={20}
                  color={palette.accent}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: palette.textPrimary }]}>{d.name}</Text>
                <Text style={[styles.meta, { color: palette.textMuted }]}>
                  {d.platform || 'linux'} · {d.server ? '云端主节点' : '远端设备'}
                  {d.mcps && d.mcps.length > 0 ? ` · ${d.mcps.length} MCP` : ''}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: d.ready ? palette.accentSoft : palette.surfaceSubtle,
                  },
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: d.ready ? palette.success : palette.textMuted },
                  ]}
                />
                <Text
                  style={[
                    styles.statusText,
                    { color: d.ready ? palette.accent : palette.textMuted },
                  ]}
                >
                  {d.ready ? '在线' : '离线'}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingBottom: 40,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  heading: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  sub: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  bannerSub: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  list: {
    gap: 10,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
