export interface ThemeTokens {
  dark: boolean;
  bg: string; surface: string; surface2: string; line: string;
  text: string; muted: string; accent: string; accentText: string;
  accent2?: string;
  ok: string; revisit: string; danger: string;
  hlSaffron: string; hlGreen: string; hlBlue: string; hlRose: string;
}
export interface ThemeDef { id: string; name: string; tokens: ThemeTokens }

const lightStatus = { ok: '#15803d', revisit: '#b45309', danger: '#dc2626' };
const lightHl = { hlSaffron: '#fde68a', hlGreen: '#bbf7d0', hlBlue: '#bfdbfe', hlRose: '#fbcfe8' };
const darkStatus = { ok: '#4ade80', revisit: '#fbbf24', danger: '#fb7185' };

export const presets: ThemeDef[] = [
  { id: 'marigold', name: 'Marigold & Peacock', tokens: { dark: false, bg: '#fff9f0', surface: '#ffffff', surface2: '#fff0d9', line: '#f0dec4', text: '#241a15', muted: '#705d52', accent: '#ea580c', accent2: '#0d9488', accentText: '#ffffff', ...lightStatus, ...lightHl } },
  { id: 'jaipur', name: 'Royal Jaipur', tokens: { dark: false, bg: '#fdf4f7', surface: '#ffffff', surface2: '#fae6ee', line: '#efd0dc', text: '#2b1622', muted: '#7c5568', accent: '#be185d', accent2: '#d97706', accentText: '#ffffff', ...lightStatus, ...lightHl } },
  { id: 'saffron', name: 'Saffron Dawn', tokens: { dark: false, bg: '#faf6ee', surface: '#ffffff', surface2: '#f3ece0', line: '#e6dccb', text: '#2b2420', muted: '#75685c', accent: '#b4561c', accent2: '#0f766e', accentText: '#ffffff', ...lightStatus, ...lightHl } },
  { id: 'sepia', name: 'Sepia Manuscript', tokens: { dark: false, bg: '#f1e7d0', surface: '#f8f0dc', surface2: '#e9dcbf', line: '#d9c8a6', text: '#3b2f22', muted: '#6b5843', accent: '#9a4a12', accent2: '#7c3aed', accentText: '#ffffff', ...lightStatus, hlSaffron: '#f7cf8f', hlGreen: '#cfe3b5', hlBlue: '#c9dbe8', hlRose: '#f1c4c4' } },
  { id: 'lotus', name: 'Lotus Bloom', tokens: { dark: false, bg: '#fbf4f6', surface: '#ffffff', surface2: '#f4e6eb', line: '#ecd6de', text: '#2d1f26', muted: '#7b6070', accent: '#a3365f', accent2: '#6366f1', accentText: '#ffffff', ...lightStatus, hlSaffron: '#ffe1b3', hlGreen: '#d3efd0', hlBlue: '#d6e4fb', hlRose: '#f8cfe0' } },
  { id: 'forest', name: 'Forest Ashram', tokens: { dark: false, bg: '#f2f7f1', surface: '#ffffff', surface2: '#e3f0e4', line: '#cfe3d1', text: '#16271a', muted: '#526e58', accent: '#0f766e', accent2: '#d97706', accentText: '#ffffff', ok: '#15803d', revisit: '#b45309', danger: '#dc2626', hlSaffron: '#fbe0a6', hlGreen: '#cfe8c4', hlBlue: '#d2e3ee', hlRose: '#f3d3d3' } },
  { id: 'ganga', name: 'Ganga Sky', tokens: { dark: false, bg: '#f0f7fa', surface: '#ffffff', surface2: '#dff0f7', line: '#c6e1ed', text: '#102430', muted: '#4f6d7f', accent: '#0284c7', accent2: '#ea580c', accentText: '#ffffff', ok: '#15803d', revisit: '#b45309', danger: '#dc2626', ...lightHl } },
  { id: 'sandalwood', name: 'Sandalwood', tokens: { dark: false, bg: '#f6efe6', surface: '#fffaf3', surface2: '#ece0cf', line: '#ddcdb6', text: '#33261a', muted: '#7c6650', accent: '#8a5a2b', accent2: '#0d9488', accentText: '#ffffff', ...lightStatus, hlSaffron: '#f9d79c', hlGreen: '#d6e7c2', hlBlue: '#d3dfee', hlRose: '#f2cdc6' } },
  { id: 'vrindavan', name: 'Vrindavan Twilight', tokens: { dark: true, bg: '#120f24', surface: '#1b1736', surface2: '#26214a', line: '#362f66', text: '#f4f0ff', muted: '#a9a2d1', accent: '#f59e0b', accent2: '#ec4899', accentText: '#1a1004', ...darkStatus, hlSaffron: '#6b4718', hlGreen: '#1f543a', hlBlue: '#253c6e', hlRose: '#6e2348' } },
  { id: 'night', name: 'Night Lamp', tokens: { dark: true, bg: '#15120f', surface: '#201b17', surface2: '#2a241e', line: '#3a322a', text: '#ece4d8', muted: '#a8998a', accent: '#f0975a', accent2: '#2dd4bf', accentText: '#1b1208', ...darkStatus, hlSaffron: '#6b4718', hlGreen: '#2c5434', hlBlue: '#23415f', hlRose: '#5e2a3a' } },
  { id: 'indigo', name: 'Midnight Indigo', tokens: { dark: true, bg: '#10132a', surface: '#191d3a', surface2: '#232848', line: '#2f355a', text: '#e8e9f5', muted: '#9ea3c4', accent: '#e6b84f', accent2: '#a855f7', accentText: '#1a1405', ok: '#7cc28d', revisit: '#f0a35a', danger: '#ff8a80', hlSaffron: '#5c4a1a', hlGreen: '#234d38', hlBlue: '#2a3b6e', hlRose: '#5a2846' } },
  { id: 'peacock', name: 'Peacock Jewel', tokens: { dark: true, bg: '#0b191d', surface: '#12252b', surface2: '#1a333b', line: '#264650', text: '#e6f5f2', muted: '#90b4b0', accent: '#2dd4bf', accent2: '#fbbf24', accentText: '#05221e', ...darkStatus, hlSaffron: '#5e4a1c', hlGreen: '#1f5a45', hlBlue: '#1f4664', hlRose: '#5a2a40' } },
  { id: 'ember', name: 'Temple Ember', tokens: { dark: true, bg: '#141110', surface: '#1d1917', surface2: '#27211e', line: '#372e29', text: '#f1e6dc', muted: '#ab9a8c', accent: '#ffb347', accent2: '#fb7185', accentText: '#1d1204', ...darkStatus, hlSaffron: '#6b4a14', hlGreen: '#2d5233', hlBlue: '#28405c', hlRose: '#5c2b33' } },
  { id: 'contrast', name: 'High Contrast', tokens: { dark: true, bg: '#000000', surface: '#0d0d0d', surface2: '#1a1a1a', line: '#5a5a5a', text: '#ffffff', muted: '#d0d0d0', accent: '#ffd400', accent2: '#38bdf8', accentText: '#000000', ok: '#5dff8a', revisit: '#ffb000', danger: '#ff6b6b', hlSaffron: '#7a5a00', hlGreen: '#145c2a', hlBlue: '#1e3f7a', hlRose: '#6e1f45' } },
];

