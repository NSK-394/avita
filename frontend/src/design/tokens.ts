export interface ColorToken {
  name: string;
  cssVar: string;
  hex: string;
  rgb: readonly [number, number, number];
  hsl: string;
  group: 'brand' | 'surface' | 'status';
  role: string;
  neverUsedFor?: string;
}

export const COLOR_TOKENS = {
  // 2.1 Brand palette
  navy: {
    name: 'navy',
    cssVar: '--c-navy',
    hex: '#142B49',
    rgb: [20, 43, 73] as const,
    hsl: '214 57% 18%',
    group: 'brand' as const,
    role: 'Primary. Headings, primary button, selected-state borders, logo shield',
  },
  deep: {
    name: 'deep',
    cssVar: '--c-deep',
    hex: '#0D1D33',
    rgb: [13, 29, 51] as const,
    hsl: '215 59% 13%',
    group: 'brand' as const,
    role: 'Page background behind the photo, footer, scrim base',
  },
  gov: {
    name: 'gov',
    cssVar: '--c-gov',
    hex: '#174A7C',
    rgb: [23, 74, 124] as const,
    hsl: '210 69% 29%',
    group: 'brand' as const,
    role: 'Government blue. Links, focus ring, hover borders',
  },
  gold: {
    name: 'gold',
    cssVar: '--c-gold',
    hex: '#B08D57',
    rgb: [176, 141, 87] as const,
    hsl: '36 36% 52%',
    group: 'brand' as const,
    role: 'Accent only: dividers, selection markers, button underline, logo outline',
    neverUsedFor: 'Small text on ivory or white (2.84:1 on ivory)',
  },
  'gold-dark': {
    name: 'gold-dark',
    cssVar: '--c-gold-dark',
    hex: '#86683A',
    rgb: [134, 104, 58] as const,
    hsl: '36 40% 38%',
    group: 'brand' as const,
    role: 'Gold when it must be text on ivory or white',
  },
  'gold-light': {
    name: 'gold-light',
    cssVar: '--c-gold-light',
    hex: '#D9C294',
    rgb: [217, 194, 148] as const,
    hsl: '40 48% 72%',
    group: 'brand' as const,
    role: 'Gold when it must be text on navy or deep',
  },
  ivory: {
    name: 'ivory',
    cssVar: '--c-ivory',
    hex: '#F7F5EF',
    rgb: [247, 245, 239] as const,
    hsl: '45 33% 95%',
    group: 'brand' as const,
    role: 'Login workspace surface',
  },
  white: {
    name: 'white',
    cssVar: '--c-white',
    hex: '#FFFFFF',
    rgb: [255, 255, 255] as const,
    hsl: '0 0% 100%',
    group: 'brand' as const,
    role: 'Input fields, unselected role cards, logo figures',
  },

  // 2.2 Text and structure
  ink: {
    name: 'ink',
    cssVar: '--c-ink',
    hex: '#202B36',
    rgb: [32, 43, 54] as const,
    hsl: '210 25% 17%',
    group: 'surface' as const,
    role: 'Body text',
  },
  muted: {
    name: 'muted',
    cssVar: '--c-muted',
    hex: '#5C6A78',
    rgb: [92, 106, 120] as const,
    hsl: '210 13% 42%',
    group: 'surface' as const,
    role: 'Secondary text (replaces #667482)',
  },
  rule: {
    name: 'rule',
    cssVar: '--c-rule',
    hex: '#D9D3C3',
    rgb: [217, 211, 195] as const,
    hsl: '44 23% 81%',
    group: 'surface' as const,
    role: 'Hairlines and card borders on ivory',
  },
  'field-border': {
    name: 'field-border',
    cssVar: '--c-field-border',
    hex: '#CFC8B5',
    rgb: [207, 200, 181] as const,
    hsl: '44 22% 76%',
    group: 'surface' as const,
    role: 'Input borders at rest',
  },
  'field-hover': {
    name: 'field-hover',
    cssVar: '--c-field-hover',
    hex: '#9FA9B4',
    rgb: [159, 169, 180] as const,
    hsl: '211 12% 66%',
    group: 'surface' as const,
    role: 'Input borders on hover',
  },
  'pale-blue': {
    name: 'pale-blue',
    cssVar: '--c-pale-blue',
    hex: '#E6EEF7',
    rgb: [230, 238, 247] as const,
    hsl: '212 52% 94%',
    group: 'surface' as const,
    role: 'Selected role card background',
  },

  // 2.3 Status colours
  ok: {
    name: 'ok',
    cssVar: '--c-ok',
    hex: '#197B57',
    rgb: [25, 123, 87] as const,
    hsl: '158 66% 29%',
    group: 'status' as const,
    role: 'CONNECTED indicator only',
    neverUsedFor: 'Decoration',
  },
  amber: {
    name: 'amber',
    cssVar: '--c-amber',
    hex: '#C58A1B',
    rgb: [197, 138, 27] as const,
    hsl: '39 76% 44%',
    group: 'status' as const,
    role: 'SIMULATED indicator, demo notice accent',
    neverUsedFor: 'Text',
  },
  'amber-bg': {
    name: 'amber-bg',
    cssVar: '--c-amber-bg',
    hex: '#FFFCF4',
    rgb: [255, 252, 244] as const,
    hsl: '44 100% 98%',
    group: 'status' as const,
    role: 'Environment label and demo note background',
    neverUsedFor: 'Errors',
  },
  'amber-line': {
    name: 'amber-line',
    cssVar: '--c-amber-line',
    hex: '#E3D9BD',
    rgb: [227, 217, 189] as const,
    hsl: '44 40% 82%',
    group: 'status' as const,
    role: 'Environment label border',
  },
  err: {
    name: 'err',
    cssVar: '--c-err',
    hex: '#B3392F',
    rgb: [179, 57, 47] as const,
    hsl: '5 58% 44%',
    group: 'status' as const,
    role: 'Invalid input border, DISCONNECTED dot',
  },
  'err-text': {
    name: 'err-text',
    cssVar: '--c-err-text',
    hex: '#A8362D',
    rgb: [168, 54, 45] as const,
    hsl: '4 58% 42%',
    group: 'status' as const,
    role: 'Field error text',
  },
  'err-bg': {
    name: 'err-bg',
    cssVar: '--c-err-bg',
    hex: '#FDF3F2',
    rgb: [253, 243, 242] as const,
    hsl: '5 79% 97%',
    group: 'status' as const,
    role: 'Form-level error panel',
  },
} as const satisfies Record<string, ColorToken>;

