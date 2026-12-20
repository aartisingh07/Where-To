const Logo = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M12 2.5C7.86 2.5 4.5 5.86 4.5 10C4.5 15.2 12 21.5 12 21.5C12 21.5 19.5 15.2 19.5 10C19.5 5.86 16.14 2.5 12 2.5Z"
      fill="var(--accent-terracotta-soft)"
      stroke="var(--accent-terracotta)"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="9" r="2" fill="var(--accent-olive)" />
    <path
      d="M12 11L9.5 14M12 11L14.5 14"
      stroke="var(--accent-olive)"
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <circle cx="9.5" cy="14" r="1.25" fill="var(--accent-terracotta)" />
    <circle cx="14.5" cy="14" r="1.25" fill="var(--accent-terracotta)" />
  </svg>
);

export default Logo;
