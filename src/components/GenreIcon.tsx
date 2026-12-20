import {
  Clapperboard,
  Compass,
  Flame,
  Ghost,
  Heart,
  History,
  Laugh,
  Music,
  Rocket,
  Search,
  Shield,
  Sparkles,
  Swords,
  Tv,
  Users,
  Video,
} from 'lucide-react';

interface GenreIconProps {
  genre?: string;
  className?: string;
}

export function GenreIcon({ genre, className = 'h-4 w-4' }: GenreIconProps) {
  switch (genre) {
    case 'Action':
      return <Flame className={className} aria-hidden="true" />;
    case 'Adventure':
      return <Compass className={className} aria-hidden="true" />;
    case 'Animation':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'Comedy':
      return <Laugh className={className} aria-hidden="true" />;
    case 'Crime':
      return <Shield className={className} aria-hidden="true" />;
    case 'Documentary':
      return <Video className={className} aria-hidden="true" />;
    case 'Drama':
      return <Clapperboard className={className} aria-hidden="true" />;
    case 'Family':
      return <Users className={className} aria-hidden="true" />;
    case 'Fantasy':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'History':
      return <History className={className} aria-hidden="true" />;
    case 'Horror':
      return <Ghost className={className} aria-hidden="true" />;
    case 'Music':
      return <Music className={className} aria-hidden="true" />;
    case 'Mystery':
      return <Search className={className} aria-hidden="true" />;
    case 'Romance':
      return <Heart className={className} aria-hidden="true" />;
    case 'Science Fiction':
      return <Rocket className={className} aria-hidden="true" />;
    case 'TV Movie':
      return <Tv className={className} aria-hidden="true" />;
    case 'Thriller':
      return <Flame className={className} aria-hidden="true" />;
    case 'War':
      return <Swords className={className} aria-hidden="true" />;
    default:
      return <Clapperboard className={className} aria-hidden="true" />;
  }
}
