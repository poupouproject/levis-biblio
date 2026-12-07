import { afterEach, describe, expect, it } from 'vitest';
import {
  GuardedCache,
  SessionCache,
  cachedLoans,
  forgetLoans,
  rememberLoans,
  sessionKey,
  startLoansRead,
} from '@/lib/account/loans-cache';
import type { LoansIndex } from '@/lib/account/work-status';

const SECRET = 'secret-de-test-de-trente-deux-caracteres';

describe('cache à durée de vie fixe', () => {
  it('rend une entrée jusqu’à son expiration, puis l’oublie', () => {
    let now = 0;
    const cache = new SessionCache<string>(1000, 10, () => now);
    cache.set('a', 'dossier');
    now = 999;
    expect(cache.get('a')).toBe('dossier');
    now = 1000;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('oublie une entrée sur demande', () => {
    const cache = new SessionCache<string>(1000, 10, () => 0);
    cache.set('a', 'dossier');
    cache.delete('a');
    expect(cache.get('a')).toBeUndefined();
  });

  it('écarte les entrées expirées, puis les plus anciennes au-delà de la borne', () => {
    let now = 0;
    const cache = new SessionCache<number>(100, 3, () => now);
    cache.set('a', 1);
    now = 50;
    cache.set('b', 2);
    cache.set('c', 3);
    now = 120; // « a » a expiré
    cache.set('d', 4);
    expect(cache.size).toBe(3);
    cache.set('e', 5); // borne atteinte : « b », la plus ancienne, part
    expect(cache.get('b')).toBeUndefined();
    expect([cache.get('c'), cache.get('d'), cache.get('e')]).toEqual([3, 4, 5]);
  });

  it('remettre une entrée repousse son expiration', () => {
    let now = 0;
    const cache = new SessionCache<number>(100, 10, () => now);
    cache.set('a', 1);
    now = 90;
    cache.set('a', 2);
    now = 150;
    expect(cache.get('a')).toBe(2);
  });
});

describe('clé d’une session du portail', () => {
  const state = { cookies: { JSESSIONID: 'abc', autre: '1' }, csrf: 'x' };

  it('ne contient pas le jeton et ne dépend pas de l’ordre des cookies', () => {
    const key = sessionKey(state, SECRET);
    expect(key).not.toContain('abc');
    expect(sessionKey({ cookies: { autre: '1', JSESSIONID: 'abc' }, csrf: 'y' }, SECRET)).toBe(key);
  });

  it('change avec la session ou le secret', () => {
    const key = sessionKey(state, SECRET);
    expect(sessionKey({ ...state, cookies: { JSESSIONID: 'abd', autre: '1' } }, SECRET)).not.toBe(
      key,
    );
    expect(sessionKey(state, `${SECRET}!`)).not.toBe(key);
  });
});

describe('dossier gardé pour les fiches', () => {
  const alice = { cookies: { JSESSIONID: 'alice' }, csrf: 'x' };
  const bob = { cookies: { JSESSIONID: 'bob' }, csrf: 'x' };
  const loans: LoansIndex = {
    checkouts: [{ titleId: '1', dueDate: null }],
    holds: [],
    history: [],
  };

  afterEach(() => {
    forgetLoans(alice);
    forgetLoans(bob);
  });

  it('rend le dossier à la même session seulement', () => {
    rememberLoans(alice, loans, startLoansRead());
    expect(cachedLoans(alice)).toBe(loans);
    expect(cachedLoans(bob)).toBeUndefined();
  });

  it('oublie le dossier sur demande, sans erreur hors session', () => {
    rememberLoans(alice, loans, startLoansRead());
    forgetLoans(alice);
    forgetLoans(undefined);
    expect(cachedLoans(alice)).toBeUndefined();
  });
});

describe('cache gardé contre les lectures dépassées', () => {
  it('garde une lecture commencée après l’effacement', () => {
    const cache = new GuardedCache<string>(1000, 10, () => 0);
    cache.delete('a');
    const since = cache.mark();
    cache.set('a', 'dossier', since);
    expect(cache.get('a')).toBe('dossier');
  });

  it('écarte une lecture commencée avant un effacement (action dans un autre onglet)', () => {
    const cache = new GuardedCache<string>(1000, 10, () => 0);
    const since = cache.mark();
    cache.delete('a'); // avant l'action
    cache.delete('a'); // après l'action
    cache.set('a', 'dossier d’avant l’action', since);
    expect(cache.get('a')).toBeUndefined();
    // Une autre clé n'est pas touchée
    cache.set('b', 'autre dossier', since);
    expect(cache.get('b')).toBe('autre dossier');
  });

  it('ne garde pas le dossier lu si Mon dossier l’a oublié entre-temps', () => {
    const alice = { cookies: { JSESSIONID: 'alice-garde' }, csrf: 'x' };
    const since = startLoansRead();
    forgetLoans(alice);
    rememberLoans(alice, { checkouts: [], holds: [], history: [] }, since);
    expect(cachedLoans(alice)).toBeUndefined();
  });
});
