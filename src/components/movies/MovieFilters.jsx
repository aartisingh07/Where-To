import { useState } from 'react';
import { SlidersHorizontal, Search, Sun, Flame, Sparkles, Award } from 'lucide-react';

const GENRES = [
  { id: 'action', label: 'Action' },
  { id: 'comedy', label: 'Comedy' },
  { id: 'romance', label: 'Romance' },
  { id: 'science_fiction', label: 'Sci-Fi' },
  { id: 'horror', label: 'Horror' },
  { id: 'drama', label: 'Drama' },
  { id: 'animation', label: 'Animation' },
];

const MOODS = [
  { id: 'feel-good', label: 'Feel-good', desc: 'Lighthearted, warm, and easy to watch' },
  { id: 'intense', label: 'Intense', desc: 'Thrilling, suspenseful, fast-paced' },
  { id: 'mind-bending', label: 'Mind-bending', desc: 'Twisty plots and mysteries' },
  { id: 'classic', label: 'Classics', desc: 'Critically acclaimed favorites' },
];

const MoodIcon = ({ id }) => {
  const props = { size: 16, strokeWidth: 1.5 };
  switch (id) {
    case 'feel-good':
      return <Sun {...props} />;
    case 'intense':
      return <Flame {...props} />;
    case 'mind-bending':
      return <Sparkles {...props} />;
    default:
      return <Award {...props} />;
  }
};

const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'Hindi' },
  { id: 'ko', label: 'Korean' },
  { id: 'es', label: 'Spanish' },
  { id: 'all', label: 'Any Language' },
];

const MovieFilters = ({ onSearch, loading }) => {
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [selectedMood, setSelectedMood] = useState('feel-good');
  const [selectedLanguage, setSelectedLanguage] = useState('en');

  const toggleGenre = (genreId) => {
    setSelectedGenres((prev) =>
      prev.includes(genreId) ? prev.filter((id) => id !== genreId) : [...prev, genreId]
    );
  };

  const handleSubmit = () => {
    onSearch({
      genres: selectedGenres,
      mood: selectedMood,
      language: selectedLanguage,
    });
  };

  return (
    <div className="editorial-card p-6 w-full mb-8 animate-fade-in">
      <div className="flex items-center gap-2 mb-5 border-b border-hairline pb-3.5">
        <SlidersHorizontal size={15} strokeWidth={1.5} className="text-terracotta" />
        <h3 className="font-serif font-semibold text-ink text-base">Filter the Catalog</h3>
      </div>

      <div className="space-y-6">
        {/* 1. Genres */}
        <div>
          <label className="editorial-kicker block mb-2.5">Genres</label>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((genre) => {
              const active = selectedGenres.includes(genre.id);
              return (
                <button
                  key={genre.id}
                  onClick={() => toggleGenre(genre.id)}
                  className={`px-3 py-1.5 rounded-sm text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-terracotta-soft border-terracotta text-terracotta'
                      : 'bg-surface border-hairline text-ink-secondary hover:bg-surface-hover hover:text-ink'
                  }`}
                >
                  {genre.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Moods & Languages */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Moods Column */}
          <div className="md:col-span-2">
            <label className="editorial-kicker block mb-2.5">Mood</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MOODS.map((mood) => {
                const active = selectedMood === mood.id;
                return (
                  <button
                    key={mood.id}
                    onClick={() => setSelectedMood(mood.id)}
                    className={`p-3 text-left rounded-md border transition-colors flex items-start gap-3 ${
                      active
                        ? 'bg-terracotta-soft border-terracotta text-ink'
                        : 'bg-surface-alt/50 border-hairline text-ink-secondary hover:bg-surface hover:text-ink'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex-shrink-0 ${
                        active ? 'text-terracotta' : 'text-ink-muted'
                      }`}
                    >
                      <MoodIcon id={mood.id} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-ink">{mood.label}</p>
                      <p className="text-[11px] text-ink-secondary leading-snug mt-0.5">
                        {mood.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Language Column */}
          <div>
            <label className="editorial-kicker block mb-2.5">Language</label>
            <div className="space-y-1.5">
              {LANGUAGES.map((lang) => {
                const active = selectedLanguage === lang.id;
                return (
                  <button
                    key={lang.id}
                    onClick={() => setSelectedLanguage(lang.id)}
                    className={`w-full px-3 py-2 text-left rounded-md border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-olive-soft border-olive-border text-olive'
                        : 'bg-surface-alt/50 border-hairline text-ink-secondary hover:bg-surface hover:text-ink'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="btn-primary w-full py-3 text-sm"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-onaccent/30 border-t-onaccent rounded-full animate-spin" />
          ) : (
            <>
              <Search size={15} strokeWidth={1.5} />
              Search Watch Catalog
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default MovieFilters;
