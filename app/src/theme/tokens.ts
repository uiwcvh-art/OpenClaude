export type ThemeMode = 'light' | 'dark' | 'system';

export type AccentPresetKey = 'cyan' | 'ice' | 'teal' | 'cobalt' | 'indigo';

export interface AccentPreset {
  key: AccentPresetKey;
  label: string;
  light: string;
  dark: string;
  softLight: string;
  softDark: string;
}

export const ACCENT_PRESETS: Record<AccentPresetKey, AccentPreset> = {
  cyan: {
    key: 'cyan',
    label: '青蓝 (Cyan)',
    light: '#0891B2',
    dark: '#22D3EE',
    softLight: '#E0F7FA',
    softDark: '#0E2E38',
  },
  ice: {
    key: 'ice',
    label: '冰蓝 (Glacial)',
    light: '#0284C7',
    dark: '#38BDF8',
    softLight: '#E0F2FE',
    softDark: '#0C283B',
  },
  teal: {
    key: 'teal',
    label: '青碧 (Teal)',
    light: '#0D9488',
    dark: '#2DD4BF',
    softLight: '#CCFBF1',
    softDark: '#0D2F2C',
  },
  cobalt: {
    key: 'cobalt',
    label: '钴蓝 (Cobalt)',
    light: '#2563EB',
    dark: '#60A5FA',
    softLight: '#DBEAFE',
    softDark: '#132544',
  },
  indigo: {
    key: 'indigo',
    label: '靛蓝 (Indigo)',
    light: '#4F46E5',
    dark: '#818CF8',
    softLight: '#E0E7FF',
    softDark: '#1E1F46',
  },
};

export interface ThemePalette {
  isDark: boolean;
  /** Outer M3 shell background (top bar & bottom bar sit on this) */
  shellBg: string;
  /** Main rounded inner card/canvas background */
  canvasBg: string;
  /** Elevated cards, composer card, modal sheets */
  surface: string;
  /** Secondary subtle surface (chips, pill buttons, code bg) */
  surfaceSubtle: string;
  /** User message bubble background */
  userBubble: string;
  /** Primary accent (Cyan-inverted counterpart to Claude's terracotta) */
  accent: string;
  /** Soft accent background for active tabs/badges */
  accentSoft: string;
  /** Text/icon color placed on top of primary accent */
  onAccent: string;
  /** Primary editorial text */
  textPrimary: string;
  /** Secondary text */
  textSecondary: string;
  /** Muted metadata, placeholders, timestamps */
  textMuted: string;
  /** Crisp hairline borders */
  border: string;
  /** Code block background */
  codeBg: string;
  /** Code block header background */
  codeHeaderBg: string;
  /** Semantic status colors */
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  /** Scrim for modals and drawer */
  scrim: string;
  /** Shadow color */
  shadow: string;
}

export function buildPalette(isDark: boolean, accentKey: AccentPresetKey): ThemePalette {
  const accent = ACCENT_PRESETS[accentKey] ?? ACCENT_PRESETS.cyan;

  if (isDark) {
    return {
      isDark: true,
      shellBg: '#0C1116',
      canvasBg: '#121920',
      surface: '#19232C',
      surfaceSubtle: '#202D38',
      userBubble: '#15313E',
      accent: accent.dark,
      accentSoft: accent.softDark,
      onAccent: '#061318',
      textPrimary: '#EDF4F8',
      textSecondary: '#B3C5D1',
      textMuted: '#738999',
      border: '#243340',
      codeBg: '#0D141B',
      codeHeaderBg: '#16202A',
      success: '#34D399',
      warning: '#FBBF24',
      danger: '#F87171',
      dangerSoft: '#3B181C',
      scrim: 'rgba(4, 10, 14, 0.68)',
      shadow: '#000000',
    };
  }

  return {
    isDark: false,
    shellBg: '#EDF3F6',
    canvasBg: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceSubtle: '#EFF5F8',
    userBubble: '#E4F2F7',
    accent: accent.light,
    accentSoft: accent.softLight,
    onAccent: '#FFFFFF',
    textPrimary: '#0E1B24',
    textSecondary: '#3E5463',
    textMuted: '#6D8393',
    border: '#DCE7EE',
    codeBg: '#F4F8FA',
    codeHeaderBg: '#E7F0F5',
    success: '#059669',
    warning: '#D97706',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    scrim: 'rgba(10, 22, 30, 0.42)',
    shadow: '#0B2533',
  };
}
