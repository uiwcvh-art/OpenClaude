import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../store/AppContext';
import { ACCENT_PRESETS, type AccentPresetKey, type ThemeMode } from '../theme/tokens';

export const SettingsModal: React.FC = () => {
  const {
    palette,
    prefs,
    updatePrefs,
    settingsOpen,
    setSettingsOpen,
    isDemoMode,
    connectionPhase,
    connectionDetail,
    serviceVersion,
    serverProfiles,
    connectToServer,
    disconnectServer,
    removeServerProfile,
    account,
    quota,
    exportActiveChatMarkdown,
  } = useApp();

  const [serverName, setServerName] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  const [serverToken, setServerToken] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exportedHint, setExportedHint] = useState(false);

  const handleConnect = async () => {
    if (!serverUrl.trim() || !serverToken.trim()) {
      setErrorMsg('请填写服务端地址和访问凭据 (Token)');
      return;
    }
    setConnecting(true);
    setErrorMsg(null);
    try {
      await connectToServer({
        name: serverName.trim() || undefined,
        url: serverUrl.trim(),
        token: serverToken.trim(),
        totpCode: totpCode.trim() || undefined,
        saveProfile: true,
      });
      setTotpCode('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '连接失败，请检查地址与凭据');
    } finally {
      setConnecting(false);
    }
  };

  const handleExportMd = async () => {
    const md = exportActiveChatMarkdown();
    await Clipboard.setStringAsync(md);
    setExportedHint(true);
    setTimeout(() => setExportedHint(false), 1800);
  };

  const renderQuotaBar = (label: string, utilization?: number) => {
    if (utilization === undefined) return null;
    const pct = Math.min(100, Math.round(utilization * (utilization <= 1 ? 100 : 1)));
    return (
      <View style={styles.quotaRow}>
        <View style={styles.quotaHeader}>
          <Text style={[styles.quotaLabel, { color: palette.textSecondary }]}>{label}</Text>
          <Text style={[styles.quotaPct, { color: palette.accent }]}>{pct}%</Text>
        </View>
        <View style={[styles.quotaTrack, { backgroundColor: palette.surfaceSubtle }]}>
          <View
            style={[
              styles.quotaFill,
              {
                width: `${pct}%`,
                backgroundColor: pct > 85 ? palette.danger : palette.accent,
              },
            ]}
          />
        </View>
      </View>
    );
  };

  return (
    <Modal
      visible={settingsOpen}
      animationType="slide"
      onRequestClose={() => setSettingsOpen(false)}
    >
      <View style={[styles.root, { backgroundColor: palette.canvasBg }]}>
        <View style={[styles.header, { borderBottomColor: palette.border }]}>
          <TouchableOpacity
            onPress={() => setSettingsOpen(false)}
            style={[styles.closeCircle, { backgroundColor: palette.surfaceSubtle }]}
            accessibilityLabel="关闭设置"
          >
            <Ionicons name="close" size={18} color={palette.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: palette.textPrimary }]}>设置与自由定制</Text>
          <View style={{ width: 34 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* 1. Connection Section */}
          <Text style={[styles.sectionTitle, { color: palette.accent }]}>
            CC DESK TUNNEL 服务端连接
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: !isDemoMode
                      ? palette.success
                      : connectionPhase === 'error'
                      ? palette.danger
                      : palette.warning,
                  },
                ]}
              />
              <Text style={[styles.statusText, { color: palette.textPrimary }]}>
                {isDemoMode
                  ? '离线预览模式（未连接服务端）'
                  : `已连接 · v${serviceVersion || '0.3.x'} (${connectionPhase})`}
              </Text>
              {!isDemoMode && (
                <TouchableOpacity
                  onPress={disconnectServer}
                  style={[styles.disconnectBtn, { backgroundColor: palette.dangerSoft }]}
                >
                  <Text style={[styles.disconnectText, { color: palette.danger }]}>断开</Text>
                </TouchableOpacity>
              )}
            </View>
            {connectionDetail ? (
              <Text style={[styles.detailText, { color: palette.textMuted }]}>
                {connectionDetail}
              </Text>
            ) : null}

            <TextInput
              value={serverName}
              onChangeText={setServerName}
              placeholder="备注名称（可选，如：我的云端工作站）"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.surfaceSubtle,
                  borderColor: palette.border,
                },
              ]}
            />
            <TextInput
              value={serverUrl}
              onChangeText={setServerUrl}
              placeholder="服务端 HTTPS 地址（如 https://your-domain.example.com）"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={[
                styles.input,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.surfaceSubtle,
                  borderColor: palette.border,
                },
              ]}
            />
            <TextInput
              value={serverToken}
              onChangeText={setServerToken}
              placeholder="服务访问凭据 (Token)"
              placeholderTextColor={palette.textMuted}
              secureTextEntry
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.surfaceSubtle,
                  borderColor: palette.border,
                },
              ]}
            />
            <TextInput
              value={totpCode}
              onChangeText={setTotpCode}
              placeholder="6 位动态验证码（如开启 TOTP 时填写）"
              placeholderTextColor={palette.textMuted}
              keyboardType="number-pad"
              maxLength={6}
              style={[
                styles.input,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.surfaceSubtle,
                  borderColor: palette.border,
                },
              ]}
            />

            {errorMsg ? (
              <Text style={[styles.errorText, { color: palette.danger }]}>{errorMsg}</Text>
            ) : null}

            <TouchableOpacity
              activeOpacity={0.82}
              disabled={connecting}
              onPress={() => void handleConnect()}
              style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
            >
              {connecting ? (
                <ActivityIndicator color={palette.onAccent} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: palette.onAccent }]}>
                  连接并同步工作区
                </Text>
              )}
            </TouchableOpacity>

            {serverProfiles.length > 0 && (
              <View style={styles.profilesBlock}>
                <Text style={[styles.subLabel, { color: palette.textMuted }]}>已保存的服务端</Text>
                {serverProfiles.map((p) => (
                  <View
                    key={p.id}
                    style={[
                      styles.profileItem,
                      { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
                    ]}
                  >
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => {
                        setServerName(p.name);
                        setServerUrl(p.url);
                        setServerToken(p.token);
                      }}
                    >
                      <Text style={[styles.profileTitle, { color: palette.textPrimary }]}>
                        {p.name}
                      </Text>
                      <Text numberOfLines={1} style={[styles.profileUrl, { color: palette.textMuted }]}>
                        {p.url}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => removeServerProfile(p.id)}>
                      <Ionicons name="trash-outline" size={16} color={palette.textMuted} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 2. Appearance & Cyan Inversion Customization */}
          <Text style={[styles.sectionTitle, { color: palette.accent }]}>外观与青蓝主题</Text>
          <View
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.subLabel, { color: palette.textSecondary }]}>色彩模式</Text>
            <View style={styles.segmentRow}>
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => {
                const active = prefs.themeMode === mode;
                const label = mode === 'light' ? '浅色冰白' : mode === 'dark' ? '深色深海' : '跟随系统';
                return (
                  <TouchableOpacity
                    key={mode}
                    onPress={() => updatePrefs({ themeMode: mode })}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor: active ? palette.accent : palette.surfaceSubtle,
                        borderColor: active ? palette.accent : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? palette.onAccent : palette.textPrimary },
                      ]}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.subLabel, { color: palette.textSecondary, marginTop: 14 }]}>
              主色调预设（青蓝系自由切换）
            </Text>
            <View style={styles.swatchRow}>
              {(Object.keys(ACCENT_PRESETS) as AccentPresetKey[]).map((key) => {
                const preset = ACCENT_PRESETS[key];
                const active = prefs.accentPreset === key;
                return (
                  <TouchableOpacity
                    key={key}
                    onPress={() => updatePrefs({ accentPreset: key })}
                    style={[
                      styles.swatchBtn,
                      {
                        borderColor: active ? preset.light : palette.border,
                        backgroundColor: active ? palette.accentSoft : palette.surfaceSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.swatchDot, { backgroundColor: preset.light }]} />
                    <Text style={[styles.swatchLabel, { color: palette.textPrimary }]}>
                      {preset.label.split(' ')[0]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  Claude 经典衬线阅读字体
                </Text>
                <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                  AI 回复使用衬线排版，关闭则切换无衬线
                </Text>
              </View>
              <Switch
                value={prefs.useSerifFont}
                onValueChange={(v) => updatePrefs({ useSerifFont: v })}
                trackColor={{ false: palette.border, true: palette.accent }}
                thumbColor="#FFFFFF"
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  正文字号比例 ({Math.round(prefs.fontScale * 100)}%)
                </Text>
              </View>
              <View style={styles.scaleBtns}>
                {[0.9, 1.0, 1.1, 1.2].map((sc) => (
                  <TouchableOpacity
                    key={sc}
                    onPress={() => updatePrefs({ fontScale: sc })}
                    style={[
                      styles.scaleChip,
                      {
                        backgroundColor:
                          Math.abs(prefs.fontScale - sc) < 0.01
                            ? palette.accent
                            : palette.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.scaleChipText,
                        {
                          color:
                            Math.abs(prefs.fontScale - sc) < 0.01
                              ? palette.onAccent
                              : palette.textPrimary,
                        },
                      ]}
                    >
                      {sc.toFixed(1)}x
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* 3. Power-user Custom Prompt Prefix */}
          <Text style={[styles.sectionTitle, { color: palette.accent }]}>
            自由增强（比官方更自由）
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  自动附加自定义提示前缀
                </Text>
                <Text style={[styles.rowSub, { color: palette.textMuted }]}>
                  发送消息时自动前置你的偏好设定（如语言、风格）
                </Text>
              </View>
              <Switch
                value={prefs.applyCustomPrefix}
                onValueChange={(v) => updatePrefs({ applyCustomPrefix: v })}
                trackColor={{ false: palette.border, true: palette.accent }}
                thumbColor="#FFFFFF"
              />
            </View>

            <TextInput
              value={prefs.customPromptPrefix}
              onChangeText={(v) => updatePrefs({ customPromptPrefix: v })}
              placeholder="例如：请优先用简洁中文回答，代码改动直接给 diff。"
              placeholderTextColor={palette.textMuted}
              multiline
              style={[
                styles.input,
                {
                  minHeight: 70,
                  textAlignVertical: 'top',
                  color: palette.textPrimary,
                  backgroundColor: palette.surfaceSubtle,
                  borderColor: palette.border,
                },
                Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
              ]}
            />

            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => void handleExportMd()}
              style={[
                styles.exportBtn,
                { backgroundColor: palette.surfaceSubtle, borderColor: palette.border },
              ]}
            >
              <Ionicons
                name={exportedHint ? 'checkmark-circle' : 'download-outline'}
                size={18}
                color={exportedHint ? palette.success : palette.accent}
              />
              <Text style={[styles.exportText, { color: palette.textPrimary }]}>
                {exportedHint ? '已复制当前对话 Markdown 到剪贴板' : '导出当前对话为 Markdown'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 4. Account & Quota */}
          {(account || quota) && (
            <>
              <Text style={[styles.sectionTitle, { color: palette.accent }]}>账户与订阅额度</Text>
              <View
                style={[
                  styles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                  {account?.subscriptionType || 'Claude'} · {account?.email || '未登录'}
                </Text>
                {renderQuotaBar('5 小时窗口额度', quota?.fiveHour?.utilization)}
                {renderQuotaBar('7 天周期额度', quota?.sevenDay?.utilization)}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  content: {
    padding: 16,
    paddingBottom: 44,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 12,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  disconnectBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  disconnectText: {
    fontSize: 12,
    fontWeight: '700',
  },
  detailText: {
    fontSize: 12,
    marginBottom: 10,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
  },
  errorText: {
    fontSize: 12.5,
    marginBottom: 10,
  },
  primaryBtn: {
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  profilesBlock: {
    marginTop: 14,
    gap: 8,
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  profileTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  profileUrl: {
    fontSize: 11.5,
  },
  subLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 8,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  swatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  swatchDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  swatchLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 14,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  scaleBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  scaleChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  scaleChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  exportText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  quotaRow: {
    marginTop: 12,
  },
  quotaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  quotaLabel: {
    fontSize: 12.5,
  },
  quotaPct: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  quotaTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  quotaFill: {
    height: '100%',
    borderRadius: 4,
  },
});
