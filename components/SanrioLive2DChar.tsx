import React, { useEffect, useState } from 'react';
import { PetSkinMode, SanrioCharacterId } from '../types';
import { getLive2DRig } from '../utils/hybridRigManifest';
import { retryImageOnError } from '../utils/sanrioPreloader';

export type Live2DMood = 'idle' | 'happy' | 'talking';
export type Live2DForceExpression = 'auto' | 'blink' | 'wink' | 'glance' | 'happy';
type BlinkPhase = 'open' | 'half' | 'closed' | 'wink' | 'glance';

interface SanrioLive2DCharProps {
  charId: SanrioCharacterId;
  skin?: PetSkinMode;
  mood?: Live2DMood;
  forceExpression?: Live2DForceExpression;
  animated?: boolean;
  interactive?: boolean;
  className?: string;
}

const gazeStyle = (): React.CSSProperties => ({});

/**
 * 100% Untouched Original Artwork + Eyes-Only Facial Expression Companion:
 * - Uses native eager HTML <img> elements with automatic transient-error retry so pet artwork never breaks.
 * - Preserves 100% of every character's exact official illustration & proportions intact.
 * - Animates ONLY the eyes & facial expressions: website-faithful resting eyes, natural
 *   single-eye winks/blinks (`blinkSrc` / `winkSrc`), and joyful happy smiling arcs (`happySrc`).
 */