export type ColorTokenName = keyof typeof COLOR_TOKENS;

export const TOKEN_LIST: readonly ColorToken[] = Object.values(COLOR_TOKENS);

export const STAGE_SCRIMS = {
  vignette: 'radial-gradient(130% 100% at 40% 40%, rgba(13,29,51,0) 52%, rgba(13,29,51,.50) 100%)',
  footerBase: 'linear-gradient(0deg, rgba(13,29,51,.80) 0, rgba(13,29,51,0) 16%)',
  panelJoin: 'linear-gradient(270deg, rgba(13,29,51,.50) 0, rgba(13,29,51,0) 28%)',
  textScrim: 'radial-gradient(80% 62% at 42% 36%, rgba(13,29,51,.88) 0, rgba(13,29,51,.78) 40%, rgba(13,29,51,.38) 72%, rgba(13,29,51,0) 100%)',
  blueGrade: 'rgba(23,74,124,.20)',
} as const;

export const ELEVATION_TOKENS = {
  focusRing: '0 0 0 1px rgb(var(--c-navy)), 0 0 0 4px rgb(var(--c-gov) / 0.16)',
  focusRingErr: '0 0 0 1px rgb(var(--c-err)), 0 0 0 4px rgb(var(--c-err) / 0.14)',
  outlineKbd: '2px solid rgb(var(--c-gov))',
} as const;

export interface ContrastCheckSpec {
  id: string;
  fg: ColorTokenName;
  bg: ColorTokenName;
  target: number;
  label: string;
  required: boolean;
}

export const CONTRAST_CHECKS: readonly ContrastCheckSpec[] = [
  { id: 'ink-on-ivory', fg: 'ink', bg: 'ivory', target: 4.5, label: 'ink on ivory', required: true },
  { id: 'navy-on-ivory', fg: 'navy', bg: 'ivory', target: 4.5, label: 'navy on ivory', required: true },
  { id: 'gov-on-ivory', fg: 'gov', bg: 'ivory', target: 4.5, label: 'gov on ivory', required: true },
  { id: 'muted-on-ivory', fg: 'muted', bg: 'ivory', target: 4.5, label: 'muted #5C6A78 on ivory', required: true },
  { id: 'muted-on-pale-blue', fg: 'muted', bg: 'pale-blue', target: 4.5, label: 'muted #5C6A78 on pale-blue', required: true },
  { id: 'gold-dark-on-ivory', fg: 'gold-dark', bg: 'ivory', target: 4.5, label: 'gold-dark on ivory', required: true },
  { id: 'ok-on-ivory', fg: 'ok', bg: 'ivory', target: 4.5, label: 'ok on ivory', required: true },
  { id: 'err-text-on-err-bg', fg: 'err-text', bg: 'err-bg', target: 4.5, label: 'err-text on err-bg', required: true },
  { id: 'white-on-navy', fg: 'white', bg: 'navy', target: 4.5, label: 'white on navy (primary button)', required: true },
  { id: 'gold-light-on-deep', fg: 'gold-light', bg: 'deep', target: 4.5, label: 'gold-light on deep', required: true },
  { id: 'gold-on-deep', fg: 'gold', bg: 'deep', target: 3.0, label: 'gold on deep (logo outline)', required: true },
  { id: 'gold-on-ivory', fg: 'gold', bg: 'ivory', target: 0, label: 'gold on ivory (decorative only)', required: false },
  { id: 'gold-on-white', fg: 'gold', bg: 'white', target: 3.0, label: 'gold on white (lines/icons only)', required: true },
];

export function relativeLuminance([r, g, b]: readonly [number, number, number]): number {
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function contrastRatio(
  fgRgb: readonly [number, number, number],
  bgRgb: readonly [number, number, number]
): number {
  const l1 = relativeLuminance(fgRgb);
  const l2 = relativeLuminance(bgRgb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

