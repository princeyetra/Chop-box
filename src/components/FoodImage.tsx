import { useState } from 'react';

interface FoodImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
}

export function FoodImage({
  src,
  alt,
  className = '',
  fallbackIcon = 'restaurant',
}: FoodImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-apricot text-light-on-primary-container ${className}`}
      >
        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
          {fallbackIcon}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
