import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp, type MainTab } from '../store/AppContext';

const TABS: { key: MainTab; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { key: 'chats', icon: 'chatbubbles-outline', activeIcon: 'chatbubbles', label: '对话' },
  { key: 'projects', icon: 'folder-outline', activeIcon: 'folder', label: '项目' },
  { key: 'code', icon: 'code-slash-outline', activeIcon: 'code-slash', label: '代码与设备' },
  { key: 'artifacts', icon: 'layers-outline', activeIcon: 'layers', label: '产物' },
];

export const BottomNavBar: React.FC = () => {
  const { palette, activeTab, setActiveTab } = useApp();

  return (
    <View style={[styles.bar, { backgroundColor: palette.shellBg }]}>
      {TABS.map((tab) => {
        const active = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.7}
            style={styles.tabTouch}
          >
            <View
              style={[
                styles.indicator,
                active && { backgroundColor: palette.accentSoft },
              ]}
            >
              <Ionicons
                name={active ? tab.activeIcon : tab.icon}
                size={21}
                color={active ? palette.accent : palette.textMuted}
              />
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 6,
    paddingBottom: 8,
    paddingHorizontal: 16,
  },
  tabTouch: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
  },
  indicator: {
    width: 56,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
