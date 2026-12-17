"use client";

import React, { useState } from "react";

interface GameThumbnailProps {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
}

export function GameThumbnail({
  src,
  alt,
  priority = false,
  className = "",
}: GameThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc = failedSrc === src ? "/images/thumbs/dots-and-boxes.webp" : src;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`w-full h-full object-cover object-center ${className}`}
    />
  );
}
