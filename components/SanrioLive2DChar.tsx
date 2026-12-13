import React, { useEffect, useId, useState } from 'react';
import { SanrioCharacterId } from '../types';
import { HYBRID_LIVE2D_RIGS } from '../utils/hybridRigManifest';

export type Live2DMood = 'idle' | 'happy' | 'talking';
type BlinkPhase = 'open' | 'half' | 'closed';

interface SanrioLive2DCharProps {
  charId: SanrioCharacterId;
  mood?: Live2DMood;
  animated?: boolean;
  interactive?: boolean;
  className?: string;
}

const gazeStyle = (interactive: boolean, mult: number): React.CSSProperties =>
  interactive
    ? {
        transform: `translate3d(calc(var(--pet-lx, 0px) * ${mult}), calc(var(--pet-ly, 0px) * ${mult}), 0)`,
        transition: 'transform 120ms ease-out',
      }
    : {};

/**
 * 100% Untouched Original Artwork + Eyes-Only Facial Expression Companion:
 * - Preserves 100% of every character's exact official illustration intact (zero limb cuts,
 *   zero body wobble, zero wave distortion, zero proportion drift).
 * - Animates ONLY the eyes & facial expressions: real-time subtle pupil/eye gaze tracking,
 *   smooth 3-stage blinking (open -> half -> closed ︶ ︶ -> open), and joyful happy smiling
 *   eyes (◠ ◠) with soft rosy blush on line clears & taps.
 */
const SanrioLive2DChar: React.FC<SanrioLive2DCharProps> = ({
  charId,
  mood = 'idle',
  animated = true,
  interactive = false,
  className = 'w-20 h-20',
}) => {
  const uid = useId().replace(/:/g, '');
  const [blink, setBlink] = useState<BlinkPhase>('open');
  const rig = HYBRID_LIVE2D_RIGS[charId];

  useEffect(() => {
    if (!animated || mood === 'happy') {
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
  }, [animated, mood, charId]);

  const isHappy = mood === 'happy';
  const clipId = `l2d-eyes-${charId}-${uid}`;
  const showOpenEyes = !isHappy && blink !== 'closed';
  const trackMult = rig.enclosedEyes ? 0.62 : 0.28;

  return (
    <svg
      viewBox="0 0 400 400"
      className={`${className} select-none overflow-visible`}
      role="img"
      aria-label={charId}
    >
      {/* 100% Untouched Official Artwork Base (zero cuts, zero deformation) */}
      <image
        href={rig.baseSrc}
        x="0"
        y="0"
        width="400"
        height="400"
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Eyes & Facial Expressions Layer Only */}
      <g>
        {rig.enclosedEyes && (
          <defs>
            <clipPath id={clipId}>
              {rig.eyeBoxes.map(([x0, y0, x1, y1], i) =>
                rig.badtzEyes ? (
                  <rect
                    key={i}
                    x={x0 - 2}
                    y={y0 - 2}
                    width={x1 - x0 + 4}
                    height={y1 - y0 + 4}
                    rx="14"
                  />
                ) : (
                  <ellipse
                    key={i}
                    cx={(x0 + x1) * 0.5}
                    cy={(y0 + y1) * 0.5}
                    rx={(x1 - x0) * 0.5 - 1.5}
                    ry={(y1 - y0) * 0.5 - 1.5}
                  />
                )
              )}
            </clipPath>
          </defs>
        )}

        {/* Exact Official Open Eyes / Real-Time Gaze Tracking Pupils */}
        {showOpenEyes && (
          <g clipPath={rig.enclosedEyes ? `url(#${clipId})` : undefined}>
            <g style={gazeStyle(interactive, trackMult)}>
              <image
                href={rig.eyesSrc}
                x="0"
                y="0"
                width="400"
                height="400"
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          </g>
        )}

        {/* Smooth Half-Blink Upper Eyelid Sweep */}
        {!isHappy && blink === 'half' && (
          <g clipPath={rig.enclosedEyes ? `url(#${clipId})` : undefined}>
            {rig.eyeBoxes.map(([x0, y0, x1, y1], i) => {
              const cx = (x0 + x1) * 0.5;
              const bw = Math.max(12, x1 - x0);
              const bh = Math.max(10, y1 - y0);
              const midY = y0 + bh * 0.52;
              const hw = rig.enclosedEyes ? bw * 0.54 : Math.max(bw * 0.65, 10);
              return (
                <g key={i}>
                  <rect
                    x={x0 - 3}
                    y={y0 - 3}
                    width={bw + 6}
                    height={bh * 0.55 + 3}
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
        {!isHappy && blink === 'closed' && (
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
      </g>
    </svg>
  );
};

export default SanrioLive2DChar;
