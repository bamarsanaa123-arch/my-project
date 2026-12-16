import { sql } from '@/lib/db';

export type Theme = { title: string; bg: string; card: string; ink: string; muted: string; line: string; accent: string; display: string; body: string };
export const FONTS: Record<string, string> = { cormorant: 'Cormorant Garamond', playfair: 'Playfair Display', montserrat: 'Montserrat', manrope: 'Manrope' };
export const PRESETS: Record<string, Omit<Theme, 'title'> & { label: string }> = {
  rose: { label: 'Роуз (зөөлөн)', bg: '#f3e8e3', card: '#ffffff', ink: '#2a1f1c', muted: '#7a6a64', line: '#eaddd5', accent: '#a34a31', display: 'manrope', body: 'manrope' },
  minimal: { label: 'Цагаан минимал', bg: '#f7f8f8', card: '#ffffff', ink: '#161a1c', muted: '#6b7378', line: '#dfe3e5', accent: '#2b3a42', display: 'montserrat', body: 'manrope' },
  dark: { label: 'Бараан тансаг', bg: '#121416', card: '#1b1e21', ink: '#eceff1', muted: '#9aa3a8', line: '#2b3034', accent: '#d9a35f', display: 'playfair', body: 'manrope' },
  pastel: { label: 'Дулаан пастел', bg: '#fbf1f3', card: '#ffffff', ink: '#3b2a30', muted: '#8a6f78', line: '#f0d9df', accent: '#d97a96', display: 'cormorant', body: 'manrope' },
  colorful: { label: 'Өнгөлөг', bg: '#eef3ff', card: '#ffffff', ink: '#141a3a', muted: '#5b6490', line: '#d6defa', accent: '#5b4bff', display: 'montserrat', body: 'manrope' },
  classic: { label: 'Анхны', bg: '#edf1f2', card: '#ffffff', ink: '#17262b', muted: '#5e6e73', line: '#d5dde0', accent: '#b4506b', display: 'cormorant', body: 'manrope' },
};
export const DEFAULT_THEME: Theme = { title: 'Хосын цомог', ...PRESETS.rose };

export async function getTheme(): Promise<Theme> {
  try {
    const r = await sql`select value from site_settings where key='theme'`;
    return { ...DEFAULT_THEME, ...(r[0]?.value ?? {}) };
  } catch { return DEFAULT_THEME; }
}
export function onAccent(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#111111' : '#ffffff';
}
