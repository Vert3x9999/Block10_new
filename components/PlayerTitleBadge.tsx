import React from 'react';
import { getPlayerTitleMeta } from '../utils/titles';

interface PlayerTitleBadgeProps {
  titleId: string | null | undefined;
  lang: 'zh' | 'en';
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const PlayerTitleBadge: React.FC<PlayerTitleBadgeProps> = ({
  titleId,
  lang,
  size = 'sm',
  className = '',
}) => {
  const meta = getPlayerTitleMeta(titleId);
  if (!meta) return null;

  const sizeCls =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[10px] gap-0.5'
      : size === 'md'
      ? 'px-3 py-1 text-xs gap-1.5'
      : 'px-2 py-0.5 text-[11px] gap-1';

  return (
    <span
      className={`inline-flex items-center font-black rounded-full border whitespace-nowrap leading-none shadow-sm ${sizeCls} ${meta.bgClass} ${meta.textClass} ${meta.borderClass} ${className}`}
      title={lang === 'zh' ? meta.labelZh : meta.labelEn}
    >
      <span aria-hidden="true" className="text-[0.95em]">
        {meta.icon}
      </span>
      <span className="truncate max-w-[140px]">
        {lang === 'zh' ? meta.labelZh : meta.labelEn}
      </span>
    </span>
  );
};

export default React.memo(PlayerTitleBadge);
