import React, { useEffect, useId, useState } from 'react';
import { SanrioCharacterId } from '../types';
import { HYBRID_LIVE2D_RIGS, HybridRigPart } from '../utils/hybridRigManifest';

export type Live2DMood = 'idle' | 'happy' | 'talking';
type BlinkPhase = 'open' | 'half' | 'closed';

interface SanrioLive2DCharProps {
  charId: SanrioCharacterId;
  mood?: Live2DMood;
  animated?: boolean;
  interactive?: boolean;
  className?: string;
}

const pvt = (x: number, y: number): React.CSSProperties => ({
  transformBox: 'view-box',
  transformOrigin: `${x}px ${y}px`,
});

const gazeStyle = (interactive: boolean, mult: number): React.CSSProperties =>
  interactive
    ? {
        transform: `translate3d(calc(var(--pet-lx, 0px) * ${mult}), calc(var(--pet-ly, 0px) * ${mult}), 0)`,
        transition: 'transform 120ms ease-out',
      }
    : {};

const headTiltGazeStyle = (interactive: boolean, px: number, py: number): React.CSSProperties => ({
  ...pvt(px, py),
  ...(interactive
    ? {
        transform:
          'translate3d(calc(var(--pet-lx, 0px) * 0.4), calc(var(--pet-ly, 0px) * 0.4), 0) rotate(calc(var(--pet-rot, 0deg) * 0.65))',
        transition: 'transform 140ms ease-out',
      }
    : {}),
});

/**
 * 100% Official-Proportion Hybrid Multi-Layer Live2D Rig (<svg viewBox="0 0 400 400">):
 * - Uses exact pixel-segmented official PNG body/head/ears/fins/wings/paws/tail/accessories
 *   with behind-joint tuck plugs -> ZERO proportion drift, ZERO jelly waves, ZERO joint cracks!
 * - Parent-child bone hierarchy keeps every limb, accessory, and eye mathematically locked
 *   together during breathing/floating/nodding.
 * - Separated official eyes/pupils track the player's pointer in real time inside intact eye
 *   sockets, paired with ultra-crisp 3-stage smooth vector blinking & joyful happy eyes.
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

  const anim = (cls: string) => (animated && cls ? cls : '');
  const isHappy = mood === 'happy';
  const rootMoodClass = isHappy ? 'l2d-happy' : '';

  const renderPartImage = (p: HybridRigPart) => (
    <g key={p.name} className={anim(p.anim)} style={pvt(p.origin[0], p.origin[1])}>
      <image href={p.src} x="0" y="0" width="400" height="400" preserveAspectRatio="xMidYMid meet" />
    </g>
  );

  const eyesPart = rig.parts.find((p) => p.group === 'eyes');

  const renderEyesAndExpressions = () => {
    const clipId = `l2d-eyes-${charId}-${uid}`;
    const showOpenEyes = !isHappy && blink !== 'closed';
    const trackMult = rig.enclosedEyes ? 0.65 : 0.35;

    return (
      <g>
        {rig.enclosedEyes && (
          <defs>
            <clipPath id={clipId}>
              {rig.eyeBoxes.map(([x0, y0, x1, y1], i) =>
                rig.badtzEyes ? (
                  <rect key={i} x={x0 - 2} y={y0 - 2} width={x1 - x0 + 4} height={y1 - y0 + 4} rx="14" />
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

        {/* Exact Official Open Eyes / Tracking Pupils */}
        {showOpenEyes && eyesPart && (
          <g clipPath={rig.enclosedEyes ? `url(#${clipId})` : undefined}>
            <g style={gazeStyle(interactive, trackMult)}>
              <image href={eyesPart.src} x="0" y="0" width="400" height="400" preserveAspectRatio="xMidYMid meet" />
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

        {/* Full Smooth Blink Closed Eyelids (`︶ ︶`) */}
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
                      <rect x={x0 - 2} y={y0 - 2} width={x1 - x0 + 4} height={y1 - y0 + 4} fill={rig.lidFill} />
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

        {/* Joyful Happy Celebration Eyes (`◠ ◠`) + Rosy Blush Glow */}
        {isHappy && (
          <g>
            {rig.blush.map(([bx, by], i) => (
              <ellipse key={`b-${i}`} cx={bx} cy={by} rx="12" ry="6.5" fill="#F9A8D4" fillOpacity="0.65" />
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
                      <rect x={x0 - 2} y={y0 - 2} width={x1 - x0 + 4} height={y1 - y0 + 4} fill={rig.lidFill} />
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
    );
  };

  if (rig.splitHeadTorso) {
    // Hello Kitty: Grounded breathing sitting torso + independent polite-nodding head hierarchy
    const bodyParts = rig.parts.filter((p) => p.group === 'body').sort((a, b) => a.z - b.z);
    const headParts = rig.parts.filter((p) => p.group === 'head').sort((a, b) => a.z - b.z);
    const headBehind = headParts.filter((p) => p.z <= 5);
    const headFront = headParts.filter((p) => p.z > 5);

    return (
      <svg
        viewBox="0 0 400 400"
        className={`${className} ${rootMoodClass} select-none overflow-visible`}
        role="img"
        aria-label={charId}
      >
        <g className={anim(rig.bodyAnim)} style={pvt(rig.bodyOrigin[0], rig.bodyOrigin[1])}>
          {bodyParts.map(renderPartImage)}
          <g style={headTiltGazeStyle(interactive, rig.headPivot[0], rig.headPivot[1])}>
            <g className={anim(rig.headAnim)} style={pvt(rig.headPivot[0], rig.headPivot[1])}>
              {headBehind.map(renderPartImage)}
              {renderEyesAndExpressions()}
              {headFront.map(renderPartImage)}
            </g>
          </g>
        </g>
      </svg>
    );
  }

  // Unified Body+Head Hierarchy: all moving ears, tails, fins, wings, paws, bows, beret & eyes
  // inherit the exact same root/breathing container so ZERO joints ever drift apart!
  const sortedNonEyes = rig.parts.filter((p) => p.group !== 'eyes').sort((a, b) => a.z - b.z);
  const behindAndBase = sortedNonEyes.filter((p) => p.z <= 5);
  const frontAccessories = sortedNonEyes.filter((p) => p.z > 5);

  return (
    <svg
      viewBox="0 0 400 400"
      className={`${className} ${rootMoodClass} select-none overflow-visible`}
      role="img"
      aria-label={charId}
    >
      <g className={anim(rig.rootAnim)} style={pvt(200, 220)}>
        <g style={headTiltGazeStyle(interactive, rig.headPivot[0], rig.headPivot[1])}>
          <g className={anim(rig.bodyAnim)} style={pvt(rig.bodyOrigin[0], rig.bodyOrigin[1])}>
            {behindAndBase.map(renderPartImage)}
            {renderEyesAndExpressions()}
            {frontAccessories.map(renderPartImage)}
          </g>
        </g>
      </g>
    </svg>
  );
};

export default SanrioLive2DChar;
