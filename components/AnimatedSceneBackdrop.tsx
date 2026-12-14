import React from 'react';
import { StyleThemeId } from '../types';
import { normalizeStyleTheme } from '../utils/themes';

interface AnimatedSceneBackdropProps {
  bgTheme: StyleThemeId;
  uiMode?: 'light' | 'dark';
  viewMode?:
    | 'landing'
    | 'home'
    | 'game'
    | 'levels'
    | 'leaderboard'
    | 'souvenirs'
    | 'auth'
    | 'onboarding'
    | 'gacha';
}

const BACKDROP_GRADIENTS: Record<StyleThemeId, string> = {
  toybox: 'radial-gradient(ellipse at 50% 22%, #FFF9EE 0%, #F7EBDA 55%, #EAD9C1 100%)',
  nordic: 'linear-gradient(170deg, #E2E8F0 0%, #EEF2F7 50%, #F8FAFC 100%)',
  matcha: 'linear-gradient(170deg, #ECFDF5 0%, #F7FEE7 52%, #FEF9C3 100%)',
  sunset: 'linear-gradient(175deg, #FFEDD5 0%, #FFF1E6 48%, #FFE4E6 100%)',
  nebula: 'radial-gradient(ellipse at 50% 22%, #1D2554 0%, #0C122B 55%, #050814 100%)',
  cinnamoroll: 'linear-gradient(180deg, #CFEFFF 0%, #E7F6FF 52%, #FFF8FB 100%)',
  mymelody: 'linear-gradient(175deg, #FCE7F3 0%, #FFF0F6 54%, #DBEAFE 100%)',
  kuromi: 'radial-gradient(ellipse at 50% 24%, #2B1846 0%, #160D28 60%, #0A0714 100%)',
  pompompurin: 'linear-gradient(175deg, #FEF3C7 0%, #FFFBEB 55%, #FDE68A 100%)',
  pochacco: 'linear-gradient(170deg, #EFF6FF 0%, #F8FAFC 52%, #ECFDF5 100%)',
  hangyodon: 'linear-gradient(180deg, #CFFAFE 0%, #E6FFFA 50%, #99F6E4 100%)',
  hellokitty: 'linear-gradient(175deg, #FFE4E6 0%, #FFF7F8 52%, #EFF6FF 100%)',
  badtzmaru: 'radial-gradient(ellipse at 50% 22%, #1D2234 0%, #0E111A 58%, #07090F 100%)',
  sanrio_allstars: 'linear-gradient(160deg, #D5F2FF 0%, #FFFDF7 46%, #FFE3F1 84%, #EDE9FE 100%)',
};

const PHOTO_BG_MAP: Record<StyleThemeId, string> = {
  toybox: '/themes/toybox-bg.webp',
  nordic: '/themes/nordic-bg.webp',
  matcha: '/themes/matcha-bg.webp',
  sunset: '/themes/sunset-bg.webp',
  nebula: '/themes/nebula-bg.webp',
  cinnamoroll: '/themes/cinnamoroll-bg.webp',
  mymelody: '/themes/mymelody-bg.webp',
  kuromi: '/themes/kuromi-bg.webp',
  pompompurin: '/themes/pompompurin-bg.webp',
  pochacco: '/themes/pochacco-bg.webp',
  hangyodon: '/themes/hangyodon-bg.webp',
  hellokitty: '/themes/hellokitty-bg.webp',
  badtzmaru: '/themes/badtzmaru-bg.webp',
  sanrio_allstars: '/themes/sanrio_allstars-bg.webp',
};

