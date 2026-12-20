export interface MoodPreset {
  id: string;
  label: string;
  description: string;
  genres: string[];
  keywords: string[];
  defaultGenreFilter: string;
  minVotes: number;
  alpha: number;
}

export const MOOD_PRESETS: MoodPreset[] = [
  {
    id: 'mind-bending',
    label: 'Mind-bending',
    description: 'Twist-heavy sci-fi, dreams, memory, and paradoxes',
    genres: ['Science Fiction', 'Mystery', 'Thriller'],
    keywords: ['dream', 'time travel', 'memory', 'dystopia', 'reality', 'mind', 'twist', 'heist'],
    defaultGenreFilter: 'Science Fiction',
    minVotes: 250,
    alpha: 0.8,
  },
  {
    id: 'feel-good',
    label: 'Feel-good',
    description: 'Warm, funny, uplifting crowd-pleasers',
    genres: ['Comedy', 'Family', 'Music'],
    keywords: ['friendship', 'love', 'music', 'optimism', 'holiday', 'coming of age', 'dance'],
    defaultGenreFilter: 'Comedy',
    minVotes: 200,
    alpha: 0.75,
  },
  {
    id: 'edge-of-seat',
    label: 'Edge of your seat',
    description: 'High-stakes thrillers, chases, and tension',
    genres: ['Thriller', 'Action', 'Crime'],
    keywords: ['suspense', 'conspiracy', 'escape', 'chase', 'survival', 'assassin', 'spy'],
    defaultGenreFilter: 'Thriller',
    minVotes: 300,
    alpha: 0.8,
  },
  {
    id: 'family-night',
    label: 'Family night',
    description: 'Animated worlds and adventures for everyone',
    genres: ['Family', 'Animation', 'Adventure'],
    keywords: ['magic', 'friendship', 'animal', 'adventure', 'toy', 'fairy tale', 'family'],
    defaultGenreFilter: 'Family',
    minVotes: 200,
    alpha: 0.75,
  },
  {
    id: 'date-night',
    label: 'Date night',
    description: 'Romantic comedies, chemistry, and heartfelt dramas',
    genres: ['Romance', 'Comedy', 'Drama'],
    keywords: ['romance', 'love', 'relationship', 'wedding', 'new york', 'paris', 'soulmate'],
    defaultGenreFilter: 'Romance',
    minVotes: 150,
    alpha: 0.75,
  },
  {
    id: 'cry-it-out',
    label: 'Cry it out',
    description: 'Emotional dramas, loss, sacrifice, and catharsis',
    genres: ['Drama', 'History', 'War'],
    keywords: ['grief', 'sacrifice', 'illness', 'family relationships', 'war', 'redemption', 'loss'],
    defaultGenreFilter: 'Drama',
    minVotes: 250,
    alpha: 0.7,
  },
];
