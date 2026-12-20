import { useState } from 'react';
import { Star, Tv, Film, Play } from 'lucide-react';

const MovieCard = ({ movie, onPropose }) => {
  const ratingStars = Math.round(movie.rating / 2);
  const [imageError, setImageError] = useState(false);

  return (
    <div className="editorial-card-hover overflow-hidden flex flex-col sm:flex-row h-auto sm:h-52">
      {/* Poster / Editorial Typographic Fallback */}
      <div className="w-full sm:w-36 h-48 sm:h-full flex-shrink-0 relative overflow-hidden bg-surface-alt border-b sm:border-b-0 sm:border-r border-hairline flex items-center justify-center">
        {imageError || !movie.poster ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center">
            <Film size={24} strokeWidth={1.5} className="text-terracotta mb-2" />
            <span className="text-[11px] font-serif text-ink-secondary leading-tight line-clamp-3 select-none">
              {movie.title}
            </span>
          </div>
        ) : (
          <img
            src={movie.poster}
            alt={movie.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        )}
        {/* Rating badge */}
        <div className="absolute top-2 left-2 bg-surface/95 px-2 py-0.5 rounded-sm border border-hairline flex items-center gap-1">
          <Star className="text-terracotta fill-terracotta" size={10} strokeWidth={1.5} />
          <span className="text-[11px] font-mono font-semibold text-ink">{movie.rating}</span>
        </div>
      </div>

      {/* Info Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            {movie.releaseYear && (
              <span className="badge-neutral font-mono">{movie.releaseYear}</span>
            )}
            <span className="badge-terracotta inline-flex items-center gap-1">
              {movie.mediaType === 'tv' ? (
                <Tv size={10} strokeWidth={1.5} />
              ) : (
                <Film size={10} strokeWidth={1.5} />
              )}
              {movie.mediaType === 'tv' ? 'Series' : 'Film'}
            </span>
          </div>

          <h3 className="font-serif font-semibold text-ink text-lg truncate mb-1">
            {movie.title}
          </h3>

          <p className="text-ink-secondary text-xs line-clamp-3 leading-relaxed">
            {movie.overview}
          </p>
        </div>

        {/* Action Propose */}
        <div className="flex items-center justify-between border-t border-hairline pt-3 mt-auto">
          <div className="flex items-center gap-0.5" aria-label={`Rated ${ratingStars} out of 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={12}
                strokeWidth={1.5}
                className={
                  i < ratingStars
                    ? 'text-terracotta fill-terracotta'
                    : 'text-hairline-strong'
                }
              />
            ))}
          </div>

          <button
            onClick={() =>
              onPropose({
                id: movie.id,
                title: movie.title,
                name: movie.title, // socket uses item.name or item.title
                emoji: movie.mediaType === 'tv' ? '📺' : '🎬',
                desc: movie.overview,
                link: `https://www.themoviedb.org/movie/${movie.id}`,
                type: 'movie',
                poster: movie.poster,
                rating: movie.rating,
                releaseYear: movie.releaseYear,
              })
            }
            className="btn-primary py-1.5 px-3 text-xs"
          >
            <Play size={11} strokeWidth={1.5} />
            Propose Title
          </button>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
