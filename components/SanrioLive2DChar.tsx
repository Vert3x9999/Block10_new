import React, { useEffect, useId, useState } from 'react';
import { SanrioCharacterId } from '../types';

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

const faceTrackStyle = (interactive: boolean, mult = 1): React.CSSProperties =>
  interactive
    ? {
        transform: `translate3d(calc(var(--pet-lx, 0px) * ${mult}), calc(var(--pet-ly, 0px) * ${mult}), 0)`,
        transition: 'transform 120ms ease-out',
      }
    : {};

const headParallaxStyle = (interactive: boolean, px: number, py: number): React.CSSProperties => ({
  ...pvt(px, py),
  ...(interactive
    ? {
        transform:
          'translate3d(calc(var(--pet-lx, 0px) * 0.45), calc(var(--pet-ly, 0px) * 0.45), 0) rotate(calc(var(--pet-rot, 0deg) * 0.75))',
        transition: 'transform 140ms ease-out',
      }
    : {}),
});

/**
 * True Multi-Layer Articulated Vector Live2D Sanrio Character Rig (viewBox 0 0 400 400):
 * - Zero mesh-wave warping, zero jagged pixel cutouts.
 * - Every character separates: head, torso/body, ears/fins/hair, arms/paws/wings, tail,
 *   accessories (bow, beret, skull, collar, Sayuri pouch, pink fan), eyes/pupils/eyelids,
 *   blush, nose, mouth/beak, and whiskers on exact anatomical pivot hinges.
 * - Real 3-stage smooth vector blinking (open -> half -> closed -> half -> open),
 *   multi-depth pointer gaze parallax, and expressive happy/talking facial animation.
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
      const delay = 2500 + Math.floor(Math.random() * 2300);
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

  const anim = (cls: string) => (animated ? cls : '');
  const isHappy = mood === 'happy';
  const isTalking = mood === 'talking';
  const rootMoodClass = isHappy ? 'l2d-happy' : '';

  const renderCinnamoroll = () => {
    const stroke = '#B98F64';
    return (
      <g className={anim('l2d-cloud-float')} style={pvt(200, 200)}>
        {/* Layer 1: Curly Cinnamon-Roll Tail (behind left hip) */}
        <g className={anim('l2d-tail-wag')} style={pvt(154, 240)}>
          <path
            d="M 158 214 C 122 208 106 232 114 252 C 122 270 152 270 162 252"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 150 232 C 134 226 126 240 134 250 C 140 257 152 252 152 243"
            fill="none"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinecap="round"
          />
        </g>

        {/* Layer 2: Chubby White Torso & Stubby Feet */}
        <g className={anim('l2d-body-breath')} style={pvt(200, 270)}>
          <path
            d="M 164 202 C 154 222 152 246 156 262 C 159 272 174 275 182 266 C 188 260 212 260 218 266 C 226 275 241 272 244 260 C 248 242 244 218 234 202 Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 3: Head + Articulated Flapping Ears + Separated Face */}
        <g style={headParallaxStyle(interactive, 198, 205)}>
          <g className={anim('l2d-head-tilt-soft')} style={pvt(198, 205)}>
            {/* Left Flapping Cloud Ear (tucked behind head dome) */}
            <g className={anim('l2d-ear-flap-l')} style={pvt(148, 146)}>
              <path
                d="M 166 138 C 132 128 106 142 82 140 C 56 138 43 150 47 167 C 52 186 78 193 102 187 C 122 182 142 170 164 166 Z"
                fill="#FFFFFF"
                stroke={stroke}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Right Flapping Cloud Ear (tucked behind head dome) */}
            <g className={anim('l2d-ear-flap-r')} style={pvt(242, 152)}>
              <path
                d="M 228 142 C 258 140 288 158 318 162 C 344 166 358 180 353 198 C 347 216 320 220 294 212 C 268 204 248 188 228 178 Z"
                fill="#FFFFFF"
                stroke={stroke}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Head Base Dome (covers ear sockets seamlessly!) */}
            <path
              d="M 152 135 C 176 122 216 124 238 140 C 254 152 265 170 264 188 C 262 208 238 220 198 218 C 156 216 132 202 132 178 C 132 158 140 144 152 135 Z"
              fill="#FFFFFF"
              stroke={stroke}
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Seamless white bridge blending head smoothly into ear roots */}
            <ellipse cx="144" cy="154" rx="13" ry="15" fill="#FFFFFF" />
            <ellipse cx="246" cy="160" rx="13" ry="15" fill="#FFFFFF" />
            {/* Signature delicate Cinnamoroll upper ear-crease ticks */}
            <path d="M 140 156 Q 147 146 156 141" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
            <path d="M 236 144 Q 246 150 252 162" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />

            {/* Separated Facial Features with Real-Time Gaze Parallax */}
            <g style={faceTrackStyle(interactive, 1.35)}>
              {/* Soft Pink Oval Blush Cheeks */}
              <ellipse
                cx="144"
                cy="189"
                rx="13.5"
                ry="7.5"
                transform="rotate(10 144 189)"
                fill={isHappy ? '#F9A8D4' : '#FADCE9'}
              />
              <ellipse
                cx="240"
                cy="196"
                rx="13.5"
                ry="7.5"
                transform="rotate(8 240 196)"
                fill={isHappy ? '#F9A8D4' : '#FADCE9'}
              />

              {/* Left & Right Eyes (Open / Half-Blink / Closed Blink / Happy Arcs) */}
              {isHappy ? (
                <g fill="none" stroke={stroke} strokeWidth="5.2" strokeLinecap="round">
                  <path d="M 147 175 Q 156 161 165 176" />
                  <path d="M 220 183 Q 229 169 238 184" />
                </g>
              ) : blink === 'closed' ? (
                <g fill="none" stroke={stroke} strokeWidth="4.8" strokeLinecap="round">
                  <path d="M 148 170 Q 156 179 164 171" />
                  <path d="M 221 178 Q 229 187 237 179" />
                </g>
              ) : (
                <g>
                  <ellipse
                    cx="156"
                    cy={blink === 'half' ? 173 : 171}
                    rx="5.6"
                    ry={blink === 'half' ? 4.2 : 8.8}
                    transform={`rotate(10 156 ${blink === 'half' ? 173 : 171})`}
                    fill="#39C0F4"
                  />
                  <ellipse
                    cx="229"
                    cy={blink === 'half' ? 181 : 179}
                    rx="5.6"
                    ry={blink === 'half' ? 4.2 : 8.8}
                    transform={`rotate(8 229 ${blink === 'half' ? 181 : 179})`}
                    fill="#39C0F4"
                  />
                  {blink === 'half' && (
                    <g fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round">
                      <path d="M 149 169 Q 156 172 163 170" />
                      <path d="M 222 177 Q 229 180 236 178" />
                    </g>
                  )}
                </g>
              )}

              {/* Cute Cat-Smile 'ω' Mouth (opens cheerfully when talking/happy) */}
              <g className={isTalking ? 'l2d-mouth-talk' : ''} style={pvt(192, 187)}>
                {(isHappy || isTalking) && (
                  <path d="M 186 188 Q 192 200 198 188 Z" fill="#F9A8D4" stroke={stroke} strokeWidth="3.5" strokeLinejoin="round" />
                )}
                <path
                  d="M 179 184 C 179 192 191 193 192 185 C 193 193 205 193 205 185"
                  fill="none"
                  stroke={stroke}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        </g>

        {/* Layer 4: Two Articulated Front Paws tucked near chin */}
        <g className={anim('l2d-paw-wave-l')} style={pvt(178, 224)}>
          <path
            d="M 164 222 C 166 204 176 196 184 200 C 190 204 188 218 180 226"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g className={anim('l2d-paw-wave-r')} style={pvt(216, 224)}>
          <path
            d="M 228 224 C 228 206 218 198 210 202 C 204 206 206 218 214 226"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    );
  };

  const renderMyMelody = () => {
    const stroke = '#BC8A55';
    const hoodPink = '#F7BDC9';
    const bowBlue = '#D0ECFA';
    return (
      <g>
        {/* Layer 1: Fluffy Round White Tail */}
        <g className={anim('l2d-tail-wag')} style={pvt(274, 314)}>
          <circle cx="298" cy="314" r="21" fill="#FFFFFF" stroke={stroke} strokeWidth="7.5" />
        </g>

        {/* Layer 2: Sitting White Bunny Body & Tucked Foot */}
        <g className={anim('l2d-body-breath')} style={pvt(226, 348)}>
          <path
            d="M 184 252 L 266 250 C 282 276 292 316 286 336 C 280 350 248 346 216 346 C 192 346 184 342 180 326 L 166 300 C 158 286 168 272 182 278 L 194 286 L 184 252 Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 3: Pink Hood Cape Collar */}
        <g className={anim('l2d-body-breath')} style={pvt(226, 260)}>
          <path
            d="M 188 260 C 212 246 256 244 288 258 C 272 278 226 284 196 270 Z"
            fill={hoodPink}
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 4: Head + Long Swaying Bunny Ear + Baby-Blue Bow + Face */}
        <g style={headParallaxStyle(interactive, 224, 242)}>
          <g className={anim('l2d-head-tilt-soft')} style={pvt(224, 242)}>
            {/* Long Diagonal Left Pink Bunny Ear (behind hood & bow) */}
            <g className={anim('l2d-ear-sway-l')} style={pvt(168, 126)}>
              <path
                d="M 176 112 C 138 92 98 76 74 82 C 58 86 60 108 78 126 C 102 148 138 158 172 152 Z"
                fill={hoodPink}
                stroke={stroke}
                strokeWidth="7.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Hood Base + Iconic Folded Right Bunny Ear */}
            <path
              d="M 164 114 C 180 68 214 42 240 46 C 266 50 274 86 282 124 C 306 144 334 176 322 214 C 310 248 268 258 222 258 C 176 258 144 234 140 194 C 138 164 150 138 164 114 Z"
              fill={hoodPink}
              stroke={stroke}
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Seamless pink overlap on left ear root */}
            <ellipse cx="166" cy="134" rx="14" ry="18" fill={hoodPink} />
            {/* Signature folded right-ear inner crease curve */}
            <path
              d="M 176 122 C 178 148 206 154 226 130 C 238 114 244 98 244 90"
              fill="none"
              stroke={stroke}
              strokeWidth="7.5"
              strokeLinecap="round"
            />

            {/* White Face Oval Inset */}
            <path
              d="M 166 220 C 160 190 194 166 238 164 C 282 162 308 184 300 218 C 292 248 256 258 216 256 C 184 254 170 240 166 220 Z"
              fill="#FFFFFF"
              stroke={stroke}
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Separated Facial Features (Track Pointer + Blink + Happy) */}
            <g style={faceTrackStyle(interactive, 1.3)}>
              {/* Rosy Happy Blush */}
              {isHappy && (
                <>
                  <ellipse cx="182" cy="236" rx="12" ry="6.5" fill="#FBCFE8" />
                  <ellipse cx="282" cy="222" rx="12" ry="6.5" fill="#FBCFE8" />
                </>
              )}

              {/* Warm Brown Oval Eyes */}
              {isHappy ? (
                <g fill="none" stroke={stroke} strokeWidth="5.5" strokeLinecap="round">
                  <path d="M 178 223 Q 189 208 200 221" />
                  <path d="M 264 210 Q 275 195 286 208" />
                </g>
              ) : blink === 'closed' ? (
                <g fill="none" stroke={stroke} strokeWidth="5" strokeLinecap="round">
                  <path d="M 179 218 Q 189 227 199 216" />
                  <path d="M 265 205 Q 275 214 285 203" />
                </g>
              ) : (
                <g>
                  <ellipse
                    cx="189"
                    cy={blink === 'half' ? 222 : 219}
                    rx="7.5"
                    ry={blink === 'half' ? 5.5 : 12.5}
                    transform={`rotate(-6 189 ${blink === 'half' ? 222 : 219})`}
                    fill={stroke}
                  />
                  <ellipse
                    cx="275"
                    cy={blink === 'half' ? 209 : 206}
                    rx="7.5"
                    ry={blink === 'half' ? 5.5 : 12.5}
                    transform={`rotate(-6 275 ${blink === 'half' ? 209 : 206})`}
                    fill={stroke}
                  />
                </g>
              )}

              {/* Little Yellow Oval Nose */}
              <ellipse cx="234" cy="226" rx="8.5" ry="5.8" transform="rotate(-6 234 226)" fill="#FEEB88" stroke={stroke} strokeWidth="4.8" />

              {/* Sweet Smile Mouth */}
              <g className={isTalking ? 'l2d-mouth-talk' : ''} style={pvt(236, 239)}>
                {(isHappy || isTalking) ? (
                  <path d="M 225 236 Q 237 250 248 234 Z" fill="#F9A8D4" stroke={stroke} strokeWidth="4" strokeLinejoin="round" />
                ) : (
                  <path d="M 224 238 Q 236 247 249 235" fill="none" stroke={stroke} strokeWidth="4.8" strokeLinecap="round" />
                )}
              </g>
            </g>

            {/* Baby-Blue Scalloped Satin Ribbon Bow (front accessory!) */}
            <g className={anim('l2d-bow-perk')} style={pvt(164, 144)}>
              {/* Left Double-Scallop Loop */}
              <path
                d="M 156 146 C 142 132 126 138 130 152 C 122 162 134 176 148 168 C 156 164 160 156 160 150 Z"
                fill={bowBlue}
                stroke={stroke}
                strokeWidth="6.5"
                strokeLinejoin="round"
              />
              {/* Right Double-Scallop Loop */}
              <path
                d="M 168 138 C 166 122 180 112 190 124 C 202 126 202 144 190 150 C 182 154 174 150 170 144 Z"
                fill={bowBlue}
                stroke={stroke}
                strokeWidth="6.5"
                strokeLinejoin="round"
              />
              {/* Center Bow Knot */}
              <circle cx="164" cy="144" r="9.5" fill={bowBlue} stroke={stroke} strokeWidth="6" />
            </g>
          </g>
        </g>

        {/* Layer 5: Shy Raised Little White Hand Near Chin */}
        <g className={anim('l2d-paw-wave-l')} style={pvt(194, 272)}>
          <path
            d="M 180 278 C 168 266 172 246 188 244 C 198 242 204 252 202 260 C 208 264 208 276 196 280 Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </g>
    );
  };

  const renderKuromi = () => {
    const stroke = '#231815';
    const hoodDark = '#4B4948';
    const pink = '#F4B4D0';
    return (
      <g>
        {/* Layer 1: Pointed Arrow Devil Tail (whips behind bottom-right!) */}
        <g className={anim('l2d-tail-whip')} style={pvt(242, 318)}>
          <path
            d="M 240 318 C 266 322 282 312 284 294 L 274 290 L 296 278 L 298 302 L 290 298 C 288 320 268 332 240 326 Z"
            fill={hoodDark}
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 2: Chubby White Body & Rounded Feet */}
        <g className={anim('l2d-body-breath')} style={pvt(200, 348)}>
          <path
            d="M 162 256 L 238 256 C 244 282 246 310 242 326 C 254 336 246 350 226 350 C 210 350 202 342 200 334 C 198 342 190 350 174 350 C 154 350 146 336 158 326 C 154 310 156 282 162 256 Z"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="7"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 3: Left & Right Little White Arms */}
        <g className={anim('l2d-arm-sway-l')} style={pvt(162, 272)}>
          <path
            d="M 164 268 C 146 272 142 288 152 296 C 146 304 154 314 166 308"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g className={anim('l2d-arm-sway-r')} style={pvt(238, 272)}>
          <path
            d="M 236 268 C 254 272 258 288 248 296 C 254 304 246 314 234 308"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 4: 4-Point Jester Collar + 4 Pink Pom-Poms */}
        <g className={anim('l2d-body-breath')} style={pvt(200, 254)}>
          <path
            d="M 148 246 L 128 264 L 160 264 L 168 286 L 200 266 L 232 286 L 240 264 L 272 264 L 252 246 Z"
            fill={hoodDark}
            stroke={stroke}
            strokeWidth="6.5"
            strokeLinejoin="round"
          />
          <circle cx="122" cy="266" r="8.5" fill={pink} stroke={stroke} strokeWidth="5.5" />
          <circle cx="166" cy="288" r="8.5" fill={pink} stroke={stroke} strokeWidth="5.5" />
          <circle cx="234" cy="288" r="8.5" fill={pink} stroke={stroke} strokeWidth="5.5" />
          <circle cx="278" cy="266" r="8.5" fill={pink} stroke={stroke} strokeWidth="5.5" />
        </g>

        {/* Layer 5: Head + Pointed Jester Ears + Pink Skull + Cheeky Face */}
        <g style={headParallaxStyle(interactive, 200, 240)}>
          <g className={anim('l2d-head-sassy')} style={pvt(200, 240)}>
            {/* Left Pointed Jester Ear + Charcoal Pom-Pom */}
            <g className={anim('l2d-ear-perk-l')} style={pvt(148, 134)}>
              <path
                d="M 168 122 L 82 62 L 94 166 L 146 164 Z"
                fill={hoodDark}
                stroke={stroke}
                strokeWidth="7"
                strokeLinejoin="round"
              />
              <circle cx="80" cy="58" r="10.5" fill={hoodDark} stroke={stroke} strokeWidth="6" />
            </g>

            {/* Right Pointed Jester Ear + Charcoal Pom-Pom */}
            <g className={anim('l2d-ear-perk-r')} style={pvt(252, 134)}>
              <path
                d="M 232 122 L 318 62 L 306 166 L 254 164 Z"
                fill={hoodDark}
                stroke={stroke}
                strokeWidth="7"
                strokeLinejoin="round"
              />
              <circle cx="320" cy="58" r="10.5" fill={hoodDark} stroke={stroke} strokeWidth="6" />
            </g>

            {/* Rounded Charcoal Jester Hood Dome */}
            <ellipse cx="200" cy="184" rx="88" ry="70" fill={hoodDark} stroke={stroke} strokeWidth="7" />

            {/* White Face Under Widow's Peak */}
            <path
              d="M 130 198 C 128 176 146 170 166 178 L 200 189 L 234 178 C 254 170 272 176 270 198 C 268 232 238 250 200 250 C 162 250 132 232 130 198 Z"
              fill="#FFFFFF"
              stroke={stroke}
              strokeWidth="7"
              strokeLinejoin="round"
            />

            {/* Signature Cute Pink Skull Emblem on Forehead */}
            <g>
              <path
                d="M 176 154 C 176 134 224 134 224 154 C 224 166 216 172 212 174 L 212 181 L 188 181 L 188 174 C 184 172 176 166 176 154 Z"
                fill={pink}
              />
              <ellipse cx="189" cy="160" rx="5.2" ry="6.8" fill={hoodDark} />
              <ellipse cx="211" cy="160" rx="5.2" ry="6.8" fill={hoodDark} />
              <path d="M 196 173 L 196 181 M 204 173 L 204 181" stroke={hoodDark} strokeWidth="3.2" strokeLinecap="round" />
            </g>

            {/* Separated Cheeky Facial Features */}
            <g style={faceTrackStyle(interactive, 1.3)}>
              {isHappy ? (
                <g fill="none" stroke={stroke} strokeWidth="5.5" strokeLinecap="round">
                  <path d="M 148 214 Q 160 198 172 212" />
                  <path d="M 228 212 Q 240 198 252 214" />
                </g>
              ) : blink === 'closed' ? (
                <g fill="none" stroke={stroke} strokeWidth="5" strokeLinecap="round">
                  <path d="M 148 207 Q 160 216 171 210" />
                  <path d="M 229 210 Q 240 216 252 207" />
                </g>
              ) : (
                <g>
                  {/* Defiant Slanted Left Eye + Outer Lashes */}
                  <path
                    d={
                      blink === 'half'
                        ? 'M 149 205 L 171 210 C 171 218 164 222 158 221 C 151 220 148 214 149 205 Z'
                        : 'M 149 196 L 171 205 C 172 217 165 223 158 222 C 150 220 147 209 149 196 Z'
                    }
                    fill={stroke}
                  />
                  <path d="M 149 197 L 143 191 M 154 198 L 151 190" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
                  {/* Defiant Slanted Right Eye + Outer Lashes */}
                  <path
                    d={
                      blink === 'half'
                        ? 'M 251 205 L 229 210 C 229 218 236 222 242 221 C 249 220 252 214 251 205 Z'
                        : 'M 251 196 L 229 205 C 228 217 235 223 242 222 C 250 220 253 209 251 196 Z'
                    }
                    fill={stroke}
                  />
                  <path d="M 251 197 L 257 191 M 246 198 L 249 190" stroke={stroke} strokeWidth="3.2" strokeLinecap="round" />
                </g>
              )}

              {/* Cute Pink Oval Nose */}
              <ellipse cx="200" cy="222" rx="6.5" ry="4.5" fill={pink} stroke={stroke} strokeWidth="4.2" />

              {/* Mischievous Grin with Tiny Pink Tongue */}
              <g className={isTalking ? 'l2d-mouth-talk' : ''} style={pvt(200, 234)}>
                <path
                  d={isHappy ? 'M 188 231 Q 200 245 212 231' : 'M 190 233 Q 202 241 212 231'}
                  fill="none"
                  stroke={stroke}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 196 236 C 198 245 210 245 210 235 Z"
                  fill={pink}
                  stroke={stroke}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        </g>
      </g>
    );
  };

  const renderPompompurin = () => {
    const stroke = '#552E31';
    const custard = '#FDF7AF';
    const beretRed = '#81282C';
    return (
      <g>
        {/* Layer 1: Left & Right Floppy Pudding Ears (behind head cheek, seamlessly overlapped!) */}
        <g style={headParallaxStyle(interactive, 204, 180)}>
          <g className={anim('l2d-ear-flop-l')} style={pvt(116, 114)}>
            <path
              d="M 134 102 C 102 100 66 124 54 148 C 46 166 56 184 78 182 C 98 180 112 158 128 144 Z"
              fill={custard}
              stroke={stroke}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g className={anim('l2d-ear-flop-r')} style={pvt(290, 118)}>
            <path
              d="M 272 104 C 304 102 338 126 346 150 C 352 168 342 184 320 182 C 300 180 288 158 274 144 Z"
              fill={custard}
              stroke={stroke}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Layer 2: Plump Custard Body + Rounded Head Dome + Stubby Feet */}
        <g className={anim('l2d-body-breath')} style={pvt(204, 348)}>
          <path
            d="M 140 94 C 166 74 242 74 268 96 C 296 120 314 176 318 232 C 322 284 306 322 284 334 C 282 350 258 352 248 338 C 228 334 182 334 162 338 C 152 352 128 350 126 334 C 104 322 90 282 94 232 C 98 176 114 118 140 94 Z"
            fill={custard}
            stroke={stroke}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Seamless custard bridges blending floppy ear sockets cleanly */}
          <ellipse cx="118" cy="134" rx="14" ry="20" fill={custard} />
          <ellipse cx="288" cy="136" rx="14" ry="20" fill={custard} />

          {/* Stubby Left & Right Arms (wave happily!) */}
          <g className={anim('l2d-arm-sway-l')} style={pvt(112, 206)}>
            <path
              d="M 114 202 C 92 214 82 238 92 252 C 100 262 114 252 120 236"
              fill={custard}
              stroke={stroke}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g className={anim('l2d-arm-sway-r')} style={pvt(296, 206)}>
            <path
              d="M 294 202 C 316 214 326 238 316 252 C 308 262 294 252 288 236"
              fill={custard}
              stroke={stroke}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Layer 3: Separated Face Features (Dots, Smooth Blink/Happy, Cute Snout) */}
        <g style={faceTrackStyle(interactive, 1.3)}>
          {isHappy && (
            <>
              <ellipse cx="144" cy="148" rx="12" ry="6.5" fill="#FDBA74" fillOpacity="0.65" />
              <ellipse cx="268" cy="150" rx="12" ry="6.5" fill="#FDBA74" fillOpacity="0.65" />
            </>
          )}

          {isHappy ? (
            <g fill="none" stroke={stroke} strokeWidth="5.2" strokeLinecap="round">
              <path d="M 150 135 Q 160 122 170 135" />
              <path d="M 244 137 Q 254 124 264 137" />
            </g>
          ) : blink === 'closed' ? (
            <g fill="none" stroke={stroke} strokeWidth="4.8" strokeLinecap="round">
              <path d="M 151 131 Q 160 139 169 131" />
              <path d="M 245 133 Q 254 141 263 133" />
            </g>
          ) : (
            <g>
              <ellipse cx="160" cy="131" rx="5.2" ry={blink === 'half' ? 2.6 : 5.2} fill={stroke} />
              <ellipse cx="254" cy="133" rx="5.2" ry={blink === 'half' ? 2.6 : 5.2} fill={stroke} />
            </g>
          )}

          {/* Classic Inverted-Triangle Nose & 'ω' Snout */}
          <path d="M 200 139 L 214 139 L 207 148 Z" fill={stroke} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
          <g className={isTalking ? 'l2d-mouth-talk' : ''} style={pvt(207, 155)}>
            {(isHappy || isTalking) && (
              <ellipse cx="207" cy="161" rx="7" ry="6" fill="#FB7185" stroke={stroke} strokeWidth="3.5" />
            )}
            <path
              d="M 185 154 C 185 166 205 165 207 151 C 209 165 229 166 229 154"
              fill="none"
              stroke={stroke}
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Layer 4: Classic Chestnut Beret with Top Stem (pops & tilts cleanly!) */}
        <g style={headParallaxStyle(interactive, 204, 80)}>
          <g className={anim('l2d-beret-bob')} style={pvt(204, 80)}>
            <path
              d="M 196 54 C 194 42 204 38 210 46 L 214 54 C 248 56 270 68 268 82 C 266 94 236 98 204 98 C 170 98 142 94 140 82 C 138 68 162 56 196 54 Z"
              fill={beretRed}
              stroke={stroke}
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      </g>
    );
  };

  const renderPochacco = () => {
    const ink = '#231815';
    const red = '#D70C19';
    return (
      <g className={anim('l2d-cloud-float')} style={pvt(200, 260)}>
        {/* Layer 1: Cute Little Tail */}
        <g className={anim('l2d-tail-wag')} style={pvt(148, 304)}>
          <path d="M 148 302 C 132 304 122 316 128 326 C 136 334 150 324 154 314" fill="#FFFFFF" stroke={ink} strokeWidth="8.5" strokeLinecap="round" />
        </g>

        {/* Layer 2: Lower Jumping Leg & Varsity Red Tee Torso */}
        <g className={anim('l2d-body-breath')} style={pvt(200, 300)}>
          {/* Back Jumping Foot with Toe Lines */}
          <path
            d="M 148 292 C 122 294 106 314 114 332 C 122 346 148 344 156 326 L 166 312"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M 118 324 L 134 318 M 122 332 L 138 324" stroke={ink} strokeWidth="6" strokeLinecap="round" />

          {/* White Lower Belly + Right Leg */}
          <path
            d="M 152 276 C 148 312 162 344 186 346 C 210 348 228 328 232 292"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Varsity Scarlet Red T-Shirt */}
          <path
            d="M 146 218 C 178 214 226 226 254 246 L 246 292 C 212 296 170 282 146 264 Z"
            fill={red}
            stroke={ink}
            strokeWidth="8.5"
            strokeLinejoin="round"
          />

          {/* Right Waving Arm */}
          <g className={anim('l2d-arm-sway-r')} style={pvt(246, 260)}>
            <path
              d="M 244 252 C 266 244 286 252 284 268 C 282 284 260 294 238 286"
              fill="#FFFFFF"
              stroke={ink}
              strokeWidth="8.5"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* Layer 3: Head + Spotted Floppy Black Ears + 3 Hair Tufts + Face */}
        <g style={headParallaxStyle(interactive, 224, 212)}>
          <g className={anim('l2d-head-tilt-soft')} style={pvt(224, 212)}>
            {/* Left Floppy Black Spotted Ear */}
            <g className={anim('l2d-ear-perk-l')} style={pvt(168, 96)}>
              <path
                d="M 174 96 C 146 72 118 68 112 78 C 106 88 128 104 166 106 Z"
                fill={ink}
                stroke={ink}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <circle cx="132" cy="84" r="2.8" fill="#FFFFFF" />
              <circle cx="144" cy="88" r="2.5" fill="#FFFFFF" />
              <circle cx="136" cy="94" r="2.2" fill="#FFFFFF" />
            </g>

            {/* Right Upright Black Spotted Ear */}
            <g className={anim('l2d-ear-perk-r')} style={pvt(286, 114)}>
              <path
                d="M 284 122 C 276 86 280 48 292 44 C 304 42 310 82 298 124 Z"
                fill={ink}
                stroke={ink}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <circle cx="294" cy="70" r="2.8" fill="#FFFFFF" />
              <circle cx="290" cy="84" r="2.6" fill="#FFFFFF" />
              <circle cx="297" cy="92" r="2.4" fill="#FFFFFF" />
            </g>

            {/* 3 Iconic Little Ink Hair Tufts on Crown */}
            <g className={anim('l2d-tuft-bob')} style={pvt(246, 86)}>
              <path d="M 230 88 C 228 76 234 72 238 82" fill="none" stroke={ink} strokeWidth="6.5" strokeLinecap="round" />
              <path d="M 244 86 C 244 72 252 70 254 84" fill="none" stroke={ink} strokeWidth="6.5" strokeLinecap="round" />
              <path d="M 258 90 C 262 78 270 80 266 92" fill="none" stroke={ink} strokeWidth="6.5" strokeLinecap="round" />
            </g>

            {/* White Round Chubby-Cheeked Puppy Head */}
            <ellipse cx="228" cy="166" rx="70" ry="62" transform="rotate(14 228 166)" fill="#FFFFFF" />
            {/* Signature Pochacco Expressive Open-Brush Contour Lines */}
            <path d="M 162 152 C 166 112 198 88 232 90" fill="none" stroke={ink} strokeWidth="8.5" strokeLinecap="round" />
            <path d="M 278 112 C 302 132 308 168 294 202 C 282 228 256 236 230 232" fill="none" stroke={ink} strokeWidth="8.5" strokeLinecap="round" />
            <path d="M 152 174 C 142 194 154 218 180 226" fill="none" stroke={ink} strokeWidth="8.5" strokeLinecap="round" />

            {/* Separated Eyes & Nose with Pointer Tracking */}
            <g style={faceTrackStyle(interactive, 1.3)}>
              {isHappy && (
                <>
                  <ellipse cx="184" cy="186" rx="11" ry="6" fill="#FECDD3" />
                  <ellipse cx="274" cy="212" rx="11" ry="6" fill="#FECDD3" />
                </>
              )}

              {isHappy ? (
                <g fill="none" stroke={ink} strokeWidth="5.5" strokeLinecap="round">
                  <path d="M 191 174 Q 200 160 209 178" />
                  <path d="M 261 196 Q 271 182 280 200" />
                </g>
              ) : blink === 'closed' ? (
                <g fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round">
                  <path d="M 192 170 Q 200 179 208 174" />
                  <path d="M 262 193 Q 270 202 279 197" />
                </g>
              ) : (
                <g>
                  <ellipse cx="200" cy="172" rx="5.6" ry={blink === 'half' ? 3.5 : 8.5} transform="rotate(14 200 172)" fill={ink} />
                  <ellipse cx="271" cy="195" rx="5.6" ry={blink === 'half' ? 3.5 : 8.5} transform="rotate(14 271 195)" fill={ink} />
                </g>
              )}

              {/* Oval Black Puppy Nose */}
              <ellipse cx="230" cy="194" rx="8.5" ry="5.6" transform="rotate(14 230 194)" fill={ink} />
            </g>
          </g>
        </g>

        {/* Layer 4: Front Tucked Hand on Chest */}
        <g className={anim('l2d-paw-wave-r')} style={pvt(204, 236)}>
          <circle cx="204" cy="236" r="22" fill="#FFFFFF" stroke={ink} strokeWidth="8.5" />
        </g>

        {/* Layer 5: Iconic Big Kicking Front-Left Paw with Pads! */}
        <g className={anim('l2d-paw-kick')} style={pvt(146, 250)}>
          <ellipse cx="110" cy="252" rx="34" ry="30" transform="rotate(-14 110 252)" fill="#FFFFFF" stroke={ink} strokeWidth="8.5" />
          <circle cx="96" cy="238" r="4.5" fill={ink} />
          <circle cx="112" cy="236" r="4.5" fill={ink} />
          <circle cx="126" cy="244" r="4.5" fill={ink} />
          <ellipse cx="108" cy="260" rx="8" ry="6" fill={ink} />
        </g>
      </g>
    );
  };

  const renderHangyodon = () => {
    const stroke = '#6E5740';
    const teal = '#63C2C7';
    const finBlue = '#41BAEC';
    const lipsPink = '#F5B4CB';
    const sayuriRed = '#E9423B';
    return (
      <g className={anim('l2d-swim-drift')} style={pvt(200, 220)}>
        <defs>
          <clipPath id={`hg-eye-l-${uid}`}>
            <circle cx="152" cy="173" r="27" />
          </clipPath>
          <clipPath id={`hg-eye-r-${uid}`}>
            <circle cx="232" cy="151" r="27" />
          </clipPath>
        </defs>

        {/* Layer 1: 3 Independent Sky-Blue Fins (behind head) */}
        <g style={headParallaxStyle(interactive, 198, 210)}>
          <g className={anim('l2d-fin-top')} style={pvt(214, 102)}>
            <path
              d="M 184 100 C 180 62 200 42 216 46 C 228 48 232 62 232 68 C 246 64 256 78 248 104 Z"
              fill={finBlue}
              stroke={stroke}
              strokeWidth="8"
              strokeLinejoin="round"
            />
            <path d="M 208 68 L 210 82 M 234 80 L 230 92" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
          </g>
          <g className={anim('l2d-fin-l')} style={pvt(114, 198)}>
            <path
              d="M 118 176 C 94 172 84 188 88 206 C 92 222 108 224 122 214 Z"
              fill={finBlue}
              stroke={stroke}
              strokeWidth="8"
              strokeLinejoin="round"
            />
          </g>
          <g className={anim('l2d-fin-r')} style={pvt(278, 148)}>
            <path
              d="M 274 126 C 296 118 312 132 310 152 C 308 170 292 176 276 168 Z"
              fill={finBlue}
              stroke={stroke}
              strokeWidth="8"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Layer 2: Pudgy Teal Fish-Man Torso + Scalloped Feet */}
        <g className={anim('l2d-body-breath')} style={pvt(200, 344)}>
          <path
            d="M 134 226 L 268 214 C 288 236 296 274 282 308 C 296 322 292 346 266 348 C 246 350 226 346 216 336 L 204 336 C 194 348 164 352 142 346 C 120 340 120 318 134 306 C 126 280 126 250 134 226 Z"
            fill={teal}
            stroke={stroke}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle Fish Belly Scale Curves */}
          <path d="M 186 258 Q 196 266 206 256 M 188 292 Q 198 302 210 292" fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Layer 3: Teal Head Dome + Giant Tracking Eyes + Smooth Teal Eyelids + Plump Pink Lips */}
        <g style={headParallaxStyle(interactive, 198, 210)}>
          <ellipse cx="198" cy="176" rx="86" ry="78" transform="rotate(-10 198 176)" fill={teal} stroke={stroke} strokeWidth="8.5" />

          {/* Left Eye (Intact Brown Ring + Independent Tracking Pupil + Clipped Smooth Teal Eyelid!) */}
          <g>
            <circle cx="152" cy="173" r="28" fill="#FFFFFF" />
            <g clipPath={`url(#hg-eye-l-${uid})`}>
              {/* Tracking Pupil */}
              <g style={faceTrackStyle(interactive, 1.8)}>
                <circle cx="158" cy="171" r="9.5" fill={stroke} />
              </g>
              {/* Happy or Blinking Eyelid Strictly Clipped Inside Eye Ring! */}
              {isHappy ? (
                <g>
                  <rect x="120" y="140" width="66" height="66" fill={teal} />
                  <path d="M 134 176 Q 152 154 170 172" fill="none" stroke={stroke} strokeWidth="6.5" strokeLinecap="round" />
                </g>
              ) : blink !== 'open' ? (
                <g>
                  <rect
                    x="120"
                    y="140"
                    width="66"
                    height={blink === 'closed' ? 66 : 34}
                    fill={teal}
                  />
                  <path
                    d={blink === 'closed' ? 'M 132 172 Q 152 184 172 168' : 'M 124 174 Q 152 180 180 170'}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </g>
              ) : null}
            </g>
            {/* Unbroken Outer Eye Outline Ring ALWAYS on top! */}
            <circle cx="152" cy="173" r="28" fill="none" stroke={stroke} strokeWidth="7.5" />
          </g>

          {/* Right Eye */}
          <g>
            <circle cx="232" cy="151" r="28" fill="#FFFFFF" />
            <g clipPath={`url(#hg-eye-r-${uid})`}>
              <g style={faceTrackStyle(interactive, 1.8)}>
                <circle cx="222" cy="154" r="9.5" fill={stroke} />
              </g>
              {isHappy ? (
                <g>
                  <rect x="200" y="118" width="66" height="66" fill={teal} />
                  <path d="M 214 154 Q 232 132 250 150" fill="none" stroke={stroke} strokeWidth="6.5" strokeLinecap="round" />
                </g>
              ) : blink !== 'open' ? (
                <g>
                  <rect
                    x="200"
                    y="118"
                    width="66"
                    height={blink === 'closed' ? 66 : 34}
                    fill={teal}
                  />
                  <path
                    d={blink === 'closed' ? 'M 212 150 Q 232 162 252 146' : 'M 204 152 Q 232 158 260 148'}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </g>
              ) : null}
            </g>
            <circle cx="232" cy="151" r="28" fill="none" stroke={stroke} strokeWidth="7.5" />
          </g>

          {/* Iconic Plump Pink Fish Lips */}
          <g className={isTalking ? 'l2d-mouth-talk' : ''} style={pvt(204, 212)}>
            <path
              d="M 134 226 C 142 206 238 180 272 190 C 282 196 276 212 254 218 C 216 230 162 246 138 240 C 130 238 130 232 134 226 Z"
              fill={lipsPink}
              stroke={stroke}
              strokeWidth="7"
              strokeLinejoin="round"
            />
            <path
              d={isHappy || isTalking ? 'M 146 230 Q 208 220 264 202' : 'M 144 232 C 186 218 222 216 264 200'}
              fill="none"
              stroke={stroke}
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* Layer 4: Crossbody Strap + Bouncing Red Sayuri Octopus Bag */}
        <path d="M 146 252 L 234 282" stroke={sayuriRed} strokeWidth="14" strokeLinecap="round" />
        <path d="M 146 252 L 234 282" stroke={stroke} strokeWidth="6" strokeDasharray="10 14" strokeLinecap="round" />
        <g className={anim('l2d-sayuri-bob')} style={pvt(254, 270)}>
          {/* Octopus Bag Body + Scalloped Tentacles */}
          <path
            d="M 224 274 C 220 246 242 232 264 236 C 284 240 296 258 290 282 C 296 292 288 304 276 300 C 272 312 258 312 252 302 C 244 312 230 308 230 296 C 218 294 218 282 224 274 Z"
            fill={sayuriRed}
            stroke={stroke}
            strokeWidth="7"
            strokeLinejoin="round"
          />
          {/* Sayuri Smiling Eyes & Pink O-Mouth */}
          <path d="M 248 260 Q 253 250 258 260 M 266 260 Q 271 250 276 260" fill="none" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="261" cy="277" r="11" fill={lipsPink} stroke={stroke} strokeWidth="4.8" />
          <circle cx="261" cy="277" r="3.5" fill={stroke} />
        </g>

        {/* Layer 5: Cheerful Waving Peace-Sign Left Hand */}
        <g className={anim('l2d-paw-wave-l')} style={pvt(128, 272)}>
          <path
            d="M 118 266 L 100 232 C 96 222 108 216 114 226 L 122 242 L 126 218 C 128 208 140 210 138 222 L 136 246 C 148 248 150 264 140 274 C 130 282 118 278 118 266 Z"
            fill={teal}
            stroke={stroke}
            strokeWidth="7.5"
            strokeLinejoin="round"
          />
        </g>
      </g>
    );
  };

  const renderHelloKitty = () => {
    const stroke = '#231815';
    const red = '#EA535E';
    const blue = '#4F86C5';
    const yellow = '#FCE566';
    return (
      <g>
        {/* Layer 1: Tiny White Tail Bottom-Left */}
        <g className={anim('l2d-tail-wag')} style={pvt(150, 326)}>
          <path
            d="M 154 316 C 126 312 118 326 124 338 C 130 348 150 346 158 338"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="8"
            strokeLinecap="round"
          />
        </g>

        {/* Layer 2: Sitting Denim Overalls Body & Striped Sleeves */}
        <g className={anim('l2d-body-breath')} style={pvt(206, 348)}>
          {/* Sitting Knee/Foot Right */}
          <path
            d="M 248 270 C 276 266 296 290 294 320 C 292 342 276 350 256 346"
            fill="#FFFFFF"
            stroke={stroke}
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Blue Denim Overalls Torso */}
          <path
            d="M 176 226 L 244 226 L 260 346 L 154 346 C 154 300 162 256 176 226 Z"
            fill={blue}
            stroke={stroke}
            strokeWidth="8"
            strokeLinejoin="round"
          />
          {/* Red-and-White Striped Right Shirt Corner */}
          <path d="M 208 228 L 242 228 L 246 254 L 222 254 Z" fill="#FFFFFF" stroke={stroke} strokeWidth="6" strokeLinejoin="round" />
          <path d="M 214 238 L 242 238 M 220 248 L 244 248" stroke={red} strokeWidth="6" />

          {/* Articulated Left Striped Arm & White Paw */}
          <g className={anim('l2d-arm-sway-l')} style={pvt(186, 246)}>
            <path
              d="M 172 246 C 174 234 196 234 202 248 L 204 282 C 204 298 190 306 180 298 C 170 290 170 264 172 246 Z"
              fill="#FFFFFF"
              stroke={stroke}
              strokeWidth="7.5"
              strokeLinejoin="round"
            />
            <path d="M 176 252 L 198 252 M 176 264 L 198 264" stroke={red} strokeWidth="6" />
          </g>
        </g>

        {/* Layer 3: Polite Nodding Head + Whiskers + Iconic Red Bow + Sweet Face */}
        <g style={headParallaxStyle(interactive, 200, 232)}>
          <g className={anim('l2d-head-nod-kitty')} style={pvt(200, 232)}>
            {/* Left & Right Articulated Whiskers (micro-wiggle!) */}
            <g className={anim('l2d-whisker-l')} style={pvt(102, 188)}>
              <path d="M 108 176 L 60 180 M 106 192 L 66 202 M 114 208 L 78 226" stroke={stroke} strokeWidth="7" strokeLinecap="round" />
            </g>
            <g className={anim('l2d-whisker-r')} style={pvt(298, 188)}>
              <path d="M 292 176 L 340 180 M 294 192 L 334 202 M 286 208 L 322 226" stroke={stroke} strokeWidth="7" strokeLinecap="round" />
            </g>

            {/* Iconic Wide White Cat Head + Ears */}
            <path
              d="M 104 114 C 98 76 110 56 128 60 C 146 64 162 76 172 86 C 190 82 214 82 232 86 C 244 74 260 62 276 60 C 294 58 304 76 298 114 C 316 144 316 188 292 214 C 266 236 236 240 200 240 C 164 240 134 236 108 214 C 84 188 84 144 104 114 Z"
              fill="#FFFFFF"
              stroke={stroke}
              strokeWidth="8.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Separated Eyes & Classic Yellow Nose */}
            <g style={faceTrackStyle(interactive, 1.3)}>
              {isHappy && (
                <>
                  <ellipse cx="122" cy="202" rx="13" ry="7" fill="#FBCFE8" />
                  <ellipse cx="276" cy="202" rx="13" ry="7" fill="#FBCFE8" />
                </>
              )}

              {isHappy ? (
                <g fill="none" stroke={stroke} strokeWidth="6" strokeLinecap="round">
                  <path d="M 122 188 Q 136 170 150 188" />
                  <path d="M 248 188 Q 262 170 276 188" />
                </g>
              ) : blink === 'closed' ? (
                <g fill="none" stroke={stroke} strokeWidth="5.5" strokeLinecap="round">
                  <path d="M 124 183 Q 136 193 148 183" />
                  <path d="M 250 183 Q 262 193 274 183" />
                </g>
              ) : (
                <g>
                  <ellipse cx="136" cy="183" rx="9.5" ry={blink === 'half' ? 5.2 : 13} fill={stroke} />
                  <ellipse cx="262" cy="183" rx="9.5" ry={blink === 'half' ? 5.2 : 13} fill={stroke} />
                </g>
              )}

              <ellipse cx="200" cy="201" rx="12.5" ry="8.5" fill={yellow} stroke={stroke} strokeWidth="5.5" />
            </g>

            {/* Iconic Crimson Satin Ribbon Bow (perks playfully on right ear!) */}
            <g className={anim('l2d-bow-perk')} style={pvt(264, 102)}>
              <g transform="rotate(28 264 102)">
                <path
                  d="M 252 96 C 234 68 206 72 204 100 C 202 126 232 130 252 108 Z"
                  fill={red}
                  stroke={stroke}
                  strokeWidth="7.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M 276 96 C 294 68 322 72 324 100 C 326 126 296 130 276 108 Z"
                  fill={red}
                  stroke={stroke}
                  strokeWidth="7.5"
                  strokeLinejoin="round"
                />
                <circle cx="240" cy="102" r="8" fill={red} stroke={stroke} strokeWidth="5" />
                <circle cx="288" cy="102" r="8" fill={red} stroke={stroke} strokeWidth="5" />
                <circle cx="264" cy="102" r="15" fill={red} stroke={stroke} strokeWidth="7.5" />
              </g>
            </g>
          </g>
        </g>
      </g>
    );
  };

  const renderBadtzMaru = () => {
    const blk = '#231815';
    const yellow = '#FBF67E';
    const fanPink = '#F7C8DC';
    const starCoral = '#EF858C';
    return (
      <g>
        <defs>
          <clipPath id={`bm-eye-l-${uid}`}>
            <path d="M 122 142 L 186 144 C 188 172 172 186 150 185 C 128 184 118 166 122 142 Z" />
          </clipPath>
          <clipPath id={`bm-eye-r-${uid}`}>
            <path d="M 206 146 L 270 150 C 270 176 256 192 234 190 C 212 188 202 170 206 146 Z" />
          </clipPath>
        </defs>

        {/* Layer 1: Yellow Webbed Penguin Feet */}
        <g>
          <path d="M 176 322 L 154 350 L 208 340 Z" fill={yellow} stroke={blk} strokeWidth="7" strokeLinejoin="round" />
          <path d="M 250 324 L 240 350 L 292 332 Z" fill={yellow} stroke={blk} strokeWidth="7" strokeLinejoin="round" />
        </g>

        {/* Layer 2: Briskly Flapping Right Wing + Motion Arcs! */}
        <g className={anim('l2d-wing-flap-r')} style={pvt(252, 224)}>
          <path
            d="M 246 218 C 270 192 300 182 308 196 C 314 208 296 226 278 232 C 296 244 302 260 288 268 C 272 276 254 260 242 246 Z"
            fill={blk}
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Comic Motion Arcs Beside Wing */}
          <path d="M 294 236 Q 302 246 296 256 M 305 232 Q 315 246 308 260" fill="none" stroke={blk} strokeWidth="4.5" strokeLinecap="round" />
        </g>

        {/* Layer 3: Sleek Black Penguin Torso + White Belly Crescent + Coral Punk Star */}
        <g className={anim('l2d-body-breath')} style={pvt(204, 326)}>
          <path
            d="M 140 218 L 260 218 C 278 250 288 292 272 318 C 254 336 226 326 214 328 C 194 332 162 324 148 302 C 134 278 134 244 140 218 Z"
            fill={blk}
          />
          {/* White Curved Belly Crescent */}
          <path
            d="M 148 258 C 174 266 196 292 198 318 C 172 316 150 296 148 258 Z"
            fill="#FFFFFF"
          />
          {/* Signature Coral-Pink Spiky Starburst Emblem on Hip */}
          <path
            d="M 258 262 L 266 270 L 278 268 L 272 279 L 280 290 L 268 290 L 260 300 L 254 289 L 242 290 L 248 279 L 240 268 L 252 270 Z"
            fill={starCoral}
          />
        </g>

        {/* Layer 4: Head + 4 Spiky Crest Feathers + Half-Lidded Side-Eye Tracking + Chattering Beak */}
        <g style={headParallaxStyle(interactive, 200, 210)}>
          <g className={anim('l2d-head-sassy')} style={pvt(200, 210)}>
            {/* 4 Iconic Spiky Hair Crest Feathers */}
            <g className={anim('l2d-tuft-bob')} style={pvt(204, 114)}>
              <path
                d="M 134 114 L 122 66 C 122 58 134 56 146 72 L 166 96 L 184 48 C 188 40 202 42 208 60 L 220 94 L 246 54 C 252 46 266 52 264 70 L 260 100 L 292 84 C 302 80 308 94 296 112 L 274 134 Z"
                fill={blk}
              />
            </g>

            {/* Round Black Penguin Head */}
            <ellipse cx="198" cy="172" rx="84" ry="72" fill={blk} />

            {/* Left & Right Half-Lidded Eyes with Real Side-Eye Pupil Tracking + Clean Black Eyelid Blink */}
            <g>
              {/* Left Eye Sclera */}
              <path d="M 122 142 L 186 144 C 188 172 172 186 150 185 C 128 184 118 166 122 142 Z" fill="#FFFFFF" />
              <g clipPath={`url(#bm-eye-l-${uid})`}>
                <g style={faceTrackStyle(interactive, 1.9)}>
                  <circle cx="158" cy="144" r="10.5" fill={blk} />
                </g>
                {isHappy ? (
                  <g>
                    <rect x="116" y="136" width="76" height="56" fill={blk} />
                    <path d="M 128 168 Q 152 148 178 168" fill="none" stroke="#F8FAFC" strokeWidth="5.5" strokeLinecap="round" />
                  </g>
                ) : blink !== 'open' ? (
                  <g>
                    <rect x="116" y="136" width="76" height={blink === 'closed' ? 56 : 26} fill={blk} />
                    {blink === 'closed' && (
                      <path d="M 128 162 Q 152 172 178 163" fill="none" stroke="#F8FAFC" strokeWidth="5" strokeLinecap="round" />
                    )}
                  </g>
                ) : null}
              </g>

              {/* Right Eye Sclera */}
              <path d="M 206 146 L 270 150 C 270 176 256 192 234 190 C 212 188 202 170 206 146 Z" fill="#FFFFFF" />
              <g clipPath={`url(#bm-eye-r-${uid})`}>
                <g style={faceTrackStyle(interactive, 1.9)}>
                  <circle cx="238" cy="149" r="10.5" fill={blk} />
                </g>
                {isHappy ? (
                  <g>
                    <rect x="200" y="140" width="76" height="56" fill={blk} />
                    <path d="M 212 172 Q 238 152 262 172" fill="none" stroke="#F8FAFC" strokeWidth="5.5" strokeLinecap="round" />
                  </g>
                ) : blink !== 'open' ? (
                  <g>
                    <rect x="200" y="140" width="76" height={blink === 'closed' ? 56 : 26} fill={blk} />
                    {blink === 'closed' && (
                      <path d="M 212 167 Q 238 176 262 168" fill="none" stroke="#F8FAFC" strokeWidth="5" strokeLinecap="round" />
                    )}
                  </g>
                ) : null}
              </g>
            </g>

            {/* Iconic Yellow Diamond Beak (opens/chatters when talking/happy!) */}
            <g className={isTalking || isHappy ? 'l2d-mouth-talk' : ''} style={pvt(192, 206)}>
              <path d="M 192 182 L 210 206 L 192 232 L 174 206 Z" fill={yellow} stroke={blk} strokeWidth="6" strokeLinejoin="round" />
              <path
                d={isTalking || isHappy ? 'M 192 194 L 201 206 L 192 220 L 183 206 Z' : 'M 192 197 L 199 206 L 192 216 L 185 206 Z'}
                fill="#FFFFFF"
                stroke={blk}
                strokeWidth="4"
                strokeLinejoin="round"
              />
            </g>
          </g>
        </g>

        {/* Layer 5: Left Wing Holding Pastel Pink Triangle Fan */}
        <g className={anim('l2d-wing-fan-l')} style={pvt(144, 224)}>
          <path d="M 122 188 L 166 196 L 146 226 Z" fill={fanPink} stroke={blk} strokeWidth="5.5" strokeLinejoin="round" />
          <circle cx="140" cy="232" r="18" fill={blk} />
        </g>
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 400 400"
      className={`${className} ${rootMoodClass} select-none overflow-visible`}
      role="img"
      aria-label={charId}
    >
      {charId === 'cinnamoroll' && renderCinnamoroll()}
      {charId === 'mymelody' && renderMyMelody()}
      {charId === 'kuromi' && renderKuromi()}
      {charId === 'pompompurin' && renderPompompurin()}
      {charId === 'pochacco' && renderPochacco()}
      {charId === 'hangyodon' && renderHangyodon()}
      {charId === 'hellokitty' && renderHelloKitty()}
      {charId === 'badtzmaru' && renderBadtzMaru()}
    </svg>
  );
};

export default SanrioLive2DChar;
