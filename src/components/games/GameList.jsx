import { Play, Users, ExternalLink, Palette, Pencil, Eye, Crown, Dices } from 'lucide-react';

// `emoji` preserved for Socket.IO vote payloads
const games = [
  {
    id: 'skribbl',
    name: 'Skribbl.io',
    emoji: '🎨',
    desc: 'Draw and guess words in real-time. Hilarious and easy for any group size.',
    players: '2–12 Players',
    link: 'https://skribbl.io/',
    accent: 'terracotta',
  },
  {
    id: 'gartic',
    name: 'Gartic.io',
    emoji: '✏️',
    desc: 'A crisp drawing and guessing game with custom rooms and word packs.',
    players: '2–50 Players',
    link: 'https://gartic.io/',
    accent: 'olive',
  },
  {
    id: 'codenames',
    name: 'Codenames',
    emoji: '🕵️',
    desc: 'Split into two teams and link secret cards with clever one-word clues.',
    players: '4–12 Players',
    link: 'https://codenames.game/',
    accent: 'terracotta',
  },
  {
    id: 'chess',
    name: 'Chess.com',
    emoji: '👑',
    desc: 'Challenge someone in the room to a quick match while the rest kibitz.',
    players: '2 Players',
    link: 'https://www.chess.com/',
    accent: 'olive',
  },
  {
    id: 'ludo',
    name: 'Ludo King',
    emoji: '🎲',
    desc: 'Classic board game of dice rolls, shortcuts, and friendly rivalries.',
    players: '2–6 Players',
    link: 'https://ludoking.com/',
    accent: 'neutral',
  },
];

const GameIcon = ({ id }) => {
  const props = { size: 18, strokeWidth: 1.5 };
  switch (id) {
    case 'skribbl':
      return <Palette {...props} />;
    case 'gartic':
      return <Pencil {...props} />;
    case 'codenames':
      return <Eye {...props} />;
    case 'chess':
      return <Crown {...props} />;
    default:
      return <Dices {...props} />;
  }
};

const GameList = ({ onPropose }) => {
  return (
    <div className="flex-1 flex flex-col p-6 md:p-8 overflow-y-auto max-w-4xl mx-auto w-full animate-fade-in">
      <div className="border-b border-hairline pb-5 mb-7">
        <span className="editorial-kicker block mb-1.5">Tabletop &amp; Browser</span>
        <h2 className="font-serif font-semibold text-2xl sm:text-3xl text-ink mb-1">
          Game Lounge
        </h2>
        <p className="text-ink-secondary text-sm">
          Put a game on the ballot — the room gets 30 seconds to vote yes or pass.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pb-8">
        {games.map((game, index) => {
          const isTerracotta = game.accent === 'terracotta';
          const isOlive = game.accent === 'olive';
          return (
            <div
              key={game.id}
              className={`editorial-card-hover p-5 flex flex-col justify-between ${
                index === 0 ? 'md:col-span-2' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3.5 pb-3.5 border-b border-hairline">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-md border flex items-center justify-center flex-shrink-0 ${
                        isTerracotta
                          ? 'bg-terracotta-soft border-terracotta-border text-terracotta'
                          : isOlive
                          ? 'bg-olive-soft border-olive-border text-olive'
                          : 'bg-surface-alt border-hairline text-ink-secondary'
                      }`}
                    >
                      <GameIcon id={game.id} />
                    </div>
                    <div>
                      <span className="editorial-kicker block">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-serif font-semibold text-ink text-lg leading-snug">
                        {game.name}
                      </h3>
                    </div>
                  </div>

                  <span className="badge-neutral inline-flex items-center gap-1 flex-shrink-0">
                    <Users size={11} strokeWidth={1.5} />
                    {game.players}
                  </span>
                </div>

                <p className="text-ink-secondary text-sm leading-relaxed mb-5">{game.desc}</p>
              </div>

              <div className="flex gap-2.5 pt-2 border-t border-hairline">
                <button
                  onClick={() => onPropose(game)}
                  className="btn-primary flex-1 py-2 text-xs"
                >
                  <Play size={12} strokeWidth={1.5} />
                  Propose to Squad
                </button>
                <a
                  href={game.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  <span>Visit</span>
                  <ExternalLink size={12} strokeWidth={1.5} />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default GameList;
