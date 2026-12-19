import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../store/AppContext';

interface Props {
  content: string;
}

type Block =
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'quote'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'paragraph'; text: string };

function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fence = /^```(\S*)\s*$/.exec(line);
    if (fence) {
      const lang = fence[1] || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ kind: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    // Heading
    const heading = /^(#{1,4})\s+(.+)$/.exec(line);
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2].trim() });
      i++;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('> ')) {
        quoteLines.push(lines[i].trimStart().slice(2));
        i++;
      }
      blocks.push({ kind: 'quote', text: quoteLines.join('\n') });
      continue;
    }

    // Unordered or ordered list
    const ulMatch = /^\s*[-*•]\s+(.+)$/.exec(line);
    const olMatch = /^\s*\d+\.\s+(.+)$/.exec(line);
    if (ulMatch || olMatch) {
      const ordered = Boolean(olMatch);
      const items: string[] = [];
      const re = ordered ? /^\s*\d+\.\s+(.+)$/ : /^\s*[-*•]\s+(.+)$/;
      while (i < lines.length) {
        const m = re.exec(lines[i]);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      blocks.push({ kind: 'list', ordered, items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^```/.test(lines[i]) &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !lines[i].trimStart().startsWith('> ') &&
      !/^\s*([-*•]|\d+\.)\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({ kind: 'paragraph', text: paraLines.join('\n') });
  }

  return blocks;
}

const CodeCard: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const { palette } = useApp();
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    await Clipboard.setStringAsync(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <View style={[styles.codeWrap, { backgroundColor: palette.codeBg, borderColor: palette.border }]}>
      <View style={[styles.codeHeader, { backgroundColor: palette.codeHeaderBg, borderBottomColor: palette.border }]}>
        <Text style={[styles.codeLang, { color: palette.textMuted }]}>{lang}</Text>
        <TouchableOpacity onPress={onCopy} activeOpacity={0.7} style={styles.copyBtn}>
          <Ionicons
            name={copied ? 'checkmark' : 'copy-outline'}
            size={14}
            color={copied ? palette.success : palette.textSecondary}
          />
          <Text style={[styles.copyLabel, { color: copied ? palette.success : palette.textSecondary }]}>
            {copied ? '已复制' : '复制'}
          </Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.codeBody}>
        <Text selectable style={[styles.codeText, { color: palette.textPrimary }]}>
          {code}
        </Text>
      </ScrollView>
    </View>
  );
};

export const MarkdownView: React.FC<Props> = ({ content }) => {
  const { palette, prefs } = useApp();
  const blocks = parseBlocks(content);
  const baseSize = Math.round(15.5 * prefs.fontScale);
  const baseLineHeight = Math.round(24 * prefs.fontScale);
  const fontFamily = prefs.useSerifFont
    ? Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, "Noto Serif SC", serif' })
    : undefined;

  const renderInline = (text: string) => {
    // Split bold (**...**) and inline code (`...`)
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <Text key={idx} style={{ fontWeight: '700', color: palette.textPrimary }}>
            {part.slice(2, -2)}
          </Text>
        );
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <Text
            key={idx}
            style={[
              styles.inlineCode,
              {
                backgroundColor: palette.surfaceSubtle,
                color: palette.accent,
                fontSize: Math.max(12, baseSize - 2),
              },
            ]}
          >
            {`\u00A0${part.slice(1, -1)}\u00A0`}
          </Text>
        );
      }
      return <Text key={idx}>{part}</Text>;
    });
  };

  return (
    <View style={styles.root}>
      {blocks.map((block, idx) => {
        if (block.kind === 'code') {
          return <CodeCard key={idx} lang={block.lang} code={block.code} />;
        }
        if (block.kind === 'heading') {
          const size = block.level === 1 ? baseSize + 5 : block.level === 2 ? baseSize + 3 : baseSize + 1.5;
          return (
            <Text
              key={idx}
              selectable
              style={[
                styles.heading,
                {
                  color: palette.textPrimary,
                  fontSize: size,
                  lineHeight: Math.round(size * 1.38),
                  fontFamily,
                },
              ]}
            >
              {renderInline(block.text)}
            </Text>
          );
        }
        if (block.kind === 'quote') {
          return (
            <View
              key={idx}
              style={[
                styles.quote,
                { borderLeftColor: palette.accent, backgroundColor: palette.surfaceSubtle },
              ]}
            >
              <Text
                selectable
                style={{
                  color: palette.textSecondary,
                  fontSize: baseSize - 0.5,
                  lineHeight: baseLineHeight - 1,
                  fontFamily,
                }}
              >
                {renderInline(block.text)}
              </Text>
            </View>
          );
        }
        if (block.kind === 'list') {
          return (
            <View key={idx} style={styles.list}>
              {block.items.map((item, li) => (
                <View key={li} style={styles.listRow}>
                  <Text
                    style={[
                      styles.bullet,
                      { color: palette.accent, fontSize: baseSize, lineHeight: baseLineHeight },
                    ]}
                  >
                    {block.ordered ? `${li + 1}.` : '•'}
                  </Text>
                  <Text
                    selectable
                    style={[
                      styles.listText,
                      { color: palette.textPrimary, fontSize: baseSize, lineHeight: baseLineHeight, fontFamily },
                    ]}
                  >
                    {renderInline(item)}
                  </Text>
                </View>
              ))}
            </View>
          );
        }
        return (
          <Text
            key={idx}
            selectable
            style={{
              color: palette.textPrimary,
              fontSize: baseSize,
              lineHeight: baseLineHeight,
              fontFamily,
            }}
          >
            {renderInline(block.text)}
          </Text>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 10,
  },
  heading: {
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: -0.2,
  },
  quote: {
    borderLeftWidth: 3,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  list: {
    gap: 6,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  bullet: {
    width: 18,
    fontWeight: '700',
  },
  listText: {
    flex: 1,
  },
  inlineCode: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', web: 'monospace' }),
    borderRadius: 5,
    overflow: 'hidden',
  },
  codeWrap: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginVertical: 2,
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  codeLang: {
    fontSize: 11.5,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  copyLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  codeBody: {
    padding: 12,
  },
  codeText: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', web: 'monospace' }),
    fontSize: 12.5,
    lineHeight: 19,
  },
});
