import { useEffect, useState } from 'react';
import { Gamepad2 } from 'lucide-react';

interface GameArtworkProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

export function GameArtwork({ src, alt, title, className = '' }: GameArtworkProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#1C2842] to-[#111829] flex flex-col items-center justify-center gap-2 p-4 text-center ${className}`}
      >
        <Gamepad2 className="w-8 h-8 text-amber-400/80" />
        <span className="font-display font-bold text-sm text-slate-200">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
