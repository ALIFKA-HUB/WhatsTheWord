export const PLAYER_PRESETS = [4, 6, 8, 10, 12] as const;
export type PlayerPreset = (typeof PLAYER_PRESETS)[number];
export const DEFAULT_PLAYERS = 6;

export type RoleKind = 'civilian' | 'undercover' | 'mrwhite';

export interface RoleBreakdown {
  civilians: number;
  undercover: number;
  mrWhite: number;
  undercoverPct: number;
}

export function impostorCountFor(players: number): number {
  if (players >= 10) return 2;
  return players >= 3 ? 1 : 0;
}

export function roleBreakdownFor(players: number, withMrWhite: boolean): RoleBreakdown {
  const undercover = impostorCountFor(players);
  const mrWhite = withMrWhite && players >= 4 ? 1 : 0;
  const civilians = Math.max(1, players - undercover - mrWhite);
  const undercoverPct = Math.round(((undercover + mrWhite) / Math.max(1, players)) * 100);
  return { civilians, undercover, mrWhite, undercoverPct };
}

/**
 * Distributes roles deterministically across seats (back-to-front)
 * so undercover and Mr. White sit naturally separated among civilians.
 */
export function seatRolesFor(players: number, withMrWhite: boolean): RoleKind[] {
  const { undercover, mrWhite } = roleBreakdownFor(players, withMrWhite);
  const seats: RoleKind[] = Array.from({ length: players }, () => 'civilian');

  const undercoverIdx = Math.min(players - 1, Math.max(1, Math.floor(players * 0.45)));
  if (undercover >= 1 && players >= 3) {
    seats[undercoverIdx] = 'undercover';
  }
  if (undercover > 1) {
    const secondIdx = Math.min(players - 1, Math.max(0, players - 2));
    seats[secondIdx] = 'undercover';
  }
  if (mrWhite > 0) {
    let mwIdx = Math.min(players - 1, Math.max(0, Math.floor(players * 0.78)));
    if (seats[mwIdx] !== 'civilian') {
      mwIdx = seats.findIndex((r) => r === 'civilian');
    }
    if (mwIdx >= 0) seats[mwIdx] = 'mrwhite';
  }

  return seats;
}
