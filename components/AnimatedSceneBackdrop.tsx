import React from 'react';
import { StyleThemeId } from '../types';
import { normalizeStyleTheme } from '../utils/themes';

interface AnimatedSceneBackdropProps {
  bgTheme: StyleThemeId;
  viewMode?: 'landing' | 'home' | 'game' | 'levels' | 'leaderboard' | 'souvenirs' | 'auth' | 'onboarding';
}

const BACKDROP_GRADIENTS: Record<StyleThemeId, string> = {
  toybox: 'radial-gradient(ellipse at 50% 18%, #FFF8EB 0%, #F7EBDA 55%, #EAD9C1 100%)',
  nordic: 'linear-gradient(160deg, #F5F8FC 0%, #E7EEF6 55%, #D9E3EE 100%)',
  matcha: 'linear-gradient(155deg, #F7FAF1 0%, #EAF2DF 55%, #D7E5C7 100%)',
  sunset: 'linear-gradient(175deg, #FFF5EC 0%, #FFE0CA 38%, #FEC8B4 72%, #F9B8C2 100%)',
  nebula: 'radial-gradient(ellipse at 50% 22%, #1D2554 0%, #0C122B 52%, #050814 100%)',
  cinnamoroll: 'linear-gradient(180deg, #CBEBFF 0%, #E6F6FF 48%, #FFF7FB 100%)',
  mymelody: 'linear-gradient(170deg, #FFE2F0 0%, #FFF0F7 52%, #E8F6FF 100%)',
  kuromi: 'radial-gradient(ellipse at 50% 24%, #2B1845 0%, #160F24 58%, #0B0812 100%)',
  pompompurin: 'linear-gradient(175deg, #FFFCE6 0%, #FEF0A8 54%, #FDE08B 100%)',
  pochacco: 'linear-gradient(165deg, #FFFFFF 0%, #F1F5F9 55%, #E2E8F0 100%)',
  hangyodon: 'linear-gradient(180deg, #B8F5ED 0%, #D9FCF6 46%, #8CE7DA 100%)',
  hellokitty: 'linear-gradient(170deg, #FFFDFD 0%, #FFEAEF 55%, #FFD7E0 100%)',
  badtzmaru: 'radial-gradient(ellipse at 50% 20%, #232738 0%, #12151F 55%, #07090E 100%)',
};

/**
 * Calibrated responsive living scene backdrop (GPU transform/opacity only, zero blur filters).
 * Tuned specifically for Mobile portrait (< 768px) focal balance as well as wide Desktop screens.
 */
