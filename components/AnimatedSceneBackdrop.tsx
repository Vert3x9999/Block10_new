import React from 'react';
import { StyleThemeId } from '../types';
import { normalizeStyleTheme } from '../utils/themes';

interface AnimatedSceneBackdropProps {
  bgTheme: StyleThemeId;
  uiMode?: 'light' | 'dark';
  viewMode?: 'landing' | 'home' | 'game' | 'levels' | 'leaderboard' | 'souvenirs' | 'auth' | 'onboarding' | 'gacha';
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

/**
 * Calibrated Dual-Viewport Living Studio Backdrop:
 * - Desktop (`md:`+): Full-bleed panoramic character-world diorama with gentle breathing drift.
 * - Mobile (`< 768px`): Crisp studio sky gradient + bottom-anchored uncropped vignette with smooth
 *   top mask fade so left/right peripheral props & clouds frame the mobile board cleanly!
 * - Zero raw emoji glyphs, zero heavy blur filters, pauses cleanly on app-paused & reduced-motion.
 */
const AnimatedSceneBackdrop: React.FC<AnimatedSceneBackdropProps> = ({
  bgTheme,
  uiMode,
  viewMode = 'home',
}) => {
  const id = normalizeStyleTheme(bgTheme);
  const photoBg = PHOTO_BG_MAP[id] || '/themes/toybox-bg.webp';
  const isPlaying = viewMode === 'game';
  const nativeDark = id === 'nebula' || id === 'kuromi' || id === 'badtzmaru';
  const isDark = uiMode ? uiMode === 'dark' : nativeDark;
  const isNebulaSunEasterEgg = id === 'nebula' && !isDark;
  const isNebulaMoonEasterEgg = id === 'nebula' && isDark;

  const sparkleColor =
    id === 'kuromi'
      ? '#F472B6'
      : id === 'badtzmaru'
      ? '#FACC15'
      : isNebulaSunEasterEgg
      ? '#F59E0B'
      : id === 'nebula'
      ? '#38BDF8'
      : id === 'mymelody' || id === 'hellokitty'
      ? '#FB7185'
      : id === 'pompompurin'
      ? '#F59E0B'
      : id === 'hangyodon'
      ? '#2DD4BF'
      : '#38BDF8';

  const bgGradient = isNebulaSunEasterEgg
    ? 'linear-gradient(165deg, #FEF3C7 0%, #FDE68A 26%, #BAE6FD 65%, #E0E7FF 100%)'
    : BACKDROP_GRADIENTS[id];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ background: bgGradient }}
    >
      {/* Desktop Widescreen Full Diorama Stage */}
      <img
        src={photoBg}
        alt=""
        decoding="async"
        className={`hidden md:block absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 animate-backdrop-drift-slow ${
          isNebulaSunEasterEgg ? 'opacity-28 saturate-150 brightness-125 mix-blend-soft-light' : 'opacity-95'
        } ${isPlaying ? 'scale-[1.03]' : 'scale-100'}`}
      />

      {/* Mobile Portrait Framing: Full atmospheric cover for scenic native themes, bottom-anchored vignette for Sanrio friend corners */}
      {id === 'toybox' || id === 'nordic' || id === 'matcha' || id === 'sunset' || id === 'nebula' ? (
        <img
          src={photoBg}
          alt=""
          decoding="async"
          className={`md:hidden absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ${
            isNebulaSunEasterEgg ? 'opacity-30 saturate-150 brightness-125 mix-blend-soft-light' : 'opacity-92'
          }`}
        />
      ) : (
        <div
          className="md:hidden absolute inset-x-0 bottom-0 h-[56dvh] flex items-end justify-center overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 34%, black 68%)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 34%, black 68%)',
          }}
        >
          <img
            src={photoBg}
            alt=""
            decoding="async"
            className={`w-[122%] max-w-none h-auto object-contain object-bottom ${
              isDark ? 'opacity-82' : 'opacity-95'
            }`}
          />
        </div>
      )}

      {/* Subtle Readability Contrast Veil */}
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: isNebulaSunEasterEgg
            ? 'radial-gradient(circle at 80% 16%, rgba(254,240,138,0.48) 0%, rgba(255,251,235,0.12) 48%, rgba(224,231,255,0.22) 100%)'
            : isDark
            ? 'radial-gradient(circle at 50% 42%, rgba(9,13,30,0.24) 0%, rgba(7,10,22,0.58) 100%)'
            : 'linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 52%, rgba(255,255,255,0.18) 100%)',
        }}
      />

      {/* Nebula Celestial Light/Dark Easter Egg: Radiant Sun in Light Mode · Glowing Crescent Moon in Dark Mode! */}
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

      {id === 'sanrio_allstars' && (
        <>
          {/* All-Stars Collector Pastel Crystal Hearts & Prismatic Light Shimmer */}
          <div
            className="absolute inset-0 pointer-events-none opacity-45"
            style={{
              background:
                'radial-gradient(circle at 18% 22%, rgba(56,189,248,0.16), transparent 36%), radial-gradient(circle at 82% 20%, rgba(244,114,182,0.18), transparent 38%), radial-gradient(circle at 50% 85%, rgba(250,204,21,0.12), transparent 44%)',
            }}
          />
          <svg
            viewBox="0 0 24 24"
            className="animate-backdrop-float-up absolute top-[18%] left-[18%] w-5 h-5 opacity-75"
          >
            <path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              fill="#F9A8D4"
              fillOpacity="0.65"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          </svg>
          <svg
            viewBox="0 0 24 24"
            className="animate-backdrop-float-up absolute top-[20%] right-[19%] w-5 h-5 opacity-75"
            style={{ animationDelay: '1.4s' }}
          >
            <path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              fill="#7DD3FC"
              fillOpacity="0.65"
              stroke="#FFFFFF"
              strokeWidth="1.2"
            />
          </svg>
        </>
      )}

      {/* Lightweight GPU SVG 4-Point Sparkles & Bokeh Bubbles (Zero Unicode Emoji / Zero Blur!) */}
      <svg
        viewBox="0 0 24 24"
        className="animate-backdrop-twinkle absolute top-[11%] left-[9%] w-5 h-5 opacity-75"
      >
        <path
          d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z"
          fill={sparkleColor}
          fillOpacity="0.85"
        />
      </svg>

      <svg
        viewBox="0 0 24 24"
        className="animate-backdrop-twinkle absolute top-[16%] right-[11%] w-4 h-4 opacity-70"
        style={{ animationDelay: '1.2s' }}
      >
        <path
          d="M12 2l2.1 6.7L21 11l-6.9 2.3L12 20l-2.1-6.7L3 11l6.9-2.3z"
          fill="#FDE047"
          fillOpacity="0.9"
        />
      </svg>

      <svg
        viewBox="0 0 24 24"
        className="animate-backdrop-float-up absolute bottom-[22%] left-[7%] w-6 h-6 opacity-60"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          fill={sparkleColor}
          fillOpacity="0.18"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="1.4"
        />
        <circle cx="9" cy="9" r="2.2" fill="#FFFFFF" fillOpacity="0.75" />
      </svg>

      <svg
        viewBox="0 0 24 24"
        className="animate-backdrop-float-up absolute bottom-[25%] right-[8%] w-5 h-5 opacity-65"
        style={{ animationDelay: '1.7s' }}
      >
        <circle
          cx="12"
          cy="12"
          r="8"
          fill={sparkleColor}
          fillOpacity="0.22"
          stroke="#FFFFFF"
          strokeOpacity="0.75"
          strokeWidth="1.4"
        />
        <circle cx="9.2" cy="9.2" r="2" fill="#FFFFFF" fillOpacity="0.8" />
      </svg>
    </div>
  );
};

export default AnimatedSceneBackdrop;