const MOBILE_PHOTO_BG_MAP: Record<StyleThemeId, string> = {
  toybox: '/themes/mobile/toybox-bg-mobile.webp',
  nordic: '/themes/mobile/nordic-bg-mobile.webp',
  matcha: '/themes/mobile/matcha-bg-mobile.webp',
  sunset: '/themes/mobile/sunset-bg-mobile.webp',
  nebula: '/themes/mobile/nebula-bg-mobile.webp',
  cinnamoroll: '/themes/mobile/cinnamoroll-bg-mobile.webp',
  mymelody: '/themes/mobile/mymelody-bg-mobile.webp',
  kuromi: '/themes/mobile/kuromi-bg-mobile.webp',
  pompompurin: '/themes/mobile/pompompurin-bg-mobile.webp',
  pochacco: '/themes/mobile/pochacco-bg-mobile.webp',
  hangyodon: '/themes/mobile/hangyodon-bg-mobile.webp',
  hellokitty: '/themes/mobile/hellokitty-bg-mobile.webp',
  badtzmaru: '/themes/mobile/badtzmaru-bg-mobile.webp',
  sanrio_allstars: '/themes/mobile/sanrio_allstars-bg-mobile.webp',
};

/* Lightweight Shared SVG Primitives (100% GPU compositor animations, zero blur filters) */
const SparkleSvg: React.FC<{ color: string; className?: string; delay?: string }> = ({
  color,
  className = 'w-5 h-5',
  delay,
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`animate-backdrop-twinkle ${className}`}
    style={delay ? { animationDelay: delay } : undefined}
  >
    <path d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z" fill={color} />
  </svg>
);

const BubbleSvg: React.FC<{
  tint: string;
  stroke?: string;
  className?: string;
  delay?: string;
  anim?: string;
}> = ({
  tint,
  stroke = '#FFFFFF',
  className = 'w-5 h-5',
  delay,
  anim = 'animate-backdrop-bubble-rise',
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`${anim} ${className}`}
    style={delay ? { animationDelay: delay } : undefined}
  >
    <circle cx="12" cy="12" r="9" fill={tint} fillOpacity="0.22" stroke={stroke} strokeOpacity="0.78" strokeWidth="1.4" />
    <circle cx="9" cy="8.8" r="2.2" fill="#FFFFFF" fillOpacity="0.85" />
  </svg>
);

const HeartSvg: React.FC<{
  fill: string;
  stroke?: string;
  className?: string;
  delay?: string;
  anim?: string;
}> = ({
  fill,
  stroke = '#FFFFFF',
  className = 'w-5 h-5',
  delay,
  anim = 'animate-backdrop-float-up',
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`${anim} ${className}`}
    style={delay ? { animationDelay: delay } : undefined}
  >
    <path
      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
      fill={fill}
      fillOpacity="0.72"
      stroke={stroke}
      strokeWidth="1.2"
    />
  </svg>
);

const PetalSvg: React.FC<{ fill: string; className?: string; delay?: string }> = ({
  fill,
  className = 'w-4 h-4',
  delay,
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`animate-backdrop-petal-fall ${className}`}
    style={delay ? { animationDelay: delay } : undefined}
  >
    <path d="M12 3C7 7 5 13 12 21C19 13 17 7 12 3Z" fill={fill} fillOpacity="0.78" />
  </svg>
);

