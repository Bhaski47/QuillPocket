export function normalizeTag(value: string) {
  return value.trim().replace(/^#+/, "").trim().replace(/\s+/g, " ").toLowerCase();
}

// Inline tags predate catalog IDs. Use the canonical name on every surface.
export function tagColor(value: string) {
  let hue = 0;
  for (const char of normalizeTag(value)) hue = (hue * 31 + char.charCodeAt(0)) % 360;
  return { color: `light-dark(hsl(${hue} 68% 30%), hsl(${hue} 76% 79%))` };
}
