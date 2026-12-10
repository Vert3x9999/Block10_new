import React, { useState, useRef, useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { StyleThemeId } from '../types';
import { getThemeClasses } from '../utils/themes';

export interface LogoPalette {
  name: string;
  cubes: [string, string, string, string];
  textGradient: string;
  glow: string;
  sparkle: string;
}

export const LOGO_PALETTES: LogoPalette[] = [
  {
    name: 'Prism Pop',
    cubes: ['#38bdf8', '#fbbf24', '#f43f5e', '#10b981'],
    textGradient: 'linear-gradient(125deg, #38bdf8 0%, #60a5fa 26%, #fbbf24 58%, #f43f5e 100%)',
    glow: 'rgba(56, 189, 248, 0.35)',
    sparkle: '#fde047',
  },
  {
    name: 'Solar Sunset',
    cubes: ['#fb7185', '#f59e0b', '#c084fc', '#fbbf24'],
    textGradient: 'linear-gradient(125deg, #fde047 0%, #fb923c 35%, #f43f5e 70%, #c084fc 100%)',
    glow: 'rgba(251, 146, 60, 0.36)',
    sparkle: '#fef08a',
  },
  {
    name: 'Aurora Crystal',
    cubes: ['#22d3ee', '#34d399', '#818cf8', '#38bdf8'],
    textGradient: 'linear-gradient(125deg, #6ee7b7 0%, #22d3ee 42%, #60a5fa 72%, #a78bfa 100%)',
    glow: 'rgba(52, 211, 153, 0.36)',
    sparkle: '#a5f3fc',
  },
  {
    name: 'Imperial Gold',
    cubes: ['#fcd34d', '#38bdf8', '#f59e0b', '#fb7185'],
    textGradient: 'linear-gradient(125deg, #fef08a 0%, #f59e0b 45%, #fb7185 82%, #38bdf8 100%)',
    glow: 'rgba(245, 158, 11, 0.38)',
    sparkle: '#fef08a',
  },
  {
    name: 'Cyber Berry',
    cubes: ['#e879f9', '#38bdf8', '#a855f7', '#2dd4bf'],
    textGradient: 'linear-gradient(125deg, #f0abfc 0%, #a855f7 38%, #38bdf8 78%, #2dd4bf 100%)',
    glow: 'rgba(192, 132, 252, 0.38)',
    sparkle: '#f5d0fe',
  },
  {
    name: 'Jade & Terracotta',
    cubes: ['#34d399', '#fb923c', '#38bdf8', '#fbbf24'],
    textGradient: 'linear-gradient(125deg, #34d399 0%, #2dd4bf 35%, #fbbf24 72%, #fb7185 100%)',
    glow: 'rgba(45, 212, 191, 0.35)',
    sparkle: '#fde68a',
  },
  {
    name: 'Royal Sapphire',
    cubes: ['#60a5fa', '#fcd34d', '#818cf8', '#34d399'],
    textGradient: 'linear-gradient(125deg, #93c5fd 0%, #6366f1 40%, #38bdf8 72%, #fcd34d 100%)',
    glow: 'rgba(99, 102, 241, 0.38)',
    sparkle: '#bae6fd',
  },
  {
    name: 'Sakura Mint',
    cubes: ['#f472b6', '#5eead4', '#fbbf24', '#a78bfa'],
    textGradient: 'linear-gradient(125deg, #f9a8d4 0%, #f472b6 36%, #fbbf24 68%, #5eead4 100%)',
    glow: 'rgba(244, 114, 182, 0.36)',
    sparkle: '#fde047',
  },
];

interface Block10LogoProps {
  paletteIndex: number;
  onCyclePalette?: () => void;
  variant?: 'hero' | 'compact';
  styleTheme?: StyleThemeId;
  hintText?: string;
}

const ToyCube: React.FC<{ color: string; size: number; className?: string; radius?: number }> = ({
  color,
  size,
  className = '',
  radius = 8,
}) => (
  <div
    className={`relative shrink-0 overflow-hidden ${className}`}
    style={{
      width: size,
      height: size,
      borderRadius: radius,
      background: `linear-gradient(145deg, ${color} 0%, ${color} 68%, rgba(0,0,0,0.22) 100%)`,
      backgroundColor: color,
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.52), inset 0 -4px 0 rgba(0,0,0,0.28), 0 8px 18px -4px ${color}88`,
    }}
  >
    {/* Crisp glossy top-left corner sheen (compositor-friendly, zero blur filter pass) */}
    <div className="pointer-events-none absolute top-[12%] left-[14%] w-[48%] h-[22%] rounded-full bg-white/40" />
  </div>
);

const FourPointStar: React.FC<{ color: string; size: number; className?: string }> = ({
  color,
  size,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z"
      fill={color}
    />
  </svg>
);

const Block10Logo: React.FC<Block10LogoProps> = ({
  paletteIndex,
  onCyclePalette,
  variant = 'hero',
  styleTheme = 'toybox',
  hintText,
}) => {
  const [morphing, setMorphing] = useState(false);
  const morphTimerRef = useRef<number | null>(null);
  const palette = LOGO_PALETTES[paletteIndex % LOGO_PALETTES.length];
  const themeCls = getThemeClasses(styleTheme);

  useEffect(() => {
    return () => {
      if (morphTimerRef.current !== null) window.clearTimeout(morphTimerRef.current);
    };
  }, []);

  const handleClick = () => {
    if (!onCyclePalette) return;
    setMorphing(true);
    onCyclePalette();
    if (morphTimerRef.current !== null) window.clearTimeout(morphTimerRef.current);
    morphTimerRef.current = window.setTimeout(() => {
      morphTimerRef.current = null;
      setMorphing(false);
    }, 380);
  };

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`group flex items-center gap-2.5 select-none focus:outline-none ${
          morphing ? 'animate-logo-morph' : ''
        }`}
        title={hintText}
      >
        <div
          className="relative grid grid-cols-2 gap-[3px] p-1 rounded-[10px] bg-slate-900/90 dark:bg-white/[0.08] border border-white/15 shadow-md transition-transform group-hover:scale-105"
          style={{ boxShadow: `0 4px 16px ${palette.glow}` }}
        >
          {palette.cubes.map((c, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-[3px]"
              style={{
                backgroundColor: c,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5), inset 0 -1.5px 0 rgba(0,0,0,0.28)',
              }}
            />
          ))}
        </div>
        <span
          className={`text-xl font-black tracking-tight bg-clip-text text-transparent ${themeCls.displayFont}`}
          style={{
            backgroundImage: palette.textGradient,
            filter: `drop-shadow(0 2px 10px ${palette.glow})`,
          }}
        >
          Block10
        </span>
      </button>
    );
  }

  return (
    <div
      onClick={handleClick}
      role={onCyclePalette ? 'button' : undefined}
      tabIndex={onCyclePalette ? 0 : undefined}
      onKeyDown={(e) => {
        if (onCyclePalette && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleClick();
        }
      }}
      className={`group relative flex flex-col sm:flex-row items-center gap-5 sm:gap-6 cursor-pointer select-none ${
        morphing ? 'animate-logo-morph' : ''
      }`}
    >
      {/* Ambient radial studio halo behind 3D cube cluster (pure radial-gradient, zero GPU blur cost) */}
      <div
        className="pointer-events-none absolute -left-8 top-1/2 -translate-y-1/2 w-48 h-48 rounded-full opacity-75 transition-opacity duration-500"
        style={{ background: `radial-gradient(circle, ${palette.glow} 0%, transparent 70%)` }}
      />

      {/* Sculpted 3D Floating 2x2 Glossy Square-Cube Cluster */}
      <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center shrink-0">
        <FourPointStar
          color={palette.sparkle}
          size={15}
          className="animate-sparkle absolute -top-1 right-0 drop-shadow-[0_0_6px_rgba(253,224,71,0.9)]"
        />
        <FourPointStar
          color={palette.cubes[0]}
          size={11}
          className="animate-sparkle-delay absolute bottom-0 -left-1 drop-shadow-[0_0_6px_rgba(56,189,248,0.85)]"
        />
        <div
          className="grid grid-cols-2 gap-2 -rotate-[8deg] group-hover:rotate-0 transition-transform duration-500"
        >
          <ToyCube color={palette.cubes[0]} size={38} radius={10} className="animate-cube-a" />
          <ToyCube color={palette.cubes[1]} size={38} radius={10} className="animate-cube-b" />
          <ToyCube color={palette.cubes[2]} size={38} radius={10} className="animate-cube-b" />
          <ToyCube color={palette.cubes[3]} size={38} radius={10} className="animate-cube-a" />
        </div>
      </div>

      {/* Shimmering Prismatic Extruded Wordmark */}
      <div className="flex flex-col items-center sm:items-start text-center sm:text-left min-w-0">
        {hintText && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-900/5 dark:bg-white/[0.07] border border-slate-300/60 dark:border-white/[0.12] text-slate-600 dark:text-slate-300 mb-2 backdrop-blur-md">
            <Sparkles size={11} className="text-amber-500 dark:text-amber-400" />
            {hintText}
          </span>
        )}
        <div className="relative inline-block overflow-hidden rounded-xl pr-1">
          <h1
            className={`text-5xl sm:text-6xl font-black tracking-tight leading-none bg-clip-text text-transparent transition-all duration-500 ${themeCls.displayFont}`}
            style={{
              backgroundImage: palette.textGradient,
              filter: `drop-shadow(0 6px 18px ${palette.glow})`,
            }}
          >
            Block10
          </h1>
          {/* Sweeping specular glass glint */}
          <div className="pointer-events-none absolute inset-y-0 -left-10 w-16 bg-gradient-to-r from-transparent via-white/55 to-transparent animate-logo-sheen" />
        </div>
      </div>
    </div>
  );
};

export default React.memo(Block10Logo);
