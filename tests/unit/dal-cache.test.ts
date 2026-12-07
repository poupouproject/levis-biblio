import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LoansIndex } from '@/lib/account/work-status';

const LEVIS = { cookies: { JSESSIONID: 'abc' }, csrf: 'x' };
const destroy = vi.hoisted(() => vi.fn());
vi.mock('@/lib/account/session', () => ({
  getAccountSession: () => Promise.resolve({ levis: LEVIS, destroy }),
  isSignedIn: () => true,
}));

const { readAccount, withAccount } = await import('@/lib/account/dal');
const { cachedLoans, rememberLoans, startLoansRead } = await import('@/lib/account/loans-cache');
const { SessionExpiredError } = await import('@/lib/levis/errors');

const LOANS: LoansIndex = { checkouts: [], holds: [], history: [] };

describe('dossier gardé pour les fiches et Mon dossier', () => {
  beforeEach(() => {
    rememberLoans(LEVIS, LOANS, startLoansRead());
  });

  it('une page de Mon dossier force la relecture sur la prochaine fiche', async () => {
    expect(await withAccount(() => Promise.resolve('dossier'))).toBe('dossier');
    expect(cachedLoans(LEVIS)).toBeUndefined();
  });

  it('une lecture de la fiche garde le dossier, une session expirée l’oublie', async () => {
    await readAccount(() => Promise.resolve('état'));
    expect(cachedLoans(LEVIS)).toBe(LOANS);
    const read = await readAccount(() => Promise.reject(new SessionExpiredError()));
    expect(read).toEqual({ ok: false, reason: 'expiree' });
    expect(cachedLoans(LEVIS)).toBeUndefined();
    expect(destroy).toHaveBeenCalled();
  });
});