const AnimatedSceneBackdrop: React.FC<AnimatedSceneBackdropProps> = ({ bgTheme, viewMode = 'home' }) => {
  const id = normalizeStyleTheme(bgTheme);
  const isPlaying = viewMode === 'game';

  const photoBg =
    id === 'cinnamoroll'
      ? '/themes/cinnamoroll-bg.webp'
      : id === 'nebula'
      ? '/themes/nebula-bg.webp'
      : id === 'toybox'
      ? '/themes/toybox-bg.webp'
      : null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{ background: BACKDROP_GRADIENTS[id] }}
    >
      {/* Mobile-portrait & Desktop calibrated scenic artwork layer (where provided) */}
      {photoBg && (
        <img
          src={photoBg}
          alt=""
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            id === 'nebula'
              ? 'object-[50%_30%] md:object-center opacity-75'
              : id === 'cinnamoroll'
              ? 'object-[50%_26%] md:object-center opacity-70 sm:opacity-80'
              : 'object-[50%_35%] md:object-center opacity-35'
          } ${isPlaying ? 'scale-105' : 'scale-100'}`}
        />
      )}

      {/* Portrait contrast veil so boards & cards stay crisp on phone screens */}
      <div
        className="absolute inset-0"
        style={{
          background:
            id === 'nebula' || id === 'kuromi' || id === 'badtzmaru'
              ? 'radial-gradient(circle at 50% 42%, rgba(9,13,30,0.22) 0%, rgba(7,10,22,0.58) 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.08) 48%, rgba(255,255,255,0.34) 100%)',
        }}
      />

      {/* Animated Living Accents — 100% GPU compositor-friendly (transform/opacity) */}
      {id === 'toybox' && (
        <>
          <div className="animate-backdrop-drift-slow absolute top-[6%] left-[4%] md:left-[9%] w-10 h-10 sm:w-14 sm:h-14 rounded-xl bg-amber-300/35 border-2 border-amber-500/25 rotate-[-14deg]" />
          <div className="animate-backdrop-drift-alt absolute top-[12%] right-[6%] md:right-[11%] w-8 h-8 sm:w-12 sm:h-12 rounded-xl bg-sky-300/35 border-2 border-sky-500/25 rotate-[18deg]" />
          <div className="animate-backdrop-float-up absolute bottom-[12%] left-[8%] md:left-[14%] w-9 h-9 rounded-xl bg-rose-300/30 border-2 border-rose-400/25 rotate-[10deg]" />
          <div className="animate-backdrop-drift-slow absolute bottom-[10%] right-[7%] md:right-[12%] w-11 h-11 rounded-2xl bg-emerald-300/30 border-2 border-emerald-500/25 rotate-[-10deg]" />
        </>
      )}

      {id === 'nordic' && (
        <>
          <svg
            viewBox="0 0 800 320"
            preserveAspectRatio="none"
            className="animate-backdrop-wave absolute bottom-0 inset-x-0 w-full h-[38vh] md:h-[42vh] opacity-55"
          >
            <path d="M0,190 Q210,90 420,170 T800,140 L800,320 L0,320 Z" fill="#CBD5E1" fillOpacity="0.48" />
            <path d="M0,230 Q260,150 520,210 T800,190 L800,320 L0,320 Z" fill="#BAE6FD" fillOpacity="0.32" />
          </svg>
          <div className="animate-backdrop-drift-slow absolute top-[8%] right-[8%] w-24 h-24 md:w-40 md:h-40 rounded-full border-2 border-sky-300/45" />
          <div className="animate-backdrop-drift-alt absolute top-[16%] left-[6%] w-16 h-16 md:w-28 md:h-28 rounded-full border border-slate-400/35" />
        </>
      )}

      {id === 'matcha' && (
        <>
          <div className="animate-backdrop-drift-slow absolute top-[7%] left-[6%] md:left-[12%] w-16 h-16 md:w-28 md:h-28 rounded-full bg-emerald-500/15 border border-emerald-600/20" />
          <div className="animate-backdrop-float-up absolute bottom-[14%] right-[7%] md:right-[12%] w-12 h-12 md:w-20 md:h-20 rounded-full bg-lime-400/20 border border-emerald-500/25" />
          <div className="animate-backdrop-drift-alt absolute top-[14%] right-[10%] w-6 h-10 rounded-full bg-emerald-600/20 rotate-[35deg]" />
          <div className="animate-backdrop-float-up absolute bottom-[22%] left-[9%] w-5 h-9 rounded-full bg-amber-500/20 rotate-[-28deg]" />
        </>
      )}

      {id === 'sunset' && (
        <>
          <div
            className="animate-backdrop-drift-slow absolute top-[8%] left-1/2 -translate-x-1/2 w-56 h-56 sm:w-80 sm:h-80 rounded-full opacity-80"
            style={{ background: 'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(249,115,22,0.18) 55%, transparent 74%)' }}
          />
          <svg
            viewBox="0 0 800 260"
            preserveAspectRatio="none"
            className="animate-backdrop-wave absolute bottom-0 inset-x-0 w-full h-[30vh] md:h-[34vh]"
          >
            <path d="M0,120 Q200,70 400,120 T800,110 L800,260 L0,260 Z" fill="#FB923C" fillOpacity="0.22" />
            <path d="M0,175 Q220,125 460,170 T800,160 L800,260 L0,260 Z" fill="#F43F5E" fillOpacity="0.18" />
          </svg>
        </>
      )}

      {id === 'nebula' && (
        <>
          <div className="animate-backdrop-twinkle absolute top-[10%] left-[12%] w-3.5 h-3.5 rounded-full bg-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.9)]" />
          <div className="animate-backdrop-twinkle absolute top-[18%] right-[14%] w-2.5 h-2.5 rounded-full bg-fuchsia-300 shadow-[0_0_10px_rgba(232,121,249,0.9)]" style={{ animationDelay: '1.1s' }} />
          <div className="animate-backdrop-twinkle absolute bottom-[22%] left-[14%] w-2.5 h-2.5 rounded-full bg-amber-200 shadow-[0_0_10px_rgba(253,224,71,0.85)]" style={{ animationDelay: '2.2s' }} />
          <div className="animate-backdrop-twinkle absolute bottom-[14%] right-[11%] w-3.5 h-3.5 rounded-full bg-cyan-200 shadow-[0_0_12px_rgba(165,243,252,0.9)]" style={{ animationDelay: '0.6s' }} />
          <div className="animate-backdrop-drift-slow absolute top-[6%] right-[10%] w-40 h-40 md:w-72 md:h-72 rounded-full border border-indigo-400/20" />
        </>
      )}

      {id === 'cinnamoroll' && (
        <>
          <div className="animate-backdrop-drift-slow absolute top-[7%] left-[4%] md:left-[8%] flex items-end opacity-80">
            <div className="w-12 h-9 rounded-full bg-white/85 shadow-sm" />
            <div className="w-16 h-12 -ml-5 rounded-full bg-white/90 shadow-sm" />
            <div className="w-11 h-8 -ml-4 rounded-full bg-white/85 shadow-sm" />
          </div>
          <div className="animate-backdrop-drift-alt absolute top-[14%] right-[4%] md:right-[10%] flex items-end opacity-75">
            <div className="w-10 h-8 rounded-full bg-white/85 shadow-sm" />
            <div className="w-14 h-11 -ml-4 rounded-full bg-white/90 shadow-sm" />
            <div className="w-9 h-7 -ml-3 rounded-full bg-white/85 shadow-sm" />
          </div>
          <div className="animate-backdrop-twinkle absolute bottom-[15%] left-[9%] text-sky-400 text-2xl font-black opacity-70">✦</div>
          <div className="animate-backdrop-twinkle absolute bottom-[20%] right-[9%] text-pink-400 text-xl font-black opacity-75" style={{ animationDelay: '1.3s' }}>✦</div>
        </>
      )}

      {id === 'mymelody' && (
        <>
          <div className="animate-backdrop-float-up absolute bottom-[14%] left-[8%] w-8 h-8 rounded-full bg-pink-300/45 border border-white/80" />
          <div className="animate-backdrop-float-up absolute bottom-[22%] right-[8%] w-7 h-7 rounded-full bg-sky-300/45 border border-white/80" style={{ animationDelay: '1.8s' }} />
          <div className="animate-backdrop-drift-slow absolute top-[9%] left-[7%] text-pink-400/75 text-2xl">✿</div>
          <div className="animate-backdrop-drift-alt absolute top-[13%] right-[9%] text-sky-400/75 text-2xl">✿</div>
          <div className="animate-backdrop-twinkle absolute top-[28%] right-[6%] text-rose-400/70 text-lg">♥</div>
        </>
      )}

      {id === 'kuromi' && (
        <>
          <div className="animate-backdrop-drift-slow absolute top-[8%] left-[7%] text-pink-400/70 text-2xl font-black">★</div>
          <div className="animate-backdrop-drift-alt absolute top-[12%] right-[8%] text-purple-300/70 text-2xl font-black">♦</div>
          <div className="animate-backdrop-float-up absolute bottom-[16%] left-[10%] text-pink-400/65 text-xl">♥</div>
          <div className="animate-backdrop-twinkle absolute bottom-[18%] right-[10%] w-4 h-4 rotate-45 bg-pink-400/60" />
          <div className="animate-backdrop-drift-slow absolute top-[5%] right-[14%] w-36 h-36 md:w-56 md:h-56 rounded-full border border-pink-500/20" />
        </>
      )}

      {id === 'pompompurin' && (
        <>
          <svg
            viewBox="0 0 800 260"
            preserveAspectRatio="none"
            className="animate-backdrop-wave absolute bottom-0 inset-x-0 w-full h-[26vh] opacity-65"
          >
            <path d="M0,120 Q220,75 440,120 T800,105 L800,260 L0,260 Z" fill="#D97706" fillOpacity="0.16" />
          </svg>
          <div className="animate-backdrop-drift-slow absolute top-[8%] left-[7%] w-10 h-10 rounded-full bg-amber-800/15 border-2 border-amber-900/20" />
          <div className="animate-backdrop-float-up absolute bottom-[16%] right-[9%] text-amber-700/55 text-2xl">★</div>
          <div className="animate-backdrop-twinkle absolute top-[14%] right-[8%] text-amber-600/65 text-xl">✦</div>
        </>
      )}

      {id === 'pochacco' && (
        <>
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(135deg, rgba(148,163,184,0.22) 0px, rgba(148,163,184,0.22) 2px, transparent 2px, transparent 36px)',
            }}
          />
          <div className="animate-backdrop-drift-slow absolute top-[9%] left-[6%] w-12 h-12 rounded-2xl border-4 border-red-500/35 rotate-[-10deg]" />
          <div className="animate-backdrop-drift-alt absolute bottom-[14%] right-[8%] w-12 h-12 rounded-full border-4 border-emerald-500/35" />
          <div className="animate-backdrop-twinkle absolute top-[15%] right-[9%] text-red-500/55 text-xl font-black">★</div>
        </>
      )}

      {id === 'hangyodon' && (
        <>
          <div className="animate-backdrop-float-up absolute bottom-[12%] left-[8%] w-9 h-9 rounded-full border-2 border-white/80 bg-cyan-200/35" />
          <div className="animate-backdrop-float-up absolute bottom-[18%] left-[18%] w-5 h-5 rounded-full border-2 border-white/80 bg-white/30" style={{ animationDelay: '1.6s' }} />
          <div className="animate-backdrop-float-up absolute bottom-[14%] right-[10%] w-11 h-11 rounded-full border-2 border-white/80 bg-teal-200/35" style={{ animationDelay: '0.8s' }} />
          <div className="animate-backdrop-drift-slow absolute top-[11%] right-[9%] w-7 h-7 rounded-full border-2 border-rose-300/60 bg-rose-200/25" />
          <svg
            viewBox="0 0 800 240"
            preserveAspectRatio="none"
            className="animate-backdrop-wave absolute bottom-0 inset-x-0 w-full h-[24vh] opacity-60"
          >
            <path d="M0,120 Q200,80 420,120 T800,95 L800,240 L0,240 Z" fill="#0EA5E9" fillOpacity="0.16" />
          </svg>
        </>
      )}

      {id === 'hellokitty' && (
        <>
          <div className="animate-backdrop-drift-slow absolute top-[8%] left-[7%] text-red-500/55 text-2xl font-black">♥</div>
          <div className="animate-backdrop-drift-alt absolute top-[13%] right-[9%] text-blue-500/50 text-2xl font-black">★</div>
          <div className="animate-backdrop-float-up absolute bottom-[16%] left-[10%] w-8 h-8 rounded-full bg-red-400/25 border border-red-400/40" />
          <div className="animate-backdrop-twinkle absolute bottom-[18%] right-[9%] text-amber-400/75 text-2xl font-black">✦</div>
        </>
      )}

      {id === 'badtzmaru' && (
        <>
          <div className="animate-backdrop-twinkle absolute top-[10%] left-[8%] text-yellow-400/80 text-2xl font-black">⚡</div>
          <div className="animate-backdrop-twinkle absolute top-[15%] right-[10%] text-rose-400/75 text-2xl font-black" style={{ animationDelay: '0.9s' }}>✕</div>
          <div className="animate-backdrop-drift-slow absolute bottom-[16%] left-[9%] text-cyan-400/70 text-xl font-black">○</div>
          <div className="animate-backdrop-drift-alt absolute bottom-[14%] right-[9%] text-yellow-300/75 text-2xl font-black">★</div>
        </>
      )}
    </div>
  );
};

export default AnimatedSceneBackdrop;
