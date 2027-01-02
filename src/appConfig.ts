export { WORSHIP_FONTS as FONT_OPTIONS } from './fonts';

export const BACKGROUND_PRESETS = [
  { id: 'rain', name: 'Rain Window (Motion)', type: 'video', className: 'bg-sky-950' },
  { id: 'clouds', name: 'Drifting Clouds (Motion)', type: 'video', className: 'bg-blue-950' },
  { id: 'jesus-names', name: 'Names of Jesus Matrix (Motion)', type: 'video', className: 'bg-neutral-950' },
  { id: 'golden-curtain', name: 'Golden Light Curtain (Motion)', type: 'video', className: 'bg-amber-950' },
  { id: 'bokeh', name: 'Warm Bokeh (Motion)', type: 'video', className: 'bg-amber-950' },
  { id: 'aurora', name: 'Northern Lights (Motion)', type: 'video', className: 'bg-emerald-950' },
  { id: 'embers', name: 'Rising Embers (Motion)', type: 'video', className: 'bg-orange-950' },
  { id: 'dust', name: 'Golden Dust (Motion)', type: 'video', className: 'bg-stone-900' },
  { id: 'cathedral-beams', name: 'Cathedral Light Beams', type: 'color', className: 'bg-cathedral', bgColor: '#0B1120' },
  { id: 'deep-ocean', name: 'Deep Sanctuary Blue', type: 'color', className: 'bg-blue-950', bgColor: '#0F172A' },
  { id: 'crimson-dusk', name: 'Crimson Dusk', type: 'color', className: 'bg-rose-950', bgColor: '#4C0519' },
  { id: 'forest-sage', name: 'Deep Forest', type: 'color', className: 'bg-emerald-950', bgColor: '#022C22' },
  { id: 'warm-parchment', name: 'Warm Parchment', type: 'color', className: 'bg-amber-50', bgColor: '#FFFBEB', isLight: true },
  { id: 'velvet-worship', name: 'Velvet Midnight', type: 'color', className: 'bg-velvet', bgColor: '#13091F' },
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
