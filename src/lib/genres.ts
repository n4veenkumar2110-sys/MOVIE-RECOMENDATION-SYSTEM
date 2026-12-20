export interface GenreStyle {
  gradient: string;
  accent: string;
  secondary: string;
  hueBase: number;
}

const GENRE_HUES: Record<string, { h1: number; h2: number; accent: string; secondary: string }> = {
  Action: { h1: 14, h2: 350, accent: '#FF6A3D', secondary: '#FFB800' },
  Adventure: { h1: 36, h2: 162, accent: '#FFB800', secondary: '#00E5A3' },
  Animation: { h1: 168, h2: 45, accent: '#00E5A3', secondary: '#FFE14D' },
  Comedy: { h1: 48, h2: 18, accent: '#FFD43B', secondary: '#FF5C28' },
  Crime: { h1: 2, h2: 215, accent: '#FF5247', secondary: '#60A5FA' },
  Documentary: { h1: 158, h2: 192, accent: '#00E5A3', secondary: '#38BDF8' },
  Drama: { h1: 22, h2: 175, accent: '#FB923C', secondary: '#2DD4BF' },
  Family: { h1: 142, h2: 52, accent: '#4ADE80', secondary: '#FACC15' },
  Fantasy: { h1: 190, h2: 32, accent: '#22D3EE', secondary: '#FF9E2C' },
  Foreign: { h1: 12, h2: 150, accent: '#FF7043', secondary: '#34D399' },
  History: { h1: 32, h2: 8, accent: '#F59E0B', secondary: '#EA580C' },
  Horror: { h1: 355, h2: 24, accent: '#FF3B30', secondary: '#FF9500' },
  Music: { h1: 42, h2: 332, accent: '#FBBF24', secondary: '#FB7185' },
  Mystery: { h1: 172, h2: 208, accent: '#00E5A3', secondary: '#38BDF8' },
  Romance: { h1: 348, h2: 28, accent: '#FB7185', secondary: '#FBBF24' },
  'Science Fiction': { h1: 155, h2: 196, accent: '#00E5A3', secondary: '#38BDF8' },
  'TV Movie': { h1: 28, h2: 168, accent: '#FDBA74', secondary: '#5EEAD4' },
  Thriller: { h1: 8, h2: 166, accent: '#FF4F17', secondary: '#00E5A3' },
  War: { h1: 72, h2: 18, accent: '#D8FF3E', secondary: '#FF5C28' },
  Western: { h1: 26, h2: 4, accent: '#FF8A00', secondary: '#EF4444' },
};

const FALLBACK_HUE = { h1: 16, h2: 160, accent: '#FF4F17', secondary: '#00E5A3' };

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getGenreStyle(primaryGenre?: string): GenreStyle {
  const g = (primaryGenre && GENRE_HUES[primaryGenre]) || FALLBACK_HUE;
  return {
    gradient: `radial-gradient(circle at 18% 18%, hsl(${g.h1} 92% 54% / 0.48), transparent 58%), radial-gradient(circle at 86% 82%, hsl(${g.h2} 88% 48% / 0.4), transparent 62%), linear-gradient(155deg, hsl(${g.h1} 48% 14%) 0%, #090b0f 100%)`,
    accent: g.accent,
    secondary: g.secondary,
    hueBase: g.h1,
  };
}

/** Deterministic unique mesh poster style seeded from title, id, and primary genre */
export function getPosterStyle(title: string, id: number, primaryGenre?: string): GenreStyle {
  const g = (primaryGenre && GENRE_HUES[primaryGenre]) || FALLBACK_HUE;
  const seed = hashString(`${id}:${title}`);
  const shift1 = (seed % 34) - 17;
  const shift2 = ((seed >> 5) % 44) - 22;
  const x1 = 10 + (seed % 45);
  const y1 = 8 + ((seed >> 3) % 42);
  const x2 = 55 + ((seed >> 7) % 38);
  const y2 = 45 + ((seed >> 9) % 45);
  const angle = 120 + (seed % 90);
  const h1 = (g.h1 + shift1 + 360) % 360;
  const h2 = (g.h2 + shift2 + 360) % 360;
  const h3 = (h1 + 38 + (seed % 26)) % 360;

  return {
    gradient: `radial-gradient(circle at ${x1}% ${y1}%, hsl(${h1} 95% 56% / 0.58), transparent 56%), radial-gradient(circle at ${x2}% ${y2}%, hsl(${h2} 90% 48% / 0.48), transparent 58%), radial-gradient(circle at ${100 - x1}% ${100 - y2}%, hsl(${h3} 94% 58% / 0.34), transparent 52%), linear-gradient(${angle}deg, hsl(${h1} 46% 14%) 0%, hsl(${h2} 38% 10%) 55%, #08090d 100%)`,
    accent: `hsl(${h1} 98% 72%)`,
    secondary: `hsl(${h2} 95% 68%)`,
    hueBase: h1,
  };
}

export function getTitleInitial(title: string): string {
  const cleaned = title.replace(/^[^a-zA-Z0-9]+/, '');
  return (cleaned[0] ?? title[0] ?? '?').toUpperCase();
}
