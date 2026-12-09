import React, { useId } from 'react';
import { Lock } from 'lucide-react';

interface SouvenirArtProps {
  souvenirId: string;
  unlocked: boolean;
  size?: number;
  className?: string;
}

/**
 * Museum-grade bespoke 3D sculptural SVG illustrations for all 10 Block10 chapter souvenirs,
 * each individually crafted from its exact name and chapter lore.
 */
const SouvenirArt: React.FC<SouvenirArtProps> = ({
  souvenirId,
  unlocked,
  size = 64,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');

  const renderRelicSvg = () => {
    switch (souvenirId) {
      // 01. 創世方塊 — Glowing sapphire isometric cube with pure luminous golden core
      case 's_genesis_cube':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`gcTop-${uid}`} x1="20" y1="14" x2="80" y2="48" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#BAE6FD" />
                <stop offset="55%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
              <linearGradient id={`gcLeft-${uid}`} x1="16" y1="36" x2="50" y2="88" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
              <linearGradient id={`gcRight-${uid}`} x1="50" y1="48" x2="84" y2="88" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1E40AF" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <radialGradient id={`gcCore-${uid}`} cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="50%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="50" cy="88" rx="28" ry="6" fill="#38BDF8" opacity="0.24" />
            {/* Isometric Cube */}
            <polygon points="50,14 82,32 50,50 18,32" fill={`url(#gcTop-${uid})`} stroke="#E0F2FE" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="18,32 50,50 50,84 18,66" fill={`url(#gcLeft-${uid})`} stroke="#93C5FD" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points="82,32 50,50 50,84 82,66" fill={`url(#gcRight-${uid})`} stroke="#60A5FA" strokeWidth="1.2" strokeLinejoin="round" />
            {/* Glowing Genesis Inner Core */}
            <circle cx="50" cy="49" r="16" fill={`url(#gcCore-${uid})`} />
            <polygon points="50,37 61,43 61,55 50,61 39,55 39,43" fill="#FEF08A" fillOpacity="0.9" stroke="#FFFFFF" strokeWidth="1.3" />
            {/* Sparkles */}
            <circle cx="23" cy="20" r="2.2" fill="#BAE6FD" />
            <circle cx="80" cy="21" r="1.8" fill="#FEF08A" />
          </svg>
        );

      // 02. 黃金羅盤 — Ornate 24K brushed gold geometric compass
      case 's_golden_compass':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`cmpGold-${uid}`} x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <radialGradient id={`cmpDial-${uid}`} cx="0.4" cy="0.35" r="0.65">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#090D18" />
              </radialGradient>
            </defs>
            {/* Top Ring */}
            <circle cx="50" cy="14" r="6" stroke={`url(#cmpGold-${uid})`} strokeWidth="3.5" />
            {/* Outer Brass Case */}
            <circle cx="50" cy="54" r="34" fill={`url(#cmpGold-${uid})`} />
            <circle cx="50" cy="54" r="28" fill={`url(#cmpDial-${uid})`} stroke="#FDE68A" strokeWidth="1.4" />
            {/* Cardinal Ticks */}
            <path d="M50 28V33M50 75V80M24 54H29M71 54H76" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="50" cy="54" r="18" stroke="#F59E0B" strokeOpacity="0.35" strokeDasharray="3 3" strokeWidth="1.2" />
            {/* Sculpted Compass Rose Needle */}
            <polygon points="50,31 56,54 50,58 44,54" fill="#FDE047" stroke="#FEF9C3" strokeWidth="0.8" />
            <polygon points="50,77 56,54 50,50 44,54" fill="#38BDF8" fillOpacity="0.88" stroke="#BAE6FD" strokeWidth="0.8" />
            <circle cx="50" cy="54" r="4.5" fill="#FEF08A" stroke="#92400E" strokeWidth="1.6" />
          </svg>
        );

      // 03. 水晶稜鏡 — Faceted amethyst crystal refracting rainbow beam
      case 's_crystal_prism':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`prLeft-${uid}`} x1="25" y1="20" x2="52" y2="82" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#F5D0FE" />
                <stop offset="50%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#7E22CE" />
              </linearGradient>
              <linearGradient id={`prRight-${uid}`} x1="50" y1="18" x2="80" y2="82" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#E9D5FF" />
                <stop offset="55%" stopColor="#9333EA" />
                <stop offset="100%" stopColor="#4C1D95" />
              </linearGradient>
            </defs>
            {/* Incoming White Light Beam */}
            <path d="M6 58L38 48" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.92" />
            {/* Outgoing Refracted Rainbow Spectrum Rays */}
            <path d="M61 48L94 37" stroke="#F43F5E" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M62 51L94 47" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M62 54L94 57" stroke="#34D399" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M61 57L93 67" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
            {/* 3D Faceted Crystal Prism */}
            <polygon points="50,15 20,78 50,84" fill={`url(#prLeft-${uid})`} stroke="#F5D0FE" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="50,15 80,78 50,84" fill={`url(#prRight-${uid})`} stroke="#E9D5FF" strokeWidth="1.4" strokeLinejoin="round" />
            <polygon points="50,15 41,54 50,84 59,54" fill="#FFFFFF" fillOpacity="0.22" />
            {/* Internal Refractive Core */}
            <circle cx="50" cy="52" r="7.5" fill="#FFFFFF" fillOpacity="0.82" />
          </svg>
        );

      // 04. 遠古石板 — Carved granite monolith tablet with glowing grid runes
      case 's_placeholder_4':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`stBody-${uid}`} x1="22" y1="14" x2="78" y2="88" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#64748B" />
                <stop offset="50%" stopColor="#334155" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
              <linearGradient id={`stRune-${uid}`} x1="34" y1="30" x2="66" y2="70" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#67E8F9" />
                <stop offset="100%" stopColor="#FBBF24" />
              </linearGradient>
            </defs>
            {/* Monolith Stone Stele */}
            <path d="M27 24C27 17 37 13 50 13C63 13 73 17 73 24L77 83C77 86 74 88 70 88H30C26 88 23 86 23 83L27 24Z" fill={`url(#stBody-${uid})`} stroke="#94A3B8" strokeWidth="2" />
            {/* Recessed Ancient Frame */}
            <rect x="33" y="26" width="34" height="48" rx="4" fill="#0F172A" fillOpacity="0.65" stroke="#64748B" strokeWidth="1.3" />
            {/* Glowing Engraved 10x10 Pillar Runes */}
            <path d="M50 32V68M39 43H61M39 57H61" stroke={`url(#stRune-${uid})`} strokeWidth="2.4" strokeLinecap="round" />
            <rect x="44" y="44" width="12" height="12" rx="2" fill="#22D3EE" fillOpacity="0.28" stroke="#67E8F9" strokeWidth="1.6" />
            <circle cx="50" cy="50" r="2.3" fill="#FEF08A" />
            {/* Cracked chiseled notch */}
            <path d="M73 36L67 41L74 44" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );

      // 05. 星辰碎片 — Thawed radiant icy-cyan crystal star shard
      case 's_placeholder_5':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`sfMain-${uid}`} x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#67E8F9" />
                <stop offset="75%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
              <radialGradient id={`sfAura-${uid}`} cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#A5F3FC" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="50" cy="50" r="38" fill={`url(#sfAura-${uid})`} />
            {/* Secondary ice diamond */}
            <polygon points="50,24 62,38 76,50 62,62 50,76 38,62 24,50 38,38" fill="#BAE6FD" fillOpacity="0.45" />
            {/* Primary 4-point glacial crystal star */}
            <path d="M50 10L59 41L90 50L59 59L50 90L41 59L10 50L41 41L50 10Z" fill={`url(#sfMain-${uid})`} stroke="#E0F2FE" strokeWidth="1.6" strokeLinejoin="round" />
            {/* Crystal facet lines */}
            <path d="M50 10V90M10 50H90" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" />
            <circle cx="50" cy="50" r="6" fill="#FFFFFF" />
            <circle cx="24" cy="24" r="2.5" fill="#E0F2FE" />
            <circle cx="77" cy="26" r="2" fill="#BAE6FD" />
          </svg>
        );

      // 06. 虛空之鑰 — Ornate gilded violet-obsidian skeleton key with swirling rift eye
      case 's_placeholder_6':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`vkGold-${uid}`} x1="18" y1="18" x2="82" y2="82" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#E9D5FF" />
                <stop offset="45%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#4C1D95" />
              </linearGradient>
              <radialGradient id={`vkRift-${uid}`} cx="0.5" cy="0.5" r="0.5">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#C084FC" />
                <stop offset="100%" stopColor="#1E1B4B" />
              </radialGradient>
            </defs>
            {/* Key Shaft */}
            <path d="M46 46L81 81" stroke={`url(#vkGold-${uid})`} strokeWidth="8" strokeLinecap="round" />
            <path d="M46 46L81 81" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            {/* Key Teeth */}
            <path d="M64 64L56 72M74 74L64 84" stroke="#C084FC" strokeWidth="6" strokeLinecap="round" />
            <path d="M64 64L56 72M74 74L64 84" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
            {/* Ornate Key Bow */}
            <circle cx="34" cy="34" r="19" fill={`url(#vkGold-${uid})`} stroke="#FDE68A" strokeWidth="2.2" />
            <circle cx="34" cy="34" r="11.5" fill={`url(#vkRift-${uid})`} stroke="#F5D0FE" strokeWidth="1.4" />
            {/* Rift Star Core */}
            <path d="M34 25L36.3 31.7L43 34L36.3 36.3L34 43L31.7 36.3L25 34L31.7 31.7L34 25Z" fill="#FFFFFF" />
          </svg>
        );

      // 07. 時光沙漏 — Antique brass & crystal hourglass pouring golden sand
      case 's_placeholder_7':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`hgBrass-${uid}`} x1="22" y1="14" x2="78" y2="86" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="50%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <linearGradient id={`hgSand-${uid}`} x1="50" y1="30" x2="50" y2="82" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#EA580C" />
              </linearGradient>
            </defs>
            {/* Side Pillars */}
            <line x1="29" y1="20" x2="29" y2="80" stroke={`url(#hgBrass-${uid})`} strokeWidth="3.2" />
            <line x1="71" y1="20" x2="71" y2="80" stroke={`url(#hgBrass-${uid})`} strokeWidth="3.2" />
            {/* Glass Bulbs */}
            <path d="M32 22H68C68 38 56 47 50 50C56 53 68 62 68 78H32C32 62 44 53 50 50C44 47 32 38 32 22Z" fill="#BAE6FD" fillOpacity="0.22" stroke="#E0F2FE" strokeWidth="1.8" />
            {/* Upper & Lower Golden Sand */}
            <path d="M38 30H62C60 39 53 45 50 47C47 45 40 39 38 30Z" fill={`url(#hgSand-${uid})`} />
            <path d="M36 77C39 67 45 63 50 61C55 63 61 67 64 77H36Z" fill={`url(#hgSand-${uid})`} />
            {/* Falling Sand Stream */}
            <line x1="50" y1="48" x2="50" y2="63" stroke="#FEF08A" strokeWidth="2.4" strokeDasharray="3 2" strokeLinecap="round" />
            {/* Top & Bottom Brass Caps */}
            <rect x="22" y="13" width="56" height="8" rx="4" fill={`url(#hgBrass-${uid})`} stroke="#FEF9C3" strokeWidth="1" />
            <rect x="22" y="79" width="56" height="8" rx="4" fill={`url(#hgBrass-${uid})`} stroke="#FEF9C3" strokeWidth="1" />
          </svg>
        );

      // 08. 勝利獎盃 — Fiery crimson-gold champion chalice forged in blast flames
      case 's_placeholder_8':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`vcCup-${uid}`} x1="24" y1="18" x2="76" y2="86" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="45%" stopColor="#F59E0B" />
                <stop offset="85%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#991B1B" />
              </linearGradient>
              <linearGradient id={`vcFlame-${uid}`} x1="50" y1="8" x2="50" y2="42" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="55%" stopColor="#FB923C" />
                <stop offset="100%" stopColor="#EF4444" />
              </linearGradient>
            </defs>
            {/* Blast Flame Crown */}
            <path d="M50 10C56 18 62 22 59 31C64 27 65 21 63 17C70 23 70 34 61 40H39C30 34 30 23 37 17C35 21 36 27 41 31C38 22 44 18 50 10Z" fill={`url(#vcFlame-${uid})`} />
            {/* Handles */}
            <path d="M31 35C18 35 17 53 31 55" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M69 35C82 35 83 53 69 55" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
            {/* Chalice Bowl */}
            <path d="M29 31H71L66 56C64 65 57 70 50 70C43 70 36 65 34 56L29 31Z" fill={`url(#vcCup-${uid})`} stroke="#FEF08A" strokeWidth="1.6" />
            {/* Stem & Pedestal */}
            <rect x="45" y="69" width="10" height="11" fill="#D97706" />
            <rect x="31" y="79" width="38" height="9" rx="4" fill={`url(#vcCup-${uid})`} stroke="#FEF08A" strokeWidth="1.2" />
            {/* Star Emblem on Cup */}
            <path d="M50 41L52.6 47.4L59.5 48L54.2 52.4L55.9 59L50 55.4L44.1 59L45.8 52.4L40.5 48L47.4 47.4L50 41Z" fill="#FEF9C3" />
          </svg>
        );

      // 09. 無限之環 — Sculpted emerald-jade & gold Möbius infinity loop
      case 's_placeholder_9':
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`ilGrad-${uid}`} x1="12" y1="30" x2="88" y2="70" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#6EE7B7" />
                <stop offset="35%" stopColor="#10B981" />
                <stop offset="68%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#FBBF24" />
              </linearGradient>
            </defs>
            <ellipse cx="50" cy="52" rx="40" ry="22" fill="#10B981" opacity="0.14" />
            {/* Outer Infinity Ribbon */}
            <path
              d="M31 34C20 34 13 42 13 51C13 60 20 68 31 68C44 68 56 34 69 34C80 34 87 42 87 51C87 60 80 68 69 68C56 68 44 34 31 34Z"
              stroke={`url(#ilGrad-${uid})`}
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Inner Gold Specular Thread */}
            <path
              d="M31 34C20 34 13 42 13 51C13 60 20 68 31 68C44 68 56 34 69 34C80 34 87 42 87 51C87 60 80 68 69 68C56 68 44 34 31 34Z"
              stroke="#ECFDF5"
              strokeOpacity="0.65"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {/* Orbiting Gravity Motes */}
            <circle cx="50" cy="24" r="3" fill="#6EE7B7" />
            <circle cx="50" cy="78" r="2.5" fill="#FDE047" />
            <circle cx="84" cy="28" r="2" fill="#67E8F9" />
          </svg>
        );

      // 10. 大師皇冠 — Sovereign 5-spire 24K gold imperial crown studded with 4 gems
      case 's_placeholder_10':
      default:
        return (
          <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className}>
            <defs>
              <linearGradient id={`mcGold-${uid}`} x1="14" y1="20" x2="86" y2="82" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="40%" stopColor="#FBBF24" />
                <stop offset="80%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
              <radialGradient id={`mcHalo-${uid}`} cx="0.5" cy="0.45" r="0.5">
                <stop offset="0%" stopColor="#FDE047" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="50" cy="48" r="42" fill={`url(#mcHalo-${uid})`} />
            {/* Crown Spires & Band */}
            <path
              d="M15 70L11 35L30 50L50 22L70 50L89 35L85 70C85 75 79 79 50 79C21 79 15 75 15 70Z"
              fill={`url(#mcGold-${uid})`}
              stroke="#FEF08A"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Spire Pearls */}
            <circle cx="11" cy="33" r="4" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="50" cy="19" r="5.2" fill="#FEF9C3" stroke="#B45309" strokeWidth="1.4" />
            <circle cx="89" cy="33" r="4" fill="#FEF08A" stroke="#B45309" strokeWidth="1.2" />
            {/* Royal Velvet Rim Band */}
            <path d="M18 65C32 69 68 69 82 65" stroke="#92400E" strokeWidth="5.5" strokeLinecap="round" />
            {/* 4 Element Gems (Sapphire, Ruby, Emerald, Amethyst) */}
            <polygon points="50,48 56,56 50,64 44,56" fill="#F43F5E" stroke="#FECDD3" strokeWidth="1.3" />
            <circle cx="31" cy="60" r="4" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.2" />
            <circle cx="69" cy="60" r="4" fill="#10B981" stroke="#D1FAE5" strokeWidth="1.2" />
            <circle cx="50" cy="72" r="3" fill="#C084FC" stroke="#F3E8FF" strokeWidth="1" />
          </svg>
        );
    }
  };

  if (!unlocked) {
    return (
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <div className="opacity-20 grayscale brightness-75 contrast-125 pointer-events-none select-none">
          {renderRelicSvg()}
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 rounded-xl bg-slate-900/75 dark:bg-black/65 border border-white/15 flex items-center justify-center shadow-lg backdrop-blur-sm">
            <Lock size={14} className="text-slate-300" />
          </div>
        </div>
      </div>
    );
  }

  return renderRelicSvg();
};

export default React.memo(SouvenirArt);
