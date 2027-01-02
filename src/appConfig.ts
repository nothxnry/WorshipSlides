export const BACKGROUND_PRESETS = [
  { id: 'rain', name: 'Rain Window (Motion)', type: 'video', className: 'bg-sky-950' },
  { id: 'clouds', name: 'Drifting Clouds (Motion)', type: 'video', className: 'bg-blue-950' },
  { id: 'stars', name: 'Starfield Night (Motion)', type: 'video', className: 'bg-slate-950' },
  { id: 'waves', name: 'Ocean Waves (Motion)', type: 'video', className: 'bg-cyan-950' },
  { id: 'bokeh', name: 'Warm Bokeh (Motion)', type: 'video', className: 'bg-amber-950' },
  { id: 'aurora', name: 'Northern Lights (Motion)', type: 'video', className: 'bg-emerald-950' },
  { id: 'embers', name: 'Rising Embers (Motion)', type: 'video', className: 'bg-orange-950' },
  { id: 'dust', name: 'Golden Dust (Motion)', type: 'video', className: 'bg-stone-900' },
  { id: 'clean-light', name: 'Pure White', type: 'color', className: 'bg-white text-slate-900', isLight: true },
  { id: 'clean-dark', name: 'Deep Charcoal', type: 'color', className: 'bg-neutral-950 text-white' },
];

export { FONT_OPTIONS } from './fonts';
  { id: 'jost', name: 'Jost (Modern Clean)', className: 'font-display', family: "'Jost', sans-serif" },
  { id: 'inter', name: 'Inter (Crisp Sans)', className: 'font-sans', family: "'Inter', sans-serif" },
  { id: 'playfair', name: 'Playfair Display (Classic Serif)', className: 'font-serif', family: "'Playfair Display', Georgia, serif" },
  { id: 'georgia', name: 'Georgia (Traditional)', className: 'font-serif', family: "Georgia, serif" },
  { id: 'mono', name: 'JetBrains Mono (Code / Timer)', className: 'font-mono', family: "'JetBrains Mono', monospace" },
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
