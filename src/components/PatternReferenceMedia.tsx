import React, { useEffect, useState } from 'react';
import { getPatternSourceMedia } from '../lib/storageService';

interface PatternReferenceMediaProps {
  mediaKey: string;
  ownerId: string | null;
  mimeType: string;
  page?: number;
  caption: string;
  loadingLabel: string;
  loadErrorLabel: string;
  className?: string;
}

export const PatternReferenceMedia: React.FC<PatternReferenceMediaProps> = ({
  mediaKey,
  ownerId,
  mimeType,
  page,
  caption,
  loadingLabel,
  loadErrorLabel,
  className = '',
}) => {
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setMediaUrl(null);
    setLoadError(false);

    getPatternSourceMedia(mediaKey, ownerId)
      .then((file) => {
        if (!active) return;
        if (!file) {
          setLoadError(true);
          return;
        }
        objectUrl = URL.createObjectURL(file);
        setMediaUrl(objectUrl);
      })
      .catch(() => {
        if (active) setLoadError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [mediaKey, ownerId]);

  if (loadError) {
    return (
      <p role="alert" className="text-xs text-[#FF85A1]">
        {loadErrorLabel}
      </p>
    );
  }
  if (!mediaUrl) {
    return (
      <p role="status" className="text-xs text-[#F5F3F7]/55">
        {loadingLabel}
      </p>
    );
  }

  return (
    <figure className={`overflow-hidden rounded-[6px] border border-white/[0.1] bg-[#111018] ${className}`}>
      {mimeType === 'application/pdf' && page ? (
        <iframe
          title={`${caption}, page ${page}`}
          src={`${mediaUrl}#page=${page}&toolbar=0&navpanes=0`}
          width="800"
          height="600"
          loading="lazy"
          className="block aspect-[4/3] w-full bg-white"
        />
      ) : mimeType.startsWith('image/') ? (
        <img
          src={mediaUrl}
          alt={caption}
          width="1200"
          height="900"
          loading="lazy"
          className="block max-h-[480px] w-full object-contain"
        />
      ) : null}
      <figcaption className="px-3 py-2 text-xs text-[#F5F3F7]/70">{caption}</figcaption>
    </figure>
  );
};
