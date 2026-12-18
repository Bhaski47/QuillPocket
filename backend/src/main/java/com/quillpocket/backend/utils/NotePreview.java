package com.quillpocket.backend.utils;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Element;
import org.jsoup.nodes.TextNode;

import java.util.ArrayList;
import java.util.List;

public final class NotePreview {
    private NotePreview() {}

    // Match the bounded search projection on both save and reload. Offsets are
    // UTF-16 indices into the plain text, so the card never needs to inject HTML.
    public static List<int[]> strikes(String body, String html) {
        if (body == null || html == null) return List.of();
        String prefix = html.substring(0, Math.min(html.length(), 16384));
        if (!prefix.contains("data-checked=\"true\"") && !prefix.contains("<s>")) return List.of();

        int limit = Math.min(280, body.length());
        List<int[]> ranges = new ArrayList<>();
        int cursor = 0;
        for (Element block : Jsoup.parseBodyFragment(prefix).select("p,h1,h2,h3,pre")) {
            String text = block.wholeText();
            if (text.isEmpty()) continue;
            while (cursor < limit && body.charAt(cursor) == '\n') cursor++;
            if (cursor >= limit) break;
            int end = Math.min(limit, cursor + text.length());
            if (!body.regionMatches(cursor, text, 0, end - cursor)) break;
            Element item = block.closest("li");
            if (item != null && "true".equals(item.attr("data-checked"))) {
                ranges.add(new int[]{cursor, end});
            } else {
                // Explicit toolbar strikes can cover just part of an unchecked line.
                for (var node : block.nodeStream().toList()) {
                    if (cursor >= end) break;
                    if (node instanceof TextNode leaf) {
                        int next = Math.min(end, cursor + leaf.getWholeText().length());
                        if (leaf.parent() instanceof Element parent && parent.closest("s") != null) {
                            ranges.add(new int[]{cursor, next});
                        }
                        cursor = next;
                    } else if (node instanceof Element el && el.tagName().equals("br")) {
                        cursor++;
                    }
                }
            }
            cursor = end;
        }
        return ranges;
    }
}