const SanrioLive2DChar: React.FC<SanrioLive2DCharProps> = ({
  charId,
  skin = 'classic',
  mood = 'idle',
  forceExpression = 'auto',
  animated = true,
  interactive = false,
  className = 'w-20 h-20',
}) => {
  const [blink, setBlink] = useState<BlinkPhase>('open');
  const rig = getLive2DRig(charId, skin);

  useEffect(() => {
    if (!animated || mood === 'happy' || forceExpression !== 'auto') {
      setBlink('open');
      return;
    }
    let cancelled = false;
    let t1: number | undefined;
    let t2: number | undefined;
    let t3: number | undefined;
    let t4: number | undefined;

    const scheduleNext = () => {
      if (cancelled) return;
      const delay = 2600 + Math.floor(Math.random() * 2200);
      t1 = window.setTimeout(() => {
        if (cancelled) return;
        if (document.hidden) {
          scheduleNext();
          return;
        }
        if (rig.idleMode === 'glance_only' && rig.glanceSrc) {
          setBlink('glance');
          t3 = window.setTimeout(() => {
            if (cancelled) return;
            setBlink('open');
            scheduleNext();
          }, 760);
          return;
        }
        if (rig.idleMode === 'wink_and_blink' && rig.winkSrc && rig.blinkSrc) {
          const useWink = Math.random() < 0.56;
          setBlink(useWink ? 'wink' : 'closed');
          t3 = window.setTimeout(() => {
            if (cancelled) return;
            setBlink('open');
            scheduleNext();
          }, useWink ? 920 : 145);
          return;
        }
        if (rig.blinkSrc) {
          const useWink = Boolean(rig.winkSrc) && Math.random() < 0.42;
          setBlink(useWink ? 'wink' : 'closed');
          t3 = window.setTimeout(() => {
            if (cancelled) return;
            setBlink('open');
            scheduleNext();
          }, useWink ? 440 : 145);
          return;
        }
        setBlink('half');
        t2 = window.setTimeout(() => {
          if (cancelled) return;
          setBlink('closed');
          t3 = window.setTimeout(() => {
            if (cancelled) return;
            setBlink('half');
            t4 = window.setTimeout(() => {
              if (cancelled) return;
              setBlink('open');
              scheduleNext();
            }, 52);
          }, 115);
        }, 48);
      }, delay);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      if (t1) window.clearTimeout(t1);
      if (t2) window.clearTimeout(t2);
      if (t3) window.clearTimeout(t3);
      if (t4) window.clearTimeout(t4);
    };
  }, [animated, mood, forceExpression, charId, skin, rig.idleMode, rig.blinkSrc, rig.winkSrc, rig.glanceSrc]);

  const isHappy = forceExpression === 'happy' || (forceExpression === 'auto' && mood === 'happy');
  const effectivePhase: BlinkPhase =
    forceExpression === 'blink'
      ? 'closed'
      : forceExpression === 'wink'
      ? rig.winkSrc
        ? 'wink'
        : 'closed'
      : forceExpression === 'glance'
      ? rig.glanceSrc
        ? 'glance'
        : 'open'
      : blink;
  const showOpenEyes =
    !isHappy &&
    effectivePhase !== 'closed' &&
    effectivePhase !== 'wink' &&
    effectivePhase !== 'glance';
  const hasBitmapExpressions = Boolean(rig.blinkSrc && rig.happySrc);
  void interactive;

  return (
    <div
      className={`relative select-none aspect-square ${className}`}
      role="img"
      aria-label={charId}
    >
      {/* 100% Untouched Official Artwork Base — Standard Eager HTML <img> */}
      <img
        src={rig.baseSrc}
        alt={charId}
        loading="eager"
        decoding="async"
        draggable={false}
        onError={retryImageOnError}
        className="w-full h-full object-contain pointer-events-none select-none block"
      />

      {/* Exact Official Rest Eyes */}
      {showOpenEyes && (
        <img
          src={rig.eyesSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          draggable={false}
          onError={retryImageOnError}
          style={gazeStyle()}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none block"
        />
      )}

      {/* Contour-Fitted Bitmap Expression Overlay */}
      {hasBitmapExpressions && !isHappy && effectivePhase === 'half' && rig.halfBlinkSrc && (
        <img
          src={rig.halfBlinkSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          draggable={false}
          onError={retryImageOnError}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none block"
        />
      )}
      {hasBitmapExpressions && !isHappy && effectivePhase === 'wink' && rig.winkSrc && (
        <img
          src={rig.winkSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          draggable={false}
          onError={retryImageOnError}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none block"
        />
      )}
      {hasBitmapExpressions && !isHappy && effectivePhase === 'glance' && rig.glanceSrc && (
        <img
          src={rig.glanceSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          draggable={false}
          onError={retryImageOnError}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none block"
        />
      )}
      {hasBitmapExpressions && !isHappy && effectivePhase === 'closed' && rig.blinkSrc && (
        <img
          src={rig.blinkSrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          draggable={false}
          onError={retryImageOnError}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none block"
        />
      )}
      {hasBitmapExpressions && isHappy && rig.happySrc && (
        <img
          src={rig.happySrc}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          draggable={false}
          onError={retryImageOnError}
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none block"
        />
      )}

      {/* Pure Vector Eyelid / Expression Overlay ONLY for rigs without contour bitmap expressions */}
      {!hasBitmapExpressions && (isHappy || effectivePhase !== 'open') && (
        <svg
          viewBox="0 0 400 400"
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          aria-hidden="true"
        >
          {/* Smooth Half-Blink Upper Eyelid Sweep */}
          {!isHappy && effectivePhase === 'half' && (
            <g>
              {rig.eyeBoxes.map(([x0, y0, x1, y1], i) => {
                const cx = (x0 + x1) * 0.5;
                const bw = Math.max(12, x1 - x0);
                const bh = Math.max(10, y1 - y0);
                const midY = y0 + bh * 0.52;
                const hw = rig.enclosedEyes ? bw * 0.44 : Math.max(bw * 0.65, 10);
                return (
                  <g key={i}>
                    <rect
                      x={x0 - 2}
                      y={y0 - 2}
                      width={bw + 4}
                      height={bh * 0.54 + 2}
                      rx={rig.enclosedEyes ? 8 : 2}
                      fill={rig.lidFill}
                    />
                    <path
                      d={`M ${cx - hw} ${midY - 1} Q ${cx} ${midY + 4} ${cx + hw} ${midY - 1}`}
                      fill="none"
                      stroke={rig.outline}
                      strokeWidth={rig.enclosedEyes ? 4.5 : 3.6}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Full Smooth Closed Blink Eyelids (`︶ ︶`) */}
          {!isHappy && effectivePhase === 'closed' && (
            <g>
              {rig.eyeBoxes.map(([x0, y0, x1, y1], i) => {
                const cx = (x0 + x1) * 0.5;
                const cy = (y0 + y1) * 0.5;
                const bw = Math.max(12, x1 - x0);
                const hw = rig.enclosedEyes ? bw * 0.42 : Math.max(bw * 0.56, 10.5);
                return (
                  <g key={i}>
                    {rig.enclosedEyes &&
                      (rig.badtzEyes ? (
                        <rect
                          x={x0 - 2}
                          y={y0 - 2}
                          width={x1 - x0 + 4}
                          height={y1 - y0 + 4}
                          rx="10"
                          fill={rig.lidFill}
                        />
                      ) : (
                        <ellipse
                          cx={cx}
                          cy={cy}
                          rx={(x1 - x0) * 0.5 - 1}
                          ry={(y1 - y0) * 0.5 - 1}
                          fill={rig.lidFill}
                        />
                      ))}
                    <path
                      d={`M ${cx - hw} ${cy - 1} Q ${cx} ${cy + 9} ${cx + hw} ${cy - 1}`}
                      fill="none"
                      stroke={rig.outline}
                      strokeWidth={rig.enclosedEyes ? 4.8 : 4.2}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Joyful Happy Celebration Eyes (`◠ ◠`) + Soft Rosy Blush */}
          {isHappy && (
            <g>
              {rig.blush.map(([bx, by], i) => (
                <ellipse
                  key={`b-${i}`}
                  cx={bx}
                  cy={by}
                  rx="12"
                  ry="6.5"
                  fill="#F9A8D4"
                  fillOpacity="0.65"
                />
              ))}
              {rig.eyeBoxes.map(([x0, y0, x1, y1], i) => {
                const cx = (x0 + x1) * 0.5;
                const cy = (y0 + y1) * 0.5;
                const bw = Math.max(12, x1 - x0);
                const hw = rig.enclosedEyes ? bw * 0.42 : Math.max(bw * 0.58, 11);
                return (
                  <g key={i}>
                    {rig.enclosedEyes &&
                      (rig.badtzEyes ? (
                        <rect
                          x={x0 - 2}
                          y={y0 - 2}
                          width={x1 - x0 + 4}
                          height={y1 - y0 + 4}
                          rx="10"
                          fill={rig.lidFill}
                        />
                      ) : (
                        <ellipse
                          cx={cx}
                          cy={cy}
                          rx={(x1 - x0) * 0.5 - 1}
                          ry={(y1 - y0) * 0.5 - 1}
                          fill={rig.lidFill}
                        />
                      ))}
                    <path
                      d={`M ${cx - hw} ${cy + 4} Q ${cx} ${cy - 11} ${cx + hw} ${cy + 4}`}
                      fill="none"
                      stroke={rig.outline}
                      strokeWidth={rig.enclosedEyes ? 5 : 4.6}
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </g>
          )}
        </svg>
      )}
    </div>
  );
};

export default SanrioLive2DChar;
