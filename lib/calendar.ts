export const MONTHS = ['1-р сар', '2-р сар', '3-р сар', '4-р сар', '5-р сар', '6-р сар', '7-р сар', '8-р сар', '9-р сар', '10-р сар', '11-р сар', '12-р сар'];
export const WEEKDAYS = { mon: ['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'], sun: ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'] } as const;
export const EMOJI = ['😞', '🙁', '😐', '🙂', '😄'];
export const RATING_LABELS = ['1 – Муу', '2 – Дунд зэрэгээс доош', '3 – Дунд', '4 – Сайн', '5 – Маш сайн'];

export const PALETTES: Record<string, { label: string; colors: string[]; text: string[] }> = {
  traffic: { label: 'Улаанаас ногоон', colors: ['#e5736f', '#eea46b', '#f1d36a', '#a5d16a', '#5fbf7d'], text: ['#3a0f0e', '#3d2208', '#3d3205', '#1f3306', '#0b2e18'] },
  accent: { label: 'Үндсэн өнгөөр', colors: [20, 38, 56, 76, 100].map((p) => `color-mix(in srgb, var(--rose) ${p}%, var(--card))`), text: ['var(--ink)', 'var(--ink)', 'var(--ink)', 'var(--onacc, #fff)', 'var(--onacc, #fff)'] },
  cool: { label: 'Цэнхэр', colors: ['#d7def8', '#b3c0f1', '#8fa0e8', '#6a7fdc', '#4258cc'], text: ['#1b2350', '#1b2350', '#10183f', '#ffffff', '#ffffff'] },
};

const pad = (n: number) => String(n).padStart(2, '0');
export const todayUB = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ulaanbaatar' });

export function parseMonth(m?: string) {
  const ym = /^\d{4}-(0[1-9]|1[0-2])$/.test(m ?? '') ? m! : todayUB().slice(0, 7);
  const [y, mo] = ym.split('-').map(Number);
  return { ym, y, mo };
}
export function shiftMonth(ym: string, d: number) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + d, 1));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}`;
}
export function monthCells(ym: string, start: 'mon' | 'sun') {
  const [y, m] = ym.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  if (start === 'mon') lead = (lead + 6) % 7;
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(`${ym}-${pad(d)}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}
export const nextMonthStart = (ym: string) => `${shiftMonth(ym, 1)}-01`;
export const fmtDay = (day: string) => { const [y, m, d] = day.split('-').map(Number); return `${y} оны ${m}-р сарын ${d}`; };

export const DEFAULT_CAL_COLORS = ['#e5736f', '#eea46b', '#f1d36a', '#a5d16a', '#5fbf7d'];
export const textOn = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55 ? '#111111' : '#ffffff';
};
export function paletteFor(name: string, custom: string[]) {
  if (name === 'custom') { const c = custom.length === 5 ? custom : DEFAULT_CAL_COLORS; return { label: 'Өөрийн өнгө', colors: c, text: c.map(textOn) }; }
  return PALETTES[name] ?? PALETTES.traffic;
}
