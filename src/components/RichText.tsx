import type { ReactNode } from "react";
import { StyleSheet, Text, View, type TextStyle } from "react-native";

import { colors, fonts } from "../theme";
import { openUrl } from "../lib/links";

/** Tiny markdown renderer for VATSIM briefing text: bold + http(s) links. */
export function RichText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: { type: "p" | "bullet"; text: string }[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^[-*•]\s+/.test(line)) {
      blocks.push({ type: "bullet", text: line.replace(/^[-*•]\s+/, "") });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }

  return (
    <View style={styles.wrap}>
      {blocks.map((block, index) =>
        block.type === "bullet" ? (
          <View key={index} style={styles.bulletRow}>
            <Text style={styles.bullet}>▸</Text>
            <Text style={styles.body}>{renderInline(block.text, styles.body, `b${index}`)}</Text>
          </View>
        ) : (
          <Text key={index} style={styles.body}>
            {renderInline(block.text, styles.body, `p${index}`)}
          </Text>
        ),
      )}
    </View>
  );
}

function renderInline(
  text: string,
  base: TextStyle,
  keyPrefix: string,
  depth = 0,
): ReactNode[] {
  if (!text) return [];
  if (depth > 4) return [text];

  // Strip single-asterisk italics so briefings never show raw *markers*.
  // Double asterisks (bold) are left for the parser below.
  if (depth === 0) {
    text = text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1$2");
  }

  const bold = /\*\*([\s\S]+?)\*\*/.exec(text);
  const link = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(text);

  const candidates: {
    type: "bold" | "link";
    index: number;
    match: RegExpExecArray;
  }[] = [];
  if (bold) candidates.push({ type: "bold", index: bold.index, match: bold });
  if (link) candidates.push({ type: "link", index: link.index, match: link });
  if (candidates.length === 0) return [text];

  candidates.sort((a, b) => a.index - b.index);
  const first = candidates[0];
  if (!first) return [text];

  const before = text.slice(0, first.index);
  const after = text.slice(first.index + first.match[0].length);
  const nodes: ReactNode[] = [];

  if (before) nodes.push(before);

  if (first.type === "bold") {
    const inner = first.match[1] ?? "";
    nodes.push(
      <Text
        key={`${keyPrefix}-b-${first.index}`}
        style={[base, { fontFamily: fonts.displaySemi }]}
      >
        {renderInline(inner, { ...base, fontFamily: fonts.displaySemi }, `${keyPrefix}b`, depth + 1)}
      </Text>,
    );
  } else {
    const label = first.match[1] ?? first.match[0];
    const url = first.match[2] ?? "";
    nodes.push(
      <Text
        key={`${keyPrefix}-l-${first.index}`}
        style={[base, styles.link]}
        onPress={() => void openUrl(url)}
      >
        {renderInline(label, { ...base, color: colors.green }, `${keyPrefix}l`, depth + 1)}
      </Text>,
    );
  }

  nodes.push(...renderInline(after, base, keyPrefix, depth + 1));
  return nodes;
}

const styles = StyleSheet.create({
  wrap: {
    gap: 9,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 22,
    color: colors.textDim,
  },
  bulletRow: {
    flexDirection: "row",
    gap: 8,
    paddingLeft: 2,
  },
  bullet: {
    color: colors.green,
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 22,
  },
  link: {
    color: colors.green,
    textDecorationLine: "underline",
  },
});
