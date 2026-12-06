import { afterEach, describe, expect, it } from 'vitest';
import {
  SessionCache,
  cachedLoans,
  forgetLoans,
  rememberLoans,
  sessionKey,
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
    rememberLoans(alice, loans);
    expect(cachedLoans(alice)).toBe(loans);
    expect(cachedLoans(bob)).toBeUndefined();
  });

  it('oublie le dossier sur demande, sans erreur hors session', () => {
    rememberLoans(alice, loans);
    forgetLoans(alice);
    forgetLoans(undefined);
    expect(cachedLoans(alice)).toBeUndefined();
  });
});
