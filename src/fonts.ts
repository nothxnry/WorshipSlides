export interface WorshipFont {
  id: string;
  name: string;
  category: 'Sans' | 'Bold Display' | 'Serif' | 'Script & Mono';
  family: string;
  className: string;
}

export const WORSHIP_FONTS: WorshipFont[] = [
  // Modern Worship Sans (8)
  { id: 'backlit', name: 'Backlit Stage Glow (Translucent)', className: 'proj-font-backlit', family: "'Anton', 'Bebas Neue', sans-serif" },
  { id: 'display', name: 'Jost (Modern Worship)', category: 'Sans', family: "'Jost', sans-serif", className: 'proj-font-display' },
  { id: 'sans', name: 'Inter (Clean UI)', category: 'Sans', family: "'Inter', sans-serif", className: 'proj-font-sans' },
  { id: 'montserrat', name: 'Montserrat (Bold Geometric)', category: 'Sans', family: "'Montserrat', sans-serif", className: 'proj-font-montserrat' },
  { id: 'jakarta', name: 'Plus Jakarta Sans', category: 'Sans', family: "'Plus Jakarta Sans', sans-serif", className: 'proj-font-jakarta' },
  { id: 'dmsans', name: 'DM Sans (Soft Modern)', category: 'Sans', family: "'DM Sans', sans-serif", className: 'proj-font-dmsans' },
  { id: 'outfit', name: 'Outfit (Contemporary)', category: 'Sans', family: "'Outfit', sans-serif", className: 'proj-font-outfit' },
  { id: 'poppins', name: 'Poppins (Rounded)', category: 'Sans', family: "'Poppins', sans-serif", className: 'proj-font-poppins' },
  { id: 'raleway', name: 'Raleway (Elegant Thin)', category: 'Sans', family: "'Raleway', sans-serif", className: 'proj-font-raleway' },
  { id: 'bebas', name: 'Bebas Neue (Modern Worship Caps)', className: 'proj-font-bebas', family: "'Bebas Neue', sans-serif" },
  { id: 'oswald', name: 'Oswald (Bold Stage)', className: 'proj-font-oswald', family: "'Oswald', sans-serif" },
  { id: 'montserrat', name: 'Montserrat (Wide Modern)', className: 'proj-font-montserrat', family: "'Montserrat', sans-serif" },
  { id: 'anton', name: 'Anton (Heavy Impact)', className: 'proj-font-anton', family: "'Anton', sans-serif" },

  // Bold Impact / Sermon Headers (5)
  { id: 'oswald', name: 'Oswald (Tall Condensed)', category: 'Bold Display', family: "'Oswald', sans-serif", className: 'proj-font-oswald' },
  { id: 'bebas', name: 'Bebas Neue (All-Caps Impact)', category: 'Bold Display', family: "'Bebas Neue', sans-serif", className: 'proj-font-bebas' },
  { id: 'anton', name: 'Anton (Heavy Poster)', category: 'Bold Display', family: "'Anton', sans-serif", className: 'proj-font-anton' },
  { id: 'barlow', name: 'Barlow Condensed', category: 'Bold Display', family: "'Barlow Condensed', sans-serif", className: 'proj-font-barlow' },
  { id: 'syne', name: 'Syne (Artistic Bold)', category: 'Bold Display', family: "'Syne', sans-serif", className: 'proj-font-syne' },

  // Classic Hymn & Scripture Serifs (5)
  { id: 'serif', name: 'Playfair Display (Classic)', category: 'Serif', family: "'Playfair Display', serif", className: 'proj-font-serif' },
  { id: 'lora', name: 'Lora (Warm Scripture)', category: 'Serif', family: "'Lora', serif", className: 'proj-font-lora' },
  { id: 'merriweather', name: 'Merriweather (Editorial)', category: 'Serif', family: "'Merriweather', serif", className: 'proj-font-merriweather' },
  { id: 'cormorant', name: 'Cormorant Garamond', category: 'Serif', family: "'Cormorant Garamond', serif", className: 'proj-font-cormorant' },
  { id: 'cinzel', name: 'Cinzel (Majestic Title)', category: 'Serif', family: "'Cinzel', serif", className: 'proj-font-cinzel' },

  // Script & Mono (2)
  { id: 'caveat', name: 'Caveat (Handwritten Note)', category: 'Script & Mono', family: "'Caveat', cursive", className: 'proj-font-caveat' },
  { id: 'mono', name: 'JetBrains Mono', category: 'Script & Mono', family: "'JetBrains Mono', monospace", className: 'proj-font-mono' },
];
