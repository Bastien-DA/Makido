import { useState } from 'react';

import { Icon, type IconName } from './Icon';

interface PictureProps {
  alt: string;
  className?: string;
  icon: IconName;
  src: null | string;
}

/** An image, replaced by a placeholder as long as its file does not exist */
export function Picture({
  alt,
  className = '',
  icon,
  src,
}: Readonly<PictureProps>) {
  const [loadedSrc, setLoadedSrc] = useState<null | string>(null);
  const isLoaded = src !== null && loadedSrc === src;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center text-[#a98474]">
          <Icon name={icon} className="size-2/5 max-h-32 max-w-32" />
        </div>
      )}
      {src !== null && (
        <img
          alt={alt}
          className={`absolute inset-0 size-full object-contain ${isLoaded ? '' : 'opacity-0'}`}
          src={src}
          onLoad={() => {
            setLoadedSrc(src);
          }}
        />
      )}
    </div>
  );
}
