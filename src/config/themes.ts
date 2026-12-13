export type BestMeThemeId =
  | 'coral_pop'
  | 'sky_mint'
  | 'mango_sunset'
  | 'berry_rose';

export interface BestMeTheme {
  id: BestMeThemeId;
  name: string;
  subtitle: string;
  badge: string;
  canvas: string;
  canvasSoft: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  primaryBorder: string;
  secondary: string;
  secondaryDark: string;
  secondarySoft: string;
  secondaryBorder: string;
  heroGlowA: string;
  heroGlowB: string;
  swatches: [string, string, string, string];
}

export const BESTME_THEMES: BestMeTheme[] = [
  {
    id: 'coral_pop',
    name: 'Coral Pop & Aqua',
    subtitle: 'Φωτεινό κοραλλί με δροσερό τιρκουάζ — ζωντανό και νεανικό',
    badge: 'Προτεινόμενο',
    canvas: '#FFF9FB',
    canvasSoft: '#FFF2F6',
    primary: '#FF3D68',
    primaryHover: '#E62B55',
    primarySoft: '#FFE5EC',
    primaryBorder: '#FFB3C6',
    secondary: '#00B4D8',
    secondaryDark: '#007EA7',
    secondarySoft: '#E6FAFD',
    secondaryBorder: '#90E0EF',
    heroGlowA: '#FFE5EC',
    heroGlowB: '#E0F7FA',
    swatches: ['#FFF9FB', '#FF3D68', '#00B4D8', '#FFB703'],
  },
  {
    id: 'sky_mint',
    name: 'Sky Blue & Fresh Mint',
    subtitle: 'Καθαρό φωτεινό γαλάζιο & φρέσκια μέντα, σαν wellness app',
    badge: 'Δροσερό',
    canvas: '#F4F9FF',
    canvasSoft: '#EAF3FF',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    primarySoft: '#DBEAFE',
    primaryBorder: '#93C5FD',
    secondary: '#10B981',
    secondaryDark: '#047857',
    secondarySoft: '#ECFDF5',
    secondaryBorder: '#A7F3D0',
    heroGlowA: '#DBEAFE',
    heroGlowB: '#D1FAE5',
    swatches: ['#F4F9FF', '#2563EB', '#10B981', '#06B6D4'],
  },
  {
    id: 'mango_sunset',
    name: 'Mango & Tropical Teal',
    subtitle: 'Ηλιόλουστο μάνγκο με ζωηρό βεραμάν και ζεστή ενέργεια',
    badge: 'Ηλιόλουστο',
    canvas: '#FFFDF5',
    canvasSoft: '#FFF6E3',
    primary: '#FF6B2C',
    primaryHover: '#E5561A',
    primarySoft: '#FFE9DC',
    primaryBorder: '#FFC09F',
    secondary: '#06B6D4',
    secondaryDark: '#0E7490',
    secondarySoft: '#ECFEFF',
    secondaryBorder: '#A5F3FC',
    heroGlowA: '#FFEAD2',
    heroGlowB: '#DCFCE7',
    swatches: ['#FFFDF5', '#FF6B2C', '#06B6D4', '#F59E0B'],
  },
  {
    id: 'berry_rose',
    name: 'Berry Pink & Jade',
    subtitle: 'Φωτεινό ροζ σορμπέ με σμαραγδί — μοντέρνο pop στυλ',
    badge: 'Μοντέρνο Pop',
    canvas: '#FFF7FB',
    canvasSoft: '#FCEEF6',
    primary: '#EC4899',
    primaryHover: '#DB2777',
    primarySoft: '#FCE7F3',
    primaryBorder: '#F9A8D4',
    secondary: '#14B8A6',
    secondaryDark: '#0F766E',
    secondarySoft: '#F0FDFA',
    secondaryBorder: '#99F6E4',
    heroGlowA: '#FCE7F3',
    heroGlowB: '#CCFBF1',
    swatches: ['#FFF7FB', '#EC4899', '#14B8A6', '#F43F5E'],
  },
];

const THEME_STORAGE_KEY = 'bestme_theme_id';

export function getThemeById(id: string | null | undefined): BestMeTheme {
  return BESTME_THEMES.find((t) => t.id === id) ?? BESTME_THEMES[0];
}

export function loadSavedThemeId(): BestMeThemeId {
  if (typeof window === 'undefined') return 'coral_pop';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return getThemeById(saved).id;
  } catch {
    return 'coral_pop';
  }
}

export function applyBestMeTheme(themeId: BestMeThemeId): BestMeTheme {
  const theme = getThemeById(themeId);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.theme = theme.id;
    root.style.setProperty('--bm-canvas', theme.canvas);
    root.style.setProperty('--bm-canvas-soft', theme.canvasSoft);
    root.style.setProperty('--bm-primary', theme.primary);
    root.style.setProperty('--bm-primary-hover', theme.primaryHover);
    root.style.setProperty('--bm-primary-soft', theme.primarySoft);
    root.style.setProperty('--bm-primary-border', theme.primaryBorder);
    root.style.setProperty('--bm-secondary', theme.secondary);
    root.style.setProperty('--bm-secondary-dark', theme.secondaryDark);
    root.style.setProperty('--bm-secondary-soft', theme.secondarySoft);
    root.style.setProperty('--bm-secondary-border', theme.secondaryBorder);
    root.style.setProperty('--bm-hero-glow-a', theme.heroGlowA);
    root.style.setProperty('--bm-hero-glow-b', theme.heroGlowB);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme.canvas);
    }
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme.id);
    } catch {
      // ignore storage errors
    }
  }
  return theme;
}
