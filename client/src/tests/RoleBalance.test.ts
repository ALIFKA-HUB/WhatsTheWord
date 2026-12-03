import { describe, it, expect } from 'vitest';
import {
  PLAYER_PRESETS,
  DEFAULT_PLAYERS,
  roleBreakdownFor,
  seatRolesFor,
} from '../landing/roleBalance';

describe('roleBalance', () => {
  it('exposes standard presets and default player count', () => {
    expect(PLAYER_PRESETS).toEqual([4, 6, 8, 10, 12]);
    expect(DEFAULT_PLAYERS).toBe(6);
  });

  it('computes balanced breakdown with and without Mr. White', () => {
    expect(roleBreakdownFor(6, true)).toEqual({
      civilians: 4,
      undercover: 1,
      mrWhite: 1,
      undercoverPct: 33,
    });
    expect(roleBreakdownFor(10, false)).toEqual({
      civilians: 8,
      undercover: 2,
      mrWhite: 0,
      undercoverPct: 20,
    });
  });

  it('produces deterministic seat role sequences matching breakdown counts across presets', () => {
    for (const count of PLAYER_PRESETS) {
      for (const withMrWhite of [true, false]) {
        const expected = roleBreakdownFor(count, withMrWhite);
        const seats = seatRolesFor(count, withMrWhite);
        expect(seats).toHaveLength(count);
        expect(seats.filter((r) => r === 'civilian')).toHaveLength(expected.civilians);
        expect(seats.filter((r) => r === 'undercover')).toHaveLength(expected.undercover);
        expect(seats.filter((r) => r === 'mrwhite')).toHaveLength(expected.mrWhite);
      }
    }
  });
});
