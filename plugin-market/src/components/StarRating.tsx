import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  showValue?: boolean;
}

export function StarRating({ rating, showValue = true }: StarRatingProps) {
  return (
    <span className="star-rating" aria-label={`评分 ${rating}`}>
      <Star className="star-icon" size={14} fill="currentColor" />
      {showValue && <span className="rating-value">{rating.toFixed(1)}</span>}
    </span>
  );
}