function renderThemeAmbientLayer(
  id: StyleThemeId,
  isNebulaSunEasterEgg: boolean,
  isNebulaMoonEasterEgg: boolean
): React.ReactNode {
  switch (id) {
    case 'cinnamoroll':
      return (
        <>
          <svg viewBox="0 0 96 48" className="animate-backdrop-cloud-glide absolute top-[8%] left-[5%] w-24 opacity-65">
            <path d="M22 38h52c8 0 14-5 14-12s-6-12-13-12c-2-8-10-12-19-10-5-5-16-4-20 4-8 0-14 5-14 12-7 1-11 6-11 11s5 7 11 7z" fill="#FFFFFF" fillOpacity="0.88" />
          </svg>
          <svg viewBox="0 0 96 48" className="animate-backdrop-cloud-glide absolute top-[14%] right-[4%] w-28 opacity-55" style={{ animationDelay: '3.2s' }}>
            <path d="M22 38h52c8 0 14-5 14-12s-6-12-13-12c-2-8-10-12-19-10-5-5-16-4-20 4-8 0-14 5-14 12-7 1-11 6-11 11s5 7 11 7z" fill="#FFFFFF" fillOpacity="0.82" />
          </svg>
          <SparkleSvg color="#38BDF8" className="absolute top-[24%] left-[12%] w-4 h-4 opacity-80" />
          <SparkleSvg color="#FDE047" className="absolute top-[11%] right-[16%] w-4 h-4 opacity-85" delay="1.3s" />
          <SparkleSvg color="#7DD3FC" className="absolute bottom-[26%] right-[9%] w-5 h-5 opacity-75" delay="2.1s" />
        </>
      );

    case 'mymelody':
      return (
        <>
          <PetalSvg fill="#F9A8D4" className="absolute top-[6%] left-[12%] w-4 h-4" />
          <PetalSvg fill="#FB7185" className="absolute top-[12%] right-[14%] w-3.5 h-3.5" delay="2.1s" />
          <PetalSvg fill="#FBCFE8" className="absolute top-[22%] left-[26%] w-4 h-4" delay="4.3s" />
          <PetalSvg fill="#F472B6" className="absolute top-[16%] right-[28%] w-3.5 h-3.5" delay="6.2s" />
          <HeartSvg fill="#F9A8D4" className="absolute bottom-[28%] left-[7%] w-5 h-5 opacity-75" />
          <HeartSvg fill="#7DD3FC" className="absolute bottom-[24%] right-[8%] w-4 h-4 opacity-70" delay="1.8s" />
        </>
      );

    case 'kuromi':
      return (
        <>
          {/* Playful Mini Gothic Bat Silhouettes + Lavender Sparks */}
          <svg viewBox="0 0 40 24" className="animate-backdrop-cloud-glide absolute top-[10%] left-[9%] w-9 opacity-70">
            <path d="M20 14c-4-6-11-9-18-6 3 4 2 8-1 10 6-1 11 1 15 4 2-3 6-3 8 0 4-3 9-5 15-4-3-2-4-6-1-10-7-3-14 0-18 6z" fill="#C084FC" fillOpacity="0.85" />
          </svg>
          <svg viewBox="0 0 40 24" className="animate-backdrop-cloud-glide absolute top-[15%] right-[10%] w-8 opacity-65" style={{ animationDelay: '4s' }}>
            <path d="M20 14c-4-6-11-9-18-6 3 4 2 8-1 10 6-1 11 1 15 4 2-3 6-3 8 0 4-3 9-5 15-4-3-2-4-6-1-10-7-3-14 0-18 6z" fill="#F472B6" fillOpacity="0.8" />
          </svg>
          <HeartSvg fill="#EC4899" stroke="#F5D0FE" className="absolute bottom-[24%] left-[8%] w-5 h-5 opacity-70" />
          <SparkleSvg color="#E879F9" className="absolute top-[25%] right-[14%] w-4 h-4 opacity-85" delay="0.9s" />
          <SparkleSvg color="#F472B6" className="absolute bottom-[28%] right-[8%] w-5 h-5 opacity-80" delay="2.2s" />
        </>
      );

    case 'pompompurin':
      return (
        <>
          <BubbleSvg tint="#F59E0B" stroke="#FEF3C7" className="absolute bottom-[22%] left-[8%] w-6 h-6" />
          <BubbleSvg tint="#FBBF24" stroke="#FFFBEB" className="absolute bottom-[28%] right-[9%] w-5 h-5" delay="1.6s" />
          <BubbleSvg tint="#D97706" stroke="#FEF3C7" className="absolute bottom-[16%] right-[19%] w-4 h-4" delay="3.1s" />
          <SparkleSvg color="#F59E0B" className="absolute top-[11%] left-[12%] w-5 h-5 opacity-85" />
          <SparkleSvg color="#FDE047" className="absolute top-[16%] right-[12%] w-4 h-4 opacity-85" delay="1.4s" />
          <SparkleSvg color="#FB923C" className="absolute top-[26%] right-[7%] w-4 h-4 opacity-70" delay="2.6s" />
        </>
      );

    case 'pochacco':
      return (
        <>
          <div
            className="animate-backdrop-caustic-sway absolute -top-8 left-[14%] w-24 h-[52vh] opacity-30"
            style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.85) 0%, transparent 100%)' }}
          />
          <BubbleSvg tint="#38BDF8" stroke="#FFFFFF" className="absolute bottom-[20%] left-[8%] w-5 h-5" />
          <BubbleSvg tint="#34D399" stroke="#FFFFFF" className="absolute bottom-[26%] right-[9%] w-6 h-6" delay="1.9s" />
          <SparkleSvg color="#EF4444" className="absolute top-[12%] left-[11%] w-4 h-4 opacity-75" />
          <SparkleSvg color="#10B981" className="absolute top-[15%] right-[11%] w-5 h-5 opacity-80" delay="1.2s" />
          <SparkleSvg color="#0EA5E9" className="absolute top-[28%] left-[7%] w-4 h-4 opacity-70" delay="2.5s" />
        </>
      );

    case 'hangyodon':
      return (
        <>
          {/* Underwater Caustic Sunbeams + Multi-Size Rising Ocean Bubbles */}
          <div
            className="animate-backdrop-caustic-sway absolute -top-10 left-[12%] w-28 h-[58vh]"
            style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(165,243,252,0.14) 55%, transparent 100%)' }}
          />
          <div
            className="animate-backdrop-caustic-sway absolute -top-10 right-[16%] w-20 h-[52vh]"
            style={{
              background: 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(153,246,228,0.12) 55%, transparent 100%)',
              animationDelay: '2.8s',
            }}
          />
          <BubbleSvg tint="#22D3EE" className="absolute bottom-[16%] left-[7%] w-7 h-7" />
          <BubbleSvg tint="#67E8F9" className="absolute bottom-[24%] left-[15%] w-4 h-4" delay="1.5s" />
          <BubbleSvg tint="#2DD4BF" className="absolute bottom-[18%] right-[8%] w-6 h-6" delay="0.8s" />
          <BubbleSvg tint="#38BDF8" className="absolute bottom-[30%] right-[16%] w-4 h-4" delay="2.7s" />
          <BubbleSvg tint="#99F6E4" className="absolute bottom-[36%] left-[9%] w-5 h-5" delay="4.1s" />
        </>
      );

    case 'hellokitty':
      return (
        <>
          {/* Floating Scarlet Bow Ribbon Silhouettes & Hearts */}
          <svg viewBox="0 0 36 24" className="animate-backdrop-drift-alt absolute top-[11%] left-[8%] w-8 opacity-72">
            <path d="M18 12c-5-7-13-7-14 0s9 7 14 0zm0 0c5-7 13-7 14 0s-9 7-14 0z" fill="#EF4444" fillOpacity="0.72" />
            <circle cx="18" cy="12" r="3.4" fill="#DC2626" />
          </svg>
          <HeartSvg fill="#FB7185" className="absolute top-[15%] right-[10%] w-5 h-5 opacity-75" />
          <HeartSvg fill="#F472B6" className="absolute bottom-[24%] left-[8%] w-4 h-4 opacity-70" delay="2.2s" />
          <SparkleSvg color="#FACC15" className="absolute top-[25%] right-[13%] w-4 h-4 opacity-85" delay="1.1s" />
          <SparkleSvg color="#3B82F6" className="absolute bottom-[26%] right-[8%] w-4 h-4 opacity-75" delay="2.4s" />
        </>
      );

    case 'badtzmaru':
      return (
        <>
          {/* Punk Neon Lightning Bolts & Electric Star Sparks */}
          <svg viewBox="0 0 24 24" className="animate-backdrop-neon-pulse absolute top-[12%] left-[9%] w-5 h-5">
            <path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#FACC15" />
          </svg>
          <svg viewBox="0 0 24 24" className="animate-backdrop-neon-pulse absolute top-[16%] right-[10%] w-5 h-5" style={{ animationDelay: '1.1s' }}>
            <path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="#38BDF8" />
          </svg>
          <SparkleSvg color="#FB7185" className="absolute bottom-[26%] left-[8%] w-5 h-5 opacity-85" delay="0.6s" />
          <SparkleSvg color="#FACC15" className="absolute bottom-[22%] right-[9%] w-5 h-5 opacity-85" delay="1.9s" />
        </>
      );

    case 'sanrio_allstars':
      return (
        <>
          <div
            className="animate-backdrop-aurora-sweep absolute inset-x-[-10%] top-0 h-[48vh]"
            style={{
              background:
                'radial-gradient(ellipse 85% 88% at 50% 0%, rgba(244,114,182,0.18) 0%, rgba(56,189,248,0.14) 36%, rgba(250,204,21,0.08) 58%, transparent 78%)',
            }}
          />
          <PetalSvg fill="#38BDF8" className="absolute top-[7%] left-[15%] w-4 h-4" />
          <PetalSvg fill="#F472B6" className="absolute top-[11%] right-[17%] w-4 h-4" delay="2.4s" />
          <HeartSvg fill="#F9A8D4" className="absolute top-[20%] left-[10%] w-5 h-5 opacity-80" />
          <HeartSvg fill="#7DD3FC" className="absolute top-[22%] right-[11%] w-5 h-5 opacity-80" delay="1.4s" />
          <SparkleSvg color="#FACC15" className="absolute bottom-[26%] left-[8%] w-5 h-5 opacity-90" delay="0.7s" />
          <SparkleSvg color="#A855F7" className="absolute bottom-[24%] right-[9%] w-5 h-5 opacity-85" delay="2.1s" />
        </>
      );

    case 'nebula':
      return (
        <>
          {/* Nebula Sun / Moon Light-Dark Easter Egg */}
          {isNebulaSunEasterEgg && (
            <div className="absolute top-[6%] right-[6%] sm:top-[8%] sm:right-[9%] w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40 opacity-95 transition-all duration-700">
              <div
                className="absolute -inset-6 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(253,224,71,0.52) 0%, rgba(251,191,36,0.18) 52%, transparent 74%)',
                }}
              />
              <img
                src="/tiles/nebula/sun.webp"
                alt=""
                className="relative w-full h-full object-contain drop-shadow-[0_0_24px_rgba(245,158,11,0.55)] animate-spin"
                style={{ animationDuration: '42s' }}
              />
            </div>
          )}
          {isNebulaMoonEasterEgg && (
            <div className="absolute top-[7%] right-[6%] sm:top-[9%] sm:right-[10%] w-20 h-20 sm:w-28 sm:h-28 md:w-36 md:h-36 opacity-95 transition-all duration-700 animate-backdrop-float-up">
              <div
                className="absolute -inset-6 rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(254,240,138,0.28) 0%, rgba(167,139,250,0.16) 52%, transparent 74%)',
                }}
              />
              <img
                src="/tiles/nebula/moon.webp"
                alt=""
                className="relative w-full h-full object-contain drop-shadow-[0_0_22px_rgba(254,240,138,0.45)]"
              />
            </div>
          )}
          {/* Twinkling Starfield + 2 Staggered Shooting Stars */}
          <div
            className="animate-backdrop-shooting-star absolute top-[14%] right-[24%] w-20 h-[2px] rounded-full"
            style={{ background: 'linear-gradient(90deg, rgba(255,255,255,0.95), transparent)' }}
          />
          <div
            className="animate-backdrop-shooting-star absolute top-[26%] left-[62%] w-16 h-[2px] rounded-full"
            style={{
              background: 'linear-gradient(90deg, rgba(125,211,252,0.95), transparent)',
              animationDelay: '4.2s',
            }}
          />
          <SparkleSvg color={isNebulaSunEasterEgg ? '#F59E0B' : '#38BDF8'} className="absolute top-[11%] left-[10%] w-5 h-5 opacity-90" />
          <SparkleSvg color="#FDE047" className="absolute top-[22%] left-[20%] w-3.5 h-3.5 opacity-80" delay="1.2s" />
          <SparkleSvg color="#C084FC" className="absolute bottom-[28%] left-[8%] w-4 h-4 opacity-85" delay="2.1s" />
          <SparkleSvg color="#38BDF8" className="absolute bottom-[22%] right-[10%] w-5 h-5 opacity-85" delay="0.7s" />
        </>
      );

    case 'sunset':
      return (
        <>
          <div
            className="animate-backdrop-caustic-sway absolute top-0 left-[18%] w-36 h-[48vh]"
            style={{ background: 'linear-gradient(180deg, rgba(253,186,116,0.34) 0%, transparent 100%)' }}
          />
          <BubbleSvg tint="#FB923C" stroke="#FFEDD5" className="absolute bottom-[20%] left-[8%] w-6 h-6" />
          <BubbleSvg tint="#F472B6" stroke="#FFE4E6" className="absolute bottom-[26%] right-[10%] w-5 h-5" delay="2.1s" />
          <SparkleSvg color="#F59E0B" className="absolute top-[13%] left-[11%] w-4 h-4 opacity-85" />
          <SparkleSvg color="#FB7185" className="absolute top-[16%] right-[12%] w-4 h-4 opacity-80" delay="1.5s" />
        </>
      );

    case 'matcha':
      return (
        <>
          {/* Gently Falling Kyoto Tea Leaves & Rising Warm Tea Steam Wisps */}
          <PetalSvg fill="#65A30D" className="absolute top-[7%] left-[13%] w-4 h-4" />
          <PetalSvg fill="#4ADE80" className="absolute top-[13%] right-[16%] w-3.5 h-3.5" delay="2.6s" />
          <PetalSvg fill="#FBBF24" className="absolute top-[18%] left-[25%] w-3.5 h-3.5" delay="5.1s" />
          <svg viewBox="0 0 24 48" className="animate-backdrop-steam-rise absolute bottom-[20%] left-[8%] w-6 h-12">
            <path d="M12 44C6 34 18 24 10 14C6 9 12 4 14 2" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          <svg viewBox="0 0 24 48" className="animate-backdrop-steam-rise absolute bottom-[22%] right-[9%] w-6 h-12" style={{ animationDelay: '2.4s' }}>
            <path d="M12 44C17 34 7 24 14 14C17 9 11 4 10 2" fill="none" stroke="#FEF9C3" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </>
      );

    case 'nordic':
      return (
        <>
          {/* Arctic Aurora Veil + Gently Falling Snow Crystals */}
          <div
            className="animate-backdrop-aurora-sweep absolute inset-x-[-10%] top-0 h-[46vh]"
            style={{
              background:
                'radial-gradient(ellipse 85% 88% at 50% 0%, rgba(56,189,248,0.14) 0%, rgba(45,212,191,0.12) 40%, rgba(191,219,254,0.06) 62%, transparent 78%)',
            }}
          />
          {[
            { cls: 'top-[6%] left-[12%] w-3.5 h-3.5', d: '0s' },
            { cls: 'top-[10%] left-[32%] w-3 h-3', d: '2.1s' },
            { cls: 'top-[8%] right-[16%] w-4 h-4', d: '1.1s' },
            { cls: 'top-[18%] right-[28%] w-3 h-3', d: '3.6s' },
            { cls: 'top-[16%] left-[20%] w-3.5 h-3.5', d: '5.2s' },
          ].map((f, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              className={`animate-backdrop-snow-fall absolute ${f.cls}`}
              style={{ animationDelay: f.d }}
            >
              <path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 14" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ))}
        </>
      );

    case 'toybox':
    default:
      return (
        <>
          {/* Playful Geometric Arcade Sparks & Enamel Blocks */}
          <svg viewBox="0 0 24 24" className="animate-backdrop-drift-alt absolute top-[11%] left-[10%] w-5 h-5 opacity-75">
            <rect x="4" y="4" width="16" height="16" rx="4" fill="#60A5FA" fillOpacity="0.55" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
          <svg viewBox="0 0 24 24" className="animate-backdrop-float-up absolute bottom-[24%] right-[9%] w-5 h-5 opacity-75">
            <rect x="5" y="5" width="14" height="14" rx="3.5" fill="#FBBF24" fillOpacity="0.58" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
          <SparkleSvg color="#F97316" className="absolute top-[15%] right-[11%] w-4 h-4 opacity-80" />
          <SparkleSvg color="#10B981" className="absolute bottom-[25%] left-[8%] w-5 h-5 opacity-75" delay="1.6s" />
        </>
      );
  }
}

/**
 * Calibrated Dual-Viewport Living Studio Backdrop:
 * - Desktop (`md:`+): Full-bleed 16:9 panoramic diorama with slow ambient drift.
 * - Mobile (`< 768px`): Dedicated native 9:16 portrait artwork via `<picture>` (zero seams, balanced top & bottom framing!).
 * - All 14 themes feature bespoke GPU-compositor-only ambient motion on BOTH desktop and mobile.
 */
const AnimatedSceneBackdrop: React.FC<AnimatedSceneBackdropProps> = ({
  bgTheme,
  uiMode,
  viewMode = 'home',
}) => {
  const id = normalizeStyleTheme(bgTheme);
  const photoBg = PHOTO_BG_MAP[id] || '/themes/toybox-bg.webp';
  const mobilePhotoBg = MOBILE_PHOTO_BG_MAP[id] || '/themes/mobile/toybox-bg-mobile.webp';
  const isPlaying = viewMode === 'game';
  const nativeDark = id === 'nebula' || id === 'kuromi' || id === 'badtzmaru';
  const isDark = uiMode ? uiMode === 'dark' : nativeDark;
  const isNebulaSunEasterEgg = id === 'nebula' && !isDark;
  const isNebulaMoonEasterEgg = id === 'nebula' && isDark;

  const bgGradient = isNebulaSunEasterEgg
    ? 'linear-gradient(165deg, #FEF3C7 0%, #FDE68A 26%, #BAE6FD 65%, #E0E7FF 100%)'
    : BACKDROP_GRADIENTS[id];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ background: bgGradient }}
    >
      {/* Full-Bleed Dual-Orientation Living Backdrop (9:16 Native Portrait on Mobile, 16:9 Panorama on Desktop) */}
      <picture className="absolute inset-0 block w-full h-full">
        <source media="(max-width: 767px)" srcSet={mobilePhotoBg} />
        <img
          src={photoBg}
          alt=""
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 animate-backdrop-responsive ${
            isNebulaSunEasterEgg
              ? 'opacity-30 saturate-150 brightness-125 mix-blend-soft-light'
              : isDark
              ? 'opacity-92 md:opacity-95'
              : 'opacity-96 md:opacity-95'
          } ${isPlaying ? 'scale-[1.03]' : 'scale-100'}`}
        />
      </picture>

      {/* Subtle Readability Contrast Veil */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: isNebulaSunEasterEgg
            ? 'radial-gradient(circle at 80% 16%, rgba(254,240,138,0.48) 0%, rgba(255,251,235,0.12) 48%, rgba(224,231,255,0.22) 100%)'
            : isDark
            ? 'radial-gradient(circle at 50% 42%, rgba(9,13,30,0.24) 0%, rgba(7,10,22,0.58) 100%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 52%, rgba(255,255,255,0.16) 100%)',
        }}
      />

      {/* Bespoke Per-Theme Ambient Effects across All 14 Themes (PC & Mobile!) */}
      {renderThemeAmbientLayer(id, isNebulaSunEasterEgg, isNebulaMoonEasterEgg)}
    </div>
  );
};

export default React.memo(AnimatedSceneBackdrop);
