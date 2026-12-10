export const CONTACT_TILE_COLORS = [
  '#1B5E20',
  '#0D47A1',
  '#4A148C',
  '#BF360C',
  '#00695C',
  '#880E4F',
] as const;

/** Stable color per contact, so a person always looks the same on Home. */
export function contactTileColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return CONTACT_TILE_COLORS[hash % CONTACT_TILE_COLORS.length]!;
}

export const ACTION_TILES = {
  youtube: { icon: '▶️', color: '#C62828' },
  messages: { icon: '💬', color: '#00695C' },
} as const;
