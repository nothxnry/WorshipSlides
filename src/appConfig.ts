export { WORSHIP_FONTS as FONT_OPTIONS } from './fonts';

export const BACKGROUND_PRESETS = [
  { id: 'rain', name: 'Rain Window (Motion)', type: 'video', className: 'bg-sky-950' },
  { id: 'clouds', name: 'Drifting Clouds (Motion)', type: 'video', className: 'bg-blue-950' },
  { id: 'stars', name: 'Starfield Night (Motion)', type: 'video', className: 'bg-slate-950' },
  { id: 'waves', name: 'Ocean Waves (Motion)', type: 'video', className: 'bg-cyan-950' },
  { id: 'bokeh', name: 'Warm Bokeh (Motion)', type: 'video', className: 'bg-amber-950' },
  { id: 'aurora', name: 'Northern Lights (Motion)', type: 'video', className: 'bg-emerald-950' },
  { id: 'embers', name: 'Rising Embers (Motion)', type: 'video', className: 'bg-orange-950' },
  { id: 'dust', name: 'Golden Dust (Motion)', type: 'video', className: 'bg-stone-900' },
  { id: 'royal-indigo', name: 'Royal Indigo', type: 'color', className: 'bg-indigo-950', bgColor: '#1E1B4B' },
  { id: 'deep-ocean', name: 'Deep Sanctuary Blue', type: 'color', className: 'bg-blue-950', bgColor: '#0F172A' },
  { id: 'crimson-dusk', name: 'Crimson Dusk', type: 'color', className: 'bg-rose-950', bgColor: '#4C0519' },
  { id: 'forest-sage', name: 'Deep Forest', type: 'color', className: 'bg-emerald-950', bgColor: '#022C22' },
  { id: 'warm-parchment', name: 'Warm Parchment', type: 'color', className: 'bg-amber-50', bgColor: '#FFFBEB', isLight: true },
  { id: 'soft-sky', name: 'Morning Sky', type: 'color', className: 'bg-sky-50', bgColor: '#F0F9FF', isLight: true },
  { id: 'clean-light', name: 'Pure White', type: 'color', className: 'bg-white', bgColor: '#FFFFFF', isLight: true },
  { id: 'clean-dark', name: 'Pure Black', type: 'color', className: 'bg-neutral-950', bgColor: '#000000' },
];

export const CURRENT_APP_VERSION = '1.0.0';

export function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('ws_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {}
  return 'light';
}

export function getInitialPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) return JSON.parse(raw) as T;
  } catch {}
  return fallback;
}

export function parseVersion(v: string): number {
  const parts = (v || '0').replace(/[^0-9.]/g, '').split('.').map(Number);
  return (parts[0] || 0) * 10000 + (parts[1] || 0) * 100 + (parts[2] || 0);
}
