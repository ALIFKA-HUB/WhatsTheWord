import React, { useCallback, useEffect, useRef, useState } from 'react';
import { animate, type AnimationSequence } from 'motion/react';
import {
  ArrowsClockwise,
  Eye,
  EyeSlash,
  Shuffle,
  UserPlus,
  ShieldCheck,
  Detective,
  Question,
  LockKey,
} from '@phosphor-icons/react';
import { HERO } from './content';
import { useCardTimeline } from './useCardTimeline';

export interface HeroDealProps {
  onPlayLocal: () => void;
  onPlayOnline: () => void;
}

interface WordPairPreset {
  civilian: string;
  undercover: string;
  code: string;
  category: string;
}

const PRESETS: WordPairPreset[] = [
  { civilian: 'Kopi', undercover: 'Teh', code: 'mkn-01', category: 'Minuman' },
  { civilian: 'Dokter', undercover: 'Bidan', code: 'prf-04', category: 'Profesi' },
  { civilian: 'Matahari', undercover: 'Bulan', code: 'alm-02', category: 'Alam' },
  { civilian: 'Laptop', undercover: 'Tablet', code: 'obj-07', category: 'Benda' },
  { civilian: 'Pantai', undercover: 'Gunung', code: 'alm-09', category: 'Tempat' },
];

const SEAT_HOLDERS = ['Raka', 'Sinta', 'Bima', 'Dina'] as const;

interface CardScatterPose {
  rot: number;
  x: number;
  y: number;
}

const SCATTER_LAYOUTS: readonly (readonly [
  CardScatterPose,
  CardScatterPose,
  CardScatterPose,
  CardScatterPose,
])[] = [
  [
    { rot: -1.0, x: 0, y: 0 },
    { rot: 0.9, x: 0, y: 0 },
    { rot: 0.8, x: 0, y: 0 },
    { rot: -0.9, x: 0, y: 0 },
  ],
  [
    { rot: 0.9, x: 0, y: 0 },
    { rot: -1.0, x: 0, y: 0 },
    { rot: -0.8, x: 0, y: 0 },
    { rot: 1.0, x: 0, y: 0 },
  ],
  [
    { rot: -1.1, x: 0, y: 0 },
    { rot: -0.7, x: 0, y: 0 },
    { rot: 0.9, x: 0, y: 0 },
    { rot: -0.8, x: 0, y: 0 },
  ],
  [
    { rot: 0.8, x: 0, y: 0 },
    { rot: -0.9, x: 0, y: 0 },
    { rot: -0.9, x: 0, y: 0 },
    { rot: 1.0, x: 0, y: 0 },
  ],
];

const SEAT_ORDER_PERMUTATIONS: readonly (readonly [number, number, number, number])[] = [
  [2, 0, 1, 3],
  [0, 3, 2, 1],
  [1, 2, 0, 3],
  [3, 1, 2, 0],
];

const SNAP_EASE: readonly [number, number, number, number] = [0.22, 1, 0.36, 1];

