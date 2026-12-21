import { useState } from 'react';
import { FiStar, FiTv, FiFilm, FiPlay } from 'react-icons/fi';

const MovieCard = ({ movie, onPropose }) => {
  const ratingStars = Math.round(movie.rating / 2);
  const [imageError, setImageError] = useState(false);

  return (
    <div className="glass-card overflow-hidden group hover:border-border-strong transition-all duration-300 flex flex-col sm:flex-row h-auto sm:h-52">
      {/* Poster */}
      <div className="w-full sm:w-36 h-52 sm:h-full flex-shrink-0 relative overflow-hidden bg-canvas border-r border-border flex items-center justify-center">
        {imageError ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-canvas/95 p-3 text-center relative">
            <span className="text-3xl mb-2">🎬</span>
            <span className="text-[10px] text-muted font-semibold leading-tight line-clamp-3 select-none">{movie.title}</span>
            {/* Rating overlay */}
            <div className="absolute top-2 left-2 bg-ink/45 backdrop-blur-md px-2 py-0.5 rounded-lg border border-border flex items-center gap-1">
              <FiStar className="text-mustard-text fill-amber-400" size={10} />
              <span className="text-[10px] font-bold text-ink">{movie.rating}</span>
            </div>
          </div>
        ) : (
          <>
            <img
              src={movie.poster}
              alt=""
              onError={() => setImageError(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
            {/* Rating overlay */}
            <div className="absolute top-2 left-2 bg-ink/45 backdrop-blur-md px-2 py-0.5 rounded-lg border border-border flex items-center gap-1">
              <FiStar className="text-mustard-text fill-amber-400" size={10} />
              <span className="text-[10px] font-bold text-ink">{movie.rating}</span>
            </div>
          </>
        )}
      </div>

      {/* Info Content */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="text-[9px] uppercase tracking-wider bg-surface-tint border border-border px-2 py-0.5 rounded-full text-faint font-bold">
              {movie.releaseYear}
            </span>
            <span className="text-[9px] uppercase tracking-wider bg-primary-soft border border-primary/30 px-2 py-0.5 rounded-full text-primary font-bold flex items-center gap-1">
              {movie.mediaType === 'tv' ? <FiTv size={9} /> : <FiFilm size={9} />}
              {movie.mediaType === 'tv' ? 'TV Show' : 'Movie'}
            </span>
          </div>

          <h3 className="font-display font-bold text-ink text-base truncate mb-1">
            {movie.title}
          </h3>

          <p className="text-faint text-xs line-clamp-3 leading-relaxed">
            {movie.overview}
          </p>
        </div>

        {/* Action Propose */}
        <div className="flex items-center justify-between border-t border-border pt-3 mt-auto">
          {/* Star ratings */}
          <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <FiStar
                key={i}
                size={12}
                className={i < ratingStars ? 'text-mustard-text fill-amber-400' : 'text-faint'}
              />
            ))}
          </div>

          <button
            onClick={() => onPropose({
              id: movie.id,
              title: movie.title,
              name: movie.title, // socket uses item.name or item.title
              emoji: movie.mediaType === 'tv' ? '📺' : '🎬',
              desc: movie.overview,
              link: `https://www.themoviedb.org/movie/${movie.id}`, // fallback details
              type: 'movie',
              poster: movie.poster,
              rating: movie.rating,
              releaseYear: movie.releaseYear,
            })}
            className="py-1.5 px-3 rounded-lg text-[11px] font-semibold bg-primary-soft text-primary border border-primary/30 hover:bg-primary-hover hover:text-ink hover:border-transparent transition-all duration-200 flex items-center gap-1"
          >
            <FiPlay size={10} />
            Propose Movie
          </button>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
