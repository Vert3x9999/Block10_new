import React, { useEffect, useState } from 'react';
import {
  getCachedPlayerAvatar,
  fetchPlayerAvatar,
  subscribeAvatarUpdate,
} from '../utils/firebase';
import { isValidAvatarDataUrl } from '../utils/avatarUtils';

interface PlayerAvatarProps {
  uid?: string | null;
  nickname?: string | null;
  avatarColor?: string | null;
  /** Optional explicit preview URL (e.g. unsaved upload in AccountModal). When strictly undefined, fetches by uid. */
  srcOverride?: string | null;
  sizeClass?: string;
  textClass?: string;
  roundedClass?: string;
  className?: string;
}

const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  uid,
  nickname,
  avatarColor,
  srcOverride,
  sizeClass = 'w-10 h-10',
  textClass = 'text-sm',
  roundedClass = 'rounded-xl',
  className = '',
}) => {
  const hasOverride = srcOverride !== undefined;
  const [fetchedUrl, setFetchedUrl] = useState<string | null>(() => {
    if (hasOverride || !uid) return null;
    const cached = getCachedPlayerAvatar(uid);
    return cached === undefined ? null : cached;
  });

  useEffect(() => {
    if (hasOverride || !uid) return;
    let active = true;

    const cached = getCachedPlayerAvatar(uid);
    if (cached !== undefined) {
      setFetchedUrl(cached);
    } else {
      fetchPlayerAvatar(uid)
        .then((url) => {
          if (active) setFetchedUrl(url);
        })
        .catch(() => {
          if (active) setFetchedUrl(null);
        });
    }

    const unsub = subscribeAvatarUpdate(uid, (nextUrl) => {
      if (active) setFetchedUrl(nextUrl);
    });

    return () => {
      active = false;
      unsub();
    };
  }, [uid, hasOverride]);

  const resolvedUrl = hasOverride ? srcOverride : fetchedUrl;
  const safeUrl = isValidAvatarDataUrl(resolvedUrl) ? resolvedUrl : null;
  const initial = (nickname?.trim()[0] || 'B').toUpperCase();
  const bg = avatarColor && /^#[0-9a-fA-F]{6}$/.test(avatarColor) ? avatarColor : '#4f46e5';

  if (safeUrl) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800 ring-1 ring-black/5 dark:ring-white/10 ${className}`}
      >
        <img
          src={safeUrl}
          alt={nickname ? `${nickname} avatar` : 'Player avatar'}
          className="w-full h-full object-cover select-none"
          draggable={false}
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${roundedClass} ${textClass} flex items-center justify-center text-white font-bold shrink-0 select-none ${className}`}
      style={{ backgroundColor: bg }}
    >
      {initial}
    </div>
  );
};

export default PlayerAvatar;