export const HeroDeal: React.FC<HeroDealProps> = ({ onPlayLocal, onPlayOnline }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [peekedCards, setPeekedCards] = useState<Record<number, boolean>>({ 0: true, 2: true });
  const [presetIndex, setPresetIndex] = useState(0);
  const [scatterIndex, setScatterIndex] = useState(0);
  const [dealNonce, setDealNonce] = useState(0);
  const lastReplayedNonceRef = useRef(0);
  const [includeMrWhite, setIncludeMrWhite] = useState(false);

  const activePreset = PRESETS[presetIndex]!;
  const activeScatter = SCATTER_LAYOUTS[scatterIndex % SCATTER_LAYOUTS.length]!;
  const rolePerm = SEAT_ORDER_PERMUTATIONS[scatterIndex % SEAT_ORDER_PERMUTATIONS.length]!;

  const baseDeck = [
    {
      word: activePreset.civilian,
      role: 'warga' as const,
      roleText: 'Warga',
      hint: 'Kata sama',
    },
    {
      word: activePreset.civilian,
      role: 'warga' as const,
      roleText: 'Warga',
      hint: 'Kata sama',
    },
    {
      word: activePreset.undercover,
      role: 'penyamar' as const,
      roleText: 'Penyamar',
      hint: 'Kata mirip',
    },
    {
      word: includeMrWhite ? 'Tanpa kata' : activePreset.civilian,
      role: includeMrWhite ? ('mrwhite' as const) : ('warga' as const),
      roleText: includeMrWhite ? 'Mr. White' : 'Warga',
      hint: includeMrWhite ? 'Tebak kata' : 'Kata sama',
    },
  ];

  const cards = SEAT_HOLDERS.map((seat, i) => {
    const roleSlot = baseDeck[rolePerm[i]!]!;
    return {
      id: `card-${i}`,
      seat,
      word: roleSlot.word,
      role: roleSlot.role,
      roleText: roleSlot.roleText,
      hint: roleSlot.hint,
      pose: activeScatter[i]!,
    };
  });

  const allPeeked = cards.every((_, i) => Boolean(peekedCards[i]));

  const buildTimeline = useCallback(
    (scope: HTMLElement): AnimationSequence => {
      const card0 = scope.querySelector('[data-card="0"]');
      const card1 = scope.querySelector('[data-card="1"]');
      const card2 = scope.querySelector('[data-card="2"]');
      const card3 = scope.querySelector('[data-card="3"]');
      const cover = scope.querySelector('[data-cover]');

      if (!card0 || !card1 || !card2 || !card3 || !cover) {
        return [];
      }

      const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;

      return [
        ...[0, 1, 2, 3].map((i) => {
          const pose = activeScatter[i]!;
          const targetRot = isMobile ? 0 : pose.rot;
          const targetX = isMobile ? 0 : pose.x;
          const targetY = isMobile ? 0 : pose.y;
          return [
            scope.querySelector(`[data-card="${i}"]`) as Element,
            {
              opacity: [0.92, 1],
              x: [targetX - 8 + i * 3, targetX],
              y: [targetY - 6, targetY],
              rotate: [isMobile ? 0 : targetRot - 1.5, targetRot],
            },
            { duration: 0.3, ease: SNAP_EASE, at: i * 0.05 },
          ] as const;
        }),
        [cover as Element, { opacity: [0.08, 0] }, { duration: 0.16, at: 0.38 }],
      ] as AnimationSequence;
    },
    [activeScatter]
  );

  const { isStatic, replay } = useCardTimeline(containerRef, buildTimeline);

  useEffect(() => {
    if (dealNonce === 0 || lastReplayedNonceRef.current === dealNonce) return;
    lastReplayedNonceRef.current = dealNonce;
    replay();
  }, [dealNonce, replay]);

  const animateCardPose = (i: number, raised: boolean) => {
    const scope = containerRef.current;
    if (!scope) return;
    const el = scope.querySelector(`[data-card="${i}"]`);
    if (!el) return;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
    const pose = activeScatter[i]!;
    const targetRot = isMobile ? 0 : pose.rot;
    const targetX = isMobile ? 0 : pose.x;
    const targetY = (isMobile ? 0 : pose.y) + (raised ? -4 : 0);
    const dur = isStatic ? 0 : 0.22;
    animate(
      el,
      {
        x: targetX,
        y: targetY,
        rotate: raised ? targetRot * 0.5 : targetRot,
      },
      { duration: dur, ease: SNAP_EASE }
    );
  };

  const handleCardToggle = (i: number) => {
    const nextVal = !peekedCards[i];
    setPeekedCards((prev) => ({ ...prev, [i]: nextVal }));
    animateCardPose(i, nextVal);
  };

  const handleDealAgain = () => {
    const nextScatter = (scatterIndex + 1) % SCATTER_LAYOUTS.length;
    const nextPerm = SEAT_ORDER_PERMUTATIONS[nextScatter]!;
    const undercoverSeat = nextPerm.findIndex((idx) => idx === 2);
    const citizenSeat = nextPerm.findIndex((idx) => idx === 0);
    setScatterIndex(nextScatter);
    setPeekedCards({
      [citizenSeat >= 0 ? citizenSeat : 0]: true,
      [undercoverSeat >= 0 ? undercoverSeat : 2]: true,
    });
    setDealNonce((n) => n + 1);
  };

  const handleToggleAllPeek = () => {
    const nextState = !allPeeked;
    setPeekedCards({ 0: nextState, 1: nextState, 2: nextState, 3: nextState });
    cards.forEach((_, i) => animateCardPose(i, nextState));
  };

  const handleNextPreset = () => {
    const nextScatter = (scatterIndex + 1) % SCATTER_LAYOUTS.length;
    const nextPerm = SEAT_ORDER_PERMUTATIONS[nextScatter]!;
    const undercoverSeat = nextPerm.findIndex((idx) => idx === 2);
    const citizenSeat = nextPerm.findIndex((idx) => idx === 0);
    setPresetIndex((prev) => (prev + 1) % PRESETS.length);
    setScatterIndex(nextScatter);
    setPeekedCards({
      [citizenSeat >= 0 ? citizenSeat : 0]: true,
      [undercoverSeat >= 0 ? undercoverSeat : 2]: true,
    });
    setDealNonce((n) => n + 1);
  };

  const handleToggleMrWhite = () => {
    const mrWhiteSeat = rolePerm.findIndex((idx) => idx === 3);
    const seatIdx = mrWhiteSeat >= 0 ? mrWhiteSeat : 3;
    setIncludeMrWhite((prev) => !prev);
    setPeekedCards((prev) => ({ ...prev, [seatIdx]: true }));
    animateCardPose(seatIdx, true);
  };

  return (
    <section className="lp-screen lp-hero" aria-label="Hero">
      <div className="lp-container w-full">
        <div className="lp-hero-grid">
          <div className="lp-hero-copy">
            <h1 className="lp-head lp-hero-head text-ink">
              Satu kata beda.{' '}
              <span className="block">Siapa penyamarnya?</span>
            </h1>
            <p className="lp-lead">{HERO.sentence}</p>

            <div className="lp-hero-actions">
              <button
                type="button"
                onClick={onPlayLocal}
                className="lp-btn lp-btn--primary"
              >
                {HERO.primary}
              </button>
              <button
                type="button"
                onClick={onPlayOnline}
                className="lp-btn lp-btn--secondary"
              >
                {HERO.secondary}
              </button>
            </div>
          </div>

          <div className="lp-stage">
            <div className="lp-stage-meta">
              <div className="lp-stage-summary">
                <span className="lp-stage-cat">{activePreset.category}</span>
                <span className="lp-stage-status" aria-live="polite">
                  {includeMrWhite
                    ? '2 Warga, 1 Penyamar, 1 Mr. White'
                    : '3 Warga, 1 Penyamar'}
                </span>
              </div>
              <span className="lp-code lp-stage-code">{activePreset.code}</span>
            </div>

            <div ref={containerRef} className="lp-deal-spread">
              {cards.map((card, i) => {
                const isPeeked = Boolean(peekedCards[i]);
                const stateClass = !isPeeked
                  ? 'lp-deal-card--closed'
                  : card.role === 'penyamar'
                    ? 'lp-deal-card--penyamar'
                    : card.role === 'mrwhite'
                      ? 'lp-deal-card--mrwhite'
                      : 'lp-deal-card--warga';

                const roleClass = !isPeeked
                  ? 'lp-deal-role--closed'
                  : card.role === 'penyamar'
                    ? 'lp-deal-role--penyamar'
                    : card.role === 'mrwhite'
                      ? 'lp-deal-role--mrwhite'
                      : 'lp-deal-role--warga';

                const RoleIcon =
                  card.role === 'penyamar'
                    ? Detective
                    : card.role === 'mrwhite'
                      ? Question
                      : ShieldCheck;

                return (
                  <article
                    key={card.id}
                    data-card={i}
                    className={`lp-deal-card ${stateClass}`}
                    style={{
                      zIndex: isPeeked ? 10 + i : i + 1,
                      ['--fan-rot' as string]: `${card.pose.rot}deg`,
                      ['--fan-x' as string]: `${card.pose.x}px`,
                      ['--fan-y' as string]: `${card.pose.y}px`,
                      ['--lift-y' as string]: isPeeked ? '-4px' : '0px',
                    }}
                  >
                    <div className="lp-deal-top">
                      <span className={`lp-deal-role ${roleClass}`}>
                        {isPeeked ? (
                          <RoleIcon size={14} weight="bold" aria-hidden="true" />
                        ) : (
                          <LockKey size={13} weight="bold" aria-hidden="true" />
                        )}
                        <span>{isPeeked ? card.roleText : 'Rahasia'}</span>
                      </span>
                    </div>

                    {isPeeked ? (
                      <div className="lp-deal-face">
                        <span className="lp-deal-word">{card.word}</span>
                        <span className="lp-deal-hint">{card.hint}</span>
                      </div>
                    ) : (
                      <div className="lp-deal-face lp-deal-face--closed">
                        <LockKey
                          size={24}
                          weight="duotone"
                          className="lp-deal-lock"
                          aria-hidden="true"
                        />
                        <span className="lp-deal-sealed">Tertutup</span>
                      </div>
                    )}

                    <div className="lp-deal-foot">
                      <span className="lp-deal-seat">{card.seat}</span>
                      <button
                        type="button"
                        onClick={() => handleCardToggle(i)}
                        aria-pressed={isPeeked}
                        aria-label={
                          isPeeked
                            ? `Tutup kartu ${card.seat}`
                            : `Intip kartu ${card.seat}`
                        }
                        className={`lp-peek-btn ${
                          isPeeked ? '' : 'lp-peek-btn--open'
                        }`}
                      >
                        <span>{isPeeked ? 'Tutup' : 'Intip'}</span>
                        {!isPeeked && <Eye size={14} weight="bold" aria-hidden="true" />}
                      </button>
                    </div>
                  </article>
                );
              })}
              <div data-cover className="lp-deal-cover" aria-hidden="true" />
            </div>

            <div
              className="lp-table-controls"
              role="group"
              aria-label="Kontrol meja kartu hero"
            >
              <button
                type="button"
                onClick={handleDealAgain}
                className="lp-dock-btn"
              >
                <ArrowsClockwise size={15} weight="bold" aria-hidden="true" />
                <span>Bagikan ulang</span>
              </button>
              <button
                type="button"
                onClick={handleToggleAllPeek}
                aria-pressed={allPeeked}
                className="lp-dock-btn"
              >
                {allPeeked ? (
                  <EyeSlash size={15} weight="bold" aria-hidden="true" />
                ) : (
                  <Eye size={15} weight="bold" aria-hidden="true" />
                )}
                <span>{allPeeked ? 'Tutup semua' : 'Intip semua'}</span>
              </button>
              <button
                type="button"
                onClick={handleNextPreset}
                className="lp-dock-btn"
              >
                <Shuffle size={15} weight="bold" aria-hidden="true" />
                <span>Ganti kata</span>
              </button>
              <button
                type="button"
                onClick={handleToggleMrWhite}
                aria-pressed={includeMrWhite}
                className="lp-dock-btn lp-dock-btn--sun"
              >
                <UserPlus size={15} weight="bold" aria-hidden="true" />
                <span>Mr. White</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroDeal;
