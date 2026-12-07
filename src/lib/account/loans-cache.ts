import 'server-only';
import { createHmac } from 'node:crypto';
import type { LevisSessionState } from '@/lib/levis/client';
import type { LoansIndex } from './work-status';

/**
 * Durée de vie d'une entrée. Un changement fait hors de LévisBiblio (retour au comptoir,
 * réservation devenue prête, renouvellement sur le portail de la Ville) n'apparaît sur la fiche
 * d'une œuvre qu'après ce délai, ou dès qu'on passe par Mon dossier.
 */
export const LOANS_CACHE_TTL_MS = 5 * 60 * 1000;

/** Borne de mémoire : au-delà, les entrées les plus anciennes partent d'abord. */
const MAX_ENTRIES = 1000;

/** Cache en mémoire à durée de vie fixe, borné en nombre d'entrées. */
export class SessionCache<T> {
  private readonly entries = new Map<string, { value: T; expires: number }>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly now: () => number;

  constructor(ttlMs: number, maxEntries: number, now: () => number = Date.now) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.now = now;
  }

  get size(): number {
    return this.entries.size;
  }

  get(key: string): T | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expires <= this.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T): void {
    // Supprimer d'abord : l'ordre d'insertion reste celui des expirations
    this.entries.delete(key);
    this.prune();
    this.entries.set(key, { value, expires: this.now() + this.ttlMs });
  }

  delete(key: string): void {
    this.entries.delete(key);
  }

  private prune(): void {
    const now = this.now();
    for (const [key, entry] of this.entries) {
      if (entry.expires > now && this.entries.size < this.maxEntries) break;
      this.entries.delete(key);
    }
  }
}

/**
 * Cache dont un effacement l'emporte sur une lecture en cours : une valeur lue à la source avant
 * l'effacement (une action faite entre-temps dans un autre onglet) n'y est pas remise.
 */
export class GuardedCache<T> {
  private readonly values: SessionCache<T>;
  /** Repère du dernier effacement de chaque clé, gardé aussi longtemps qu'une valeur. */
  private readonly cleared: SessionCache<number>;
  private tick = 0;

  constructor(ttlMs: number, maxEntries: number, now: () => number = Date.now) {
    this.values = new SessionCache<T>(ttlMs, maxEntries, now);
    this.cleared = new SessionCache<number>(ttlMs, maxEntries, now);
  }

  get(key: string): T | undefined {
    return this.values.get(key);
  }

  /** Repère à prendre avant de lire la source, puis à passer à `set`. */
  mark(): number {
    return ++this.tick;
  }

  /** Ne garde la valeur que si la clé n'a pas été effacée depuis `since`. */
  set(key: string, value: T, since: number): void {
    if ((this.cleared.get(key) ?? 0) >= since) return;
    this.values.set(key, value);
  }

  delete(key: string): void {
    this.values.delete(key);
    this.cleared.set(key, ++this.tick);
  }
}

/**
 * Clé d'une session du portail : HMAC de ses cookies. La mémoire ne contient donc pas le jeton
 * lui-même, qui ouvrirait le dossier ; la clé change dès que le portail renouvelle sa session.
 */
export function sessionKey(state: LevisSessionState, secret: string): string {
  const cookies = Object.entries(state.cookies).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return createHmac('sha256', secret).update(JSON.stringify(cookies)).digest('base64url');
}

// Sur `globalThis` : une seule instance pour les routes, les pages et les actions du serveur
// (nom versionné : une instance d'une forme antérieure peut survivre à un rechargement à chaud)
const STORE = Symbol.for('levis-biblio.loans-cache.v2');
const store = globalThis as unknown as Record<symbol, GuardedCache<LoansIndex> | undefined>;
const cache = (store[STORE] ??= new GuardedCache<LoansIndex>(LOANS_CACHE_TTL_MS, MAX_ENTRIES));

const keyOf = (state: LevisSessionState): string =>
  sessionKey(state, process.env.LEVIS_SESSION_SECRET ?? '');

/**
 * État réduit du dossier (emprunts, réservations, historique), gardé quelques minutes pour la
 * fiche d'une œuvre. Mémoire d'une seule instance du serveur : vider une entrée ne vaut que pour
 * celle-ci, d'où la durée courte.
 */
export function cachedLoans(state: LevisSessionState): LoansIndex | undefined {
  return cache.get(keyOf(state));
}

/** Repère à prendre avant de lire le portail, puis à passer à `rememberLoans`. */
export function startLoansRead(): number {
  return cache.mark();
}

/** Garde le dossier lu, sauf s'il a été oublié pendant la lecture (`since`). */
export function rememberLoans(state: LevisSessionState, loans: LoansIndex, since: number): void {
  cache.set(keyOf(state), loans, since);
}

/** À appeler en entrant dans Mon dossier, après une action, à la déconnexion et à l'expiration. */
export function forgetLoans(state: LevisSessionState | undefined): void {
  if (state) cache.delete(keyOf(state));
}
