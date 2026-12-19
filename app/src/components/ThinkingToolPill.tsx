import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ToolCallItem } from '../protocol/types';
import type { ThemePalette } from '../theme/tokens';
import { OpenClaudeLogo } from './OpenClaudeLogo';

interface ThinkingToolPillProps {
  thinking?: string;
  tools: ToolCallItem[];
  running?: boolean;
  engineeringMode?: boolean;
  palette: ThemePalette;
}

export const ThinkingToolPill: React.FC<ThinkingToolPillProps> = ({
  thinking,
  tools,
  running = false,
  engineeringMode = false,
  palette,
}) => {
  const [expanded, setExpanded] = useState(engineeringMode);

  const hasThinking = Boolean(thinking && thinking.trim().length > 0);
  const hasTools = tools.length > 0;
  if (!hasThinking && !hasTools) return null;

  const doneCount = tools.filter((t) => t.status === 'completed').length;
  const errCount = tools.filter((t) => t.status === 'failed' || t.status === 'denied').length;

  let summary = '';
  if (running) {
    if (hasTools) {
      const latest = tools[tools.length - 1];
      summary = `正在执行 ${latest.name}${latest.target ? ` · ${latest.target}` : ''}…`;
    } else {
      summary = '正在思考…';
    }
  } else {
    const parts: string[] = [];
    if (hasThinking) parts.push('已思考');
    if (hasTools) {
      parts.push(
        errCount > 0
          ? `${tools.length} 个工具 (${errCount} 异常)`
          : `调用了 ${doneCount || tools.length} 个工具`,
      );
    }
    summary = parts.join(' · ');
  }

  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setExpanded((v) => !v)}
        style={styles.headerRow}
        accessibilityRole="button"
        accessibilityLabel={summary}
      >
        {running ? (
          <OpenClaudeLogo size={16} color={palette.accent} spinning />
        ) : (
          <Ionicons
            name={hasTools ? 'layers-outline' : 'sparkles-outline'}
            size={14}
            color={palette.textMuted}
          />
        )}
        <Text
          numberOfLines={1}
          style={[styles.summaryText, { color: running ? palette.accent : palette.textMuted }]}
        >
          {summary}
        </Text>
        <Ionicons
          name={expanded ? 'chevron-down' : 'chevron-forward'}
          size={14}
          color={palette.textMuted}
        />
      </TouchableOpacity>

      {expanded && (
        <View
          style={[
            styles.detailBox,
            {
              backgroundColor: palette.surfaceSubtle,
              borderColor: palette.border,
            },
          ]}
        >
          {hasThinking && (
            <View style={styles.section}>
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>思考过程</Text>
              <Text selectable style={[styles.thinkingText, { color: palette.textSecondary }]}>
                {thinking?.trim()}
              </Text>
            </View>
          )}

          {hasTools && (
            <View style={[styles.section, hasThinking && { marginTop: 10 }]}>
              <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
                工具轨迹 ({tools.length})
              </Text>
              {tools.map((tool) => {
                const isErr = tool.status === 'failed' || tool.status === 'denied';
                const statusColor = isErr
                  ? palette.danger
                  : tool.status === 'completed'
                  ? palette.success
                  : palette.accent;
                return (
                  <View
                    key={tool.id}
                    style={[
                      styles.toolCard,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                    ]}
                  >
                    <View style={styles.toolHeader}>
                      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                      <Text style={[styles.toolName, { color: palette.textPrimary }]}>
                        {tool.name}
                      </Text>
                      {tool.target ? (
                        <Text
                          numberOfLines={1}
                          style={[styles.toolTarget, { color: palette.textMuted }]}
                        >
                          {tool.target}
                        </Text>
                      ) : null}
                    </View>
                    {engineeringMode && tool.input ? (
                      <Text
                        numberOfLines={4}
                        style={[
                          styles.toolPreview,
                          { color: palette.textSecondary, backgroundColor: palette.codeBg },
                        ]}
                      >
                        {tool.input}
                      </Text>
                    ) : null}
                    {tool.output ? (
                      <Text
                        numberOfLines={engineeringMode ? 6 : 2}
                        style={[
                          styles.toolPreview,
                          {
                            color: isErr ? palette.danger : palette.textSecondary,
                            backgroundColor: isErr ? palette.dangerSoft : palette.codeBg,
                          },
                        ]}
                      >
                        {tool.output}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  summaryText: {
    fontSize: 13,
    fontWeight: '500',
    maxWidth: 260,
  },
  detailBox: {
    marginTop: 6,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  section: {},
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  thinkingText: {
    fontSize: 13,
    lineHeight: 19,
  },
  toolCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 9,
    marginBottom: 6,
  },
  toolHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  toolName: {
    fontSize: 13,
    fontWeight: '600',
  },
  toolTarget: {
    fontSize: 12,
    flex: 1,
  },
  toolPreview: {
    marginTop: 6,
    padding: 7,
    borderRadius: 6,
    fontSize: 11.5,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
});
