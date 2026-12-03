import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Play, Pause } from '@phosphor-icons/react';
import { mountDossier, type DossierHandle } from './dossierFigure';
import type { RoleKind } from '../roleBalance';
import './hairline.css';

export interface DossierFigureProps {
  players: number;
  withMrWhite: boolean;
  onHoverRole?: (role: RoleKind | null) => void;
}

export const HairlineDossier: React.FC<DossierFigureProps> = ({
  players,
  withMrWhite,
  onHoverRole,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const handleRef = useRef<DossierHandle | null>(null);
  const onHoverRoleRef = useRef(onHoverRole);
  onHoverRoleRef.current = onHoverRole;

  const shouldReduce = useReducedMotion();
  const [readout, setReadout] = useState<string>('rest');
  const [tourPlaying, setTourPlaying] = useState<boolean>(false);

  useEffect(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg) return;

    const handle = mountDossier({
      stage,
      svg,
      players,
      withMrWhite,
      onReadChange: (text, role) => {
        setReadout(text);
        onHoverRoleRef.current?.(role);
      },
    });
    handleRef.current = handle;

    if (tourPlaying && !shouldReduce) {
      handle.startTour();
    }

    return () => {
      handle.destroy();
      handleRef.current = null;
    };
  }, [players, withMrWhite, shouldReduce]);

  useEffect(() => {
    const handle = handleRef.current;
    if (!handle) return;
    if (tourPlaying && !shouldReduce) {
      handle.startTour();
    } else {
      handle.stopTour();
    }
  }, [tourPlaying, shouldReduce]);

  return (
    <div className="hl-plate hl-stage-wrap w-full max-w-[660px]">
      <span className="hl-tag hl-tag--name">
        dossier · {players} kursi
      </span>
      <span className="hl-tag hl-tag--read" aria-live="polite">
        {readout}
      </span>

      <div
        ref={stageRef}
        data-hairline="dossier"
        role="img"
        aria-label={`Rak ${players} amplop kata rahasia interaktif. Arahkan kursor ke amplop untuk mengangkat dan melihat pembagian peran.`}
        className="hl-stage"
      >
        <svg
          ref={svgRef}
          viewBox="0 0 400 320"
          aria-hidden="true"
        />
      </div>

      <div className="hl-bar">
        <p className="text-xs text-ink-muted leading-snug">
          Arahkan kursor atau geser amplop. Warga: dua garis, Penyamar: tab tinggi, Mr. White: garis putus.
        </p>
        <button
          type="button"
          aria-pressed={tourPlaying}
          disabled={Boolean(shouldReduce)}
          onClick={() => setTourPlaying((prev) => !prev)}
          className="hl-tour-btn shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {tourPlaying ? (
            <Pause size={12} weight="bold" aria-hidden="true" />
          ) : (
            <Play size={12} weight="bold" aria-hidden="true" />
          )}
          <span>{tourPlaying ? 'Hentikan tour' : 'Putar tour'}</span>
        </button>
      </div>
    </div>
  );
};

export const DossierFigure = HairlineDossier;
export default HairlineDossier;
