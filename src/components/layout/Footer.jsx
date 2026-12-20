import { Link } from 'react-router-dom';
import { FaGithub, FaInstagram, FaLinkedinIn, FaXTwitter, FaReddit } from 'react-icons/fa6';
import { BookOpen } from 'lucide-react';
import Logo from './Logo';

const socialLinks = [
  { name: 'GitHub', url: 'https://github.com/aartisingh07', icon: <FaGithub size={16} /> },
  { name: 'Instagram', url: 'https://www.instagram.com/sturartii.x_', icon: <FaInstagram size={16} /> },
  { name: 'LinkedIn', url: 'https://www.linkedin.com/in/aarti-singh-555ab827b/', icon: <FaLinkedinIn size={16} /> },
  { name: 'X', url: 'https://x.com/sturartii_x', icon: <FaXTwitter size={16} /> },
  { name: 'Reddit', url: 'https://www.reddit.com/user/ZealousidealOne1484/', icon: <FaReddit size={16} /> },
];

const Footer = () => {
  return (
    <footer className="w-full border-t border-hairline bg-surface py-6 px-4 mt-auto relative z-30">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
          <Logo className="w-5 h-5" />
          <div className="flex items-center gap-2">
            <span className="font-serif font-semibold text-ink text-base">Where To?</span>
            <span className="text-hairline-strong">·</span>
            <span className="text-ink-secondary text-xs">Stop asking. Start going.</span>
          </div>
          <span className="text-hairline-strong hidden sm:inline">·</span>
          <Link
            to="/guide"
            className="inline-flex items-center gap-1.5 text-xs text-olive font-semibold hover:underline"
          >
            <BookOpen size={13} strokeWidth={1.5} />
            Field Guide
          </Link>
        </div>

        <div className="flex items-center gap-2">
          {socialLinks.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              title={s.name}
              aria-label={s.name}
              className="p-2 rounded-[6px] bg-surface-alt border border-hairline text-ink-secondary hover:text-terracotta hover:border-terracotta-border transition-colors flex items-center justify-center"
            >
              {s.icon}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