type EditableColorKey = Exclude<keyof ThemeTokens, 'dark' | 'accent2'>;

export const tokenGroups: Array<{ label: string; keys: Array<{ k: EditableColorKey; label: string }> }> = [
  { label: 'Background', keys: [{ k: 'bg', label: 'Page' }, { k: 'surface', label: 'Cards' }, { k: 'surface2', label: 'Subtle fill' }, { k: 'line', label: 'Borders' }] },
  { label: 'Text', keys: [{ k: 'text', label: 'Main text' }, { k: 'muted', label: 'Secondary text' }] },
  { label: 'Accent', keys: [{ k: 'accent', label: 'Accent' }, { k: 'accentText', label: 'Text on accent' }] },
  { label: 'Status', keys: [{ k: 'ok', label: 'Read' }, { k: 'revisit', label: 'Revisit' }, { k: 'danger', label: 'Delete' }] },
  { label: 'Highlights', keys: [{ k: 'hlSaffron', label: 'Saffron' }, { k: 'hlGreen', label: 'Green' }, { k: 'hlBlue', label: 'Blue' }, { k: 'hlRose', label: 'Rose' }] },
];

const vars: Record<EditableColorKey, string> = {
  bg: '--bg', surface: '--surface', surface2: '--surface-2', line: '--line', text: '--text', muted: '--muted',
  accent: '--accent', accentText: '--accent-text', ok: '--ok', revisit: '--revisit', danger: '--danger',
  hlSaffron: '--hl-saffron', hlGreen: '--hl-green', hlBlue: '--hl-blue', hlRose: '--hl-rose',
};

/** While the theme editor previews unsaved colours, the saved theme isn't re-applied over it. */
export const themePreview = { active: false };

export function applyTheme(t: ThemeTokens) {
  const s = document.documentElement.style;
  for (const [k, v] of Object.entries(vars)) s.setProperty(v, t[k as EditableColorKey]);
  const a2 = t.accent2 ?? (t.dark ? '#ec4899' : '#0d9488');
  s.setProperty('--accent-2', a2);
  s.setProperty('--on-status', t.dark ? t.bg : '#ffffff');
  s.setProperty('--accent-soft', `color-mix(in srgb, ${t.accent} ${t.dark ? 22 : 13}%, ${t.bg})`);
  s.setProperty('--accent2-soft', `color-mix(in srgb, ${a2} ${t.dark ? 22 : 13}%, ${t.bg})`);
  s.setProperty('--shadow', t.dark ? '0 2px 10px rgba(0,0,0,.45)' : '0 2px 6px rgba(90,50,20,.05), 0 8px 24px rgba(90,50,20,.07)');
  s.colorScheme = t.dark ? 'dark' : 'light';
  document.documentElement.dataset.theme = t.dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.bg);
}

const legacy: Record<string, string> = { light: 'marigold', dark: 'vrindavan' };
export function resolveTheme(id: string, custom: ThemeDef[], systemLight: string, systemDark: string, prefersDark: boolean): ThemeDef {
  const find = (x: string) => custom.find((c) => c.id === x) ?? presets.find((p) => p.id === (legacy[x] ?? x));
  if (id === 'system') return find(prefersDark ? systemDark : systemLight) ?? presets[prefersDark ? 8 : 0];
  return find(id) ?? presets[0];
}

// ---- WCAG contrast ----
function lum(hex: string) {
  const n = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export const bestOn = (bg: string) => (contrast('#000000', bg) >= contrast('#ffffff', bg) ? '#111111' : '#ffffff');
