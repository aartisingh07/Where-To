import { useState, useEffect } from 'react';
import MovieFilters from './MovieFilters';
import MovieCard from './MovieCard';
import { movieService } from '../../services/movieService';
import { toast } from 'react-toastify';

const WatchLounge = ({ onPropose }) => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Initial load with default filters
  useEffect(() => {
    handleSearch({ genres: [], mood: 'feel-good', language: 'en' });
  }, []);

  const handleSearch = async (filters) => {
    setLoading(true);
    setHasSearched(true);
    try {
      const data = await movieService.discoverMovies(filters);
      setMovies(data.movies || []);
    } catch {
      toast.error('Failed to retrieve movies. Using fallback suggestions.');
      setMovies([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col p-6 md:p-8 overflow-y-auto max-w-5xl mx-auto w-full animate-fade-in">
      <div className="border-b border-hairline pb-5 mb-7">
        <span className="editorial-kicker block mb-1.5">Screening Guide</span>
        <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink mb-1">
          Watch Lounge
        </h2>
        <p className="text-ink-secondary text-sm">
          Browse films or series together, then put a contender up for a quick squad vote.
        </p>
      </div>

      {/* Filters */}
      <MovieFilters onSearch={handleSearch} loading={loading} />

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pb-8">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-52 w-full rounded-md bg-surface-alt border border-hairline animate-pulse"
            />
          ))}
        </div>
      ) : movies.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pb-8">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} onPropose={onPropose} />
          ))}
        </div>
      ) : hasSearched ? (
        <div className="editorial-card p-8 text-center max-w-md mx-auto">
          <p className="text-ink-secondary text-sm mb-4">
            No titles matched those filters.
          </p>
          <button
            onClick={() => handleSearch({ genres: [], mood: 'feel-good', language: 'en' })}
            className="btn-secondary text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : null}
    </div>
  );
};

export default WatchLounge;
