import type { Checkout, Hold, WorkStatus } from '@/types';
import type { AccountLoans } from '@/lib/levis/account';
import { groupKey } from '@/lib/catalog/engine';
import { parseAuthor, parseTitle } from '@/lib/catalog/normalize';
import type { CatalogWork, WorkGrouping } from '@/lib/catalog/types';
import { isCancelledHold } from './recap';

/**
 * Ce qui identifie une œuvre : ses éditions (ID exacts) et son regroupement dans le catalogue.
 * La clé vient du catalogue, jamais du nom affiché : « Antoine de Saint-Exupéry » ne redonne pas
 * le nom de famille « Saint-Exupéry » de la notice.
 */
export interface WorkIdentity {
  titleIds: Set<string>;
  /** `null` : œuvre sans clé connue, reconnue seulement par l'ID de ses éditions. */
  grouping: WorkGrouping | null;
}

export function workIdentity(
  work: Pick<CatalogWork, 'id' | 'editions'>,
  grouping: WorkGrouping | null,
): WorkIdentity {
  return {
    titleIds: new Set([work.id, ...work.editions.map((e) => e.titleId)]),
    grouping,
  };
}

/** Un emprunt passé, réduit à ce qui sert à le reconnaître. */
export interface PastLoan {
  titleId: string | null;
  /** Clé de `groupKey` du titre et de l'auteur. */
  key: string;
  tome: string | null;
  authorless: boolean;
  checkedOut: string | null;
}

/**
 * Le dossier réduit au strict nécessaire pour l'état d'une œuvre : ni titre ni auteur en clair,
 * ni code-barres. C'est cette forme qui est gardée quelques minutes en mémoire (`loans-cache.ts`).
 */
export interface LoansIndex {
  checkouts: Pick<Checkout, 'titleId' | 'dueDate'>[];
  /** Dans l'ordre du portail : prête, en transit, en attente, suspendue. */
  holds: Pick<Hold, 'titleId' | 'status' | 'queuePosition' | 'pickupLibrary' | 'date'>[];
  /** Réservations annulées inscrites à l'historique déjà écartées. */
  history: PastLoan[];
}

export function indexLoans(loans: AccountLoans): LoansIndex {
  return {
    checkouts: loans.checkouts.map(({ titleId, dueDate }) => ({ titleId, dueDate })),
    holds: loans.holds.map(({ titleId, status, queuePosition, pickupLibrary, date }) => ({
      titleId,
      status,
      queuePosition,
      pickupLibrary,
      date,
    })),
    history: loans.history
      .filter((e) => !isCancelledHold(e))
      .map((e) => {
        const authorKey = parseAuthor(e.author)?.key ?? null;
        const { key, tome } = groupKey(parseTitle(e.title), authorKey);
        return {
          titleId: e.titleId,
          key,
          tome,
          authorless: authorKey === null,
          checkedOut: e.checkedOut,
        };
      }),
  };
}

/**
 * L'historique du portail n'a pas toujours l'ID du titre : à défaut, le titre et l'auteur, comparés
 * comme le catalogue regroupe ses éditions (une autre édition du même tome compte aussi). Un tome
 * sans auteur ne rejoint l'œuvre que si le catalogue l'y rattacherait (`orphanTome`).
 */
function inHistory(entry: PastLoan, identity: WorkIdentity): boolean {
  if (entry.titleId) return identity.titleIds.has(entry.titleId);
  const { grouping } = identity;
  if (!grouping) return false;
  if (entry.key === grouping.key) return true;
  return entry.authorless && entry.tome !== null && entry.tome === grouping.orphanTome;
}

/** État personnel d'une œuvre : en main, sinon réservée, sinon déjà empruntée (ou `null`). */
export function workStatus(
  loans: LoansIndex,
  identity: WorkIdentity,
  today: string,
): WorkStatus | null {
  const has = (titleId: string | null): boolean =>
    titleId !== null && identity.titleIds.has(titleId);

  const checkout = loans.checkouts.find((c) => has(c.titleId));
  if (checkout) {
    return {
      kind: 'checkout',
      dueDate: checkout.dueDate,
      overdue: checkout.dueDate !== null && checkout.dueDate < today,
    };
  }

  // Les réservations sont déjà triées : prête, en transit, en attente, suspendue
  const hold = loans.holds.find((h) => has(h.titleId));
  if (hold) {
    return {
      kind: 'hold',
      status: hold.status,
      queuePosition: hold.queuePosition,
      pickupLibrary: hold.pickupLibrary,
      date: hold.date,
    };
  }

  const past = loans.history.filter((e) => inHistory(e, identity));
  if (past.length === 0) return null;
  const last = past.reduce<string | null>(
    (latest, e) => (e.checkedOut && (!latest || e.checkedOut > latest) ? e.checkedOut : latest),
    null,
  );
  return { kind: 'history', lastCheckedOut: last, count: past.length };
}
