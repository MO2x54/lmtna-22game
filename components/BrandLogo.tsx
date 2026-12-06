interface BrandLogoProps {
  size?: 'sm' | 'md';
}

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';
  const textSize = size === 'sm' ? 'text-xl' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      <div
        className={`${iconSize} rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="w-6 h-6"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Balcony arch & warm gathering lantern */}
          <path
            d="M7 29V15.5C7 9.7 11.9 5 18 5C24.1 5 29 9.7 29 15.5V29"
            stroke="#FBBF24"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M4.5 29H31.5"
            stroke="#F59E0B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M18 5V11"
            stroke="#FDE68A"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M14.5 14.5L18 11L21.5 14.5L20 20.5H16L14.5 14.5Z"
            fill="#F59E0B"
          />
          <circle cx="18" cy="15.8" r="1.6" fill="#FEF3C7" />
        </svg>
      </div>
      <span className={`font-display font-extrabold tracking-tight text-white ${textSize}`}>
        لمّتنا
      </span>
    </div>
  );
}
