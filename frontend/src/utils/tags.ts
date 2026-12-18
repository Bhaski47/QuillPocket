export function normalizeTag(value: string) {
  return value.trim().replace(/^#+/, "").trim().replace(/\s+/g, " ").toLowerCase();
}

// Inline tags predate catalog IDs. Use the canonical name on every surface.
export function tagColor(value: string) {
  const palette = [205, 36, 234, 342, 167, 263];
  let hash = 0;
  for (const char of normalizeTag(value)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const hue = palette[hash % palette.length];
  return { color: `light-dark(hsl(${hue} 64% 27%), hsl(${hue} 76% 79%))` };
}
