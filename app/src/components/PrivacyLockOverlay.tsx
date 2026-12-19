import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hashPin } from '../security/privacy';
import type { ThemePalette } from '../theme/tokens';
import { BreathingGlow } from './MotionPrimitives';
import { OpenClaudeLogo } from './OpenClaudeLogo';

interface PrivacyLockOverlayProps {
  visible: boolean;
  pinHash: string | null;
  palette: ThemePalette;
  motionEnabled: boolean;
  onUnlock: () => void;
}

export const PrivacyLockOverlay: React.FC<PrivacyLockOverlayProps> = ({
  visible,
  pinHash,
  palette,
  motionEnabled,
  onUnlock,
}) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);

  if (!visible) return null;

  const requiresPin = Boolean(pinHash);

  const handleDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError(false);

    if (next.length === 4 && pinHash) {
      if (hashPin(next) === pinHash) {
        setDigits('');
        setError(false);
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setDigits(''), 320);
      }
    }
  };

  const handleBackspace = () => {
    setDigits((prev) => prev.slice(0, -1));
    setError(false);
  };

  return (
    <View style={[styles.overlay, { backgroundColor: palette.shellBg }]}>
      <View style={styles.center}>
        <BreathingGlow color={palette.accent} enabled={motionEnabled} size={96}>
          <OpenClaudeLogo size={52} color={palette.accent} />
        </BreathingGlow>

        <View style={[styles.badge, { backgroundColor: palette.accentSoft }]}>
          <Ionicons name="shield-checkmark" size={14} color={palette.accent} />
          <Text style={[styles.badgeText, { color: palette.accent }]}>隐私保护已开启</Text>
        </View>

        <Text style={[styles.title, { color: palette.textPrimary }]}>
          {requiresPin ? '输入 4 位隐私锁密码' : '屏幕内容已隐藏'}
        </Text>
        <Text style={[styles.sub, { color: palette.textMuted }]}>
          {requiresPin
            ? '仅本机校验，保护你的私密对话不被旁人窥视'
            : '离开应用时自动启用隐私遮罩，点击下方即可恢复'}
        </Text>

        {requiresPin ? (
          <>
            <View style={styles.dotsRow}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.pinDot,
                    {
                      borderColor: error
                        ? palette.danger
                        : i < digits.length
                        ? palette.accent
                        : palette.border,
                      backgroundColor:
                        i < digits.length
                          ? error
                            ? palette.danger
                            : palette.accent
                          : 'transparent',
                    },
                  ]}
                />
              ))}
            </View>
            {error ? (
              <Text style={[styles.errText, { color: palette.danger }]}>密码不正确，请重试</Text>
            ) : (
              <View style={{ height: 18 }} />
            )}

            <View style={styles.keypad}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((key, idx) => {
                if (!key) return <View key={idx} style={styles.keySpacer} />;
                if (key === 'del') {
                  return (
                    <TouchableOpacity
                      key={key}
                      onPress={handleBackspace}
                      style={[styles.keyBtn, { backgroundColor: palette.surfaceSubtle }]}
                      accessibilityLabel="删除"
                    >
                      <Ionicons name="backspace-outline" size={22} color={palette.textPrimary} />
                    </TouchableOpacity>
                  );
                }
                return (
                  <TouchableOpacity
                    key={key}
                    activeOpacity={0.7}
                    onPress={() => handleDigit(key)}
                    style={[
                      styles.keyBtn,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                    ]}
                  >
                    <Text style={[styles.keyText, { color: palette.textPrimary }]}>{key}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : (
          <TouchableOpacity
            activeOpacity={0.82}
            onPress={onUnlock}
            style={[styles.unlockBtn, { backgroundColor: palette.accent }]}
          >
            <Ionicons name="lock-open-outline" size={18} color={palette.onAccent} />
            <Text style={[styles.unlockText, { color: palette.onAccent }]}>解锁继续对话</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  center: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginTop: 14,
    marginBottom: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  sub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 22,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 10,
  },
  pinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  errText: {
    fontSize: 12.5,
    height: 18,
    fontWeight: '600',
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    marginTop: 12,
    width: 248,
  },
  keyBtn: {
    width: 68,
    height: 56,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keySpacer: {
    width: 68,
    height: 56,
  },
  keyText: {
    fontSize: 22,
    fontWeight: '600',
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    height: 48,
    borderRadius: 24,
  },
  unlockText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
