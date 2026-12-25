'use client';

import { useState, type JSX } from 'react';
import { CircleCheck, CirclePlus, Loader2, RefreshCw, X } from 'lucide-react';
import type { Checkout, CoverStreams } from '@/types';
import { renewAction } from '@/app/compte/actions';
import { useAccountAction } from '@/hooks/useAccountAction';
import { useDoubleTapGuard } from '@/hooks/useDoubleTapGuard';
import { plural } from '@/lib/account/format';
import { StreamedCover, StreamedIsbn } from './StreamedCover';
import { CardAction, DocumentCard, MetaChip } from './DocumentCard';
import { DueBadge } from './DueBadge';
import { ItemMessage } from './ActionFeedback';

interface CheckoutsListProps {
  checkouts: Checkout[];
  covers: CoverStreams;
  today: string;
}

/**
 * Emprunts en cours. Dès qu'un document est coché, la liste passe en mode sélection : le bouton
 * de chaque carte ajoute ou retire le document, et seule la barre du bas renouvelle. Un
 * « Renouveler » resté sur la carte ne traiterait que celle-ci, en ignorant les autres cochées.
 */
export function CheckoutsList({ checkouts, covers, today }: CheckoutsListProps): JSX.Element {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const guard = useDoubleTapGuard();
  const { pending, result, run } = useAccountAction();
  const allSelected = selected.size === checkouts.length && checkouts.length > 0;
  const selecting = selected.size > 0;

  const select = (next: Set<string>): void => {
    // « Renouveler » reprend alors sa place sur les cartes, là où l'usager vient d'appuyer.
    if (next.size === 0) guard.arm();
    setSelected(next);
  };

  const toggle = (barcode: string): void => {
    const next = new Set(selected);
    if (!next.delete(barcode)) next.add(barcode);
    select(next);
  };

  const renew = (barcodes: string[]): void => {
    run(
      () => renewAction(barcodes),
      // Même après une erreur : la demande a pu être traitée, et une sélection encore prête
      // inviterait à renouveler deux fois.
      () => {
        setSelected(new Set());
      },
    );
  };

  const renewOne = (barcode: string): void => {
    if (!guard.isArmed()) renew([barcode]);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
          <input
            type="checkbox"
            checked={allSelected}
            disabled={pending}
            onChange={() => {
              select(allSelected ? new Set() : new Set(checkouts.map((c) => c.barcode)));
            }}
            className="h-5 w-5 rounded accent-[#d4a853]"
          />
          Tout sélectionner
        </label>
        <span className="text-sm text-zinc-500">{plural(checkouts.length, 'document')}</span>
      </div>

      {/* Marge de défilement : au clavier, le contrôle actif reste au-dessus de la barre. */}
      <ul className="flex flex-col gap-3 [&_:is(a,button,input)]:scroll-mb-32">
        {checkouts.map((checkout) => {
          const isSelected = selected.has(checkout.barcode);
          return (
            <DocumentCard
              key={checkout.barcode}
              tone={isSelected ? 'selected' : 'default'}
              cover={<StreamedCover covers={covers} id={checkout.barcode} title={checkout.title} />}
              title={checkout.title}
              author={checkout.author}
              corner={
                <label className="flex h-11 w-11 cursor-pointer items-center justify-center">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={pending}
                    onChange={() => {
                      toggle(checkout.barcode);
                    }}
                    className="h-5 w-5 rounded accent-[#d4a853]"
                    aria-label={`Sélectionner ${checkout.title}`}
                  />
                </label>
              }
              meta={
                <>
                  <DueBadge dueDate={checkout.dueDate} today={today} />
                  {checkout.renewals > 0 && (
                    <MetaChip>Renouvelé {plural(checkout.renewals, 'fois', 'fois')}</MetaChip>
                  )}
                  {checkout.callNumber && <MetaChip mono>{checkout.callNumber}</MetaChip>}
                  <StreamedIsbn covers={covers} id={checkout.barcode} />
                </>
              }
              actions={
                selecting ? (
                  <CardAction
                    disabled={pending}
                    onClick={() => {
                      toggle(checkout.barcode);
                    }}
                    icon={
                      isSelected ? (
                        <CircleCheck className="h-4 w-4 text-[#b88f42]" aria-hidden />
                      ) : (
                        <CirclePlus className="h-4 w-4" aria-hidden />
                      )
                    }
                  >
                    {isSelected ? 'Retirer de la sélection' : 'Ajouter à la sélection'}
                  </CardAction>
                ) : (
                  <CardAction
                    disabled={pending}
                    onClick={() => {
                      renewOne(checkout.barcode);
                    }}
                    icon={<RefreshCw className="h-4 w-4" aria-hidden />}
                  >
                    Renouveler
                  </CardAction>
                )
              }
            >
              {checkout.alert && (
                <p className="text-xs font-medium text-red-700 dark:text-red-400">
                  {checkout.alert}
                </p>
              )}
              <ItemMessage result={result} id={checkout.barcode} />
            </DocumentCard>
          );
        })}
      </ul>

      {/* `fixed` et non `sticky` : sur un écran très bas (téléphone à l'horizontale), une barre
          `sticky` ne remonterait pas au-dessus du début de la liste, donc resterait cachée.
          La place au bas de la page est réservée dans globals.css. */}
      {(selecting || pending) && (
        <div
          data-selection-bar
          className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-4px_12px_rgb(0_0_0/0.08)] backdrop-blur-md sm:bottom-[max(1rem,env(safe-area-inset-bottom))] sm:mx-auto sm:w-[calc(100%-3rem)] sm:max-w-3xl sm:rounded-xl sm:border sm:pb-4 sm:shadow-lg dark:border-zinc-800 dark:bg-[#1a1a1a]/95"
        >
          {pending ? (
            <p
              className="flex min-h-12 items-center justify-center gap-2 font-semibold text-zinc-700 dark:text-zinc-300"
              role="status"
            >
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Renouvellement en cours…
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  select(new Set());
                }}
                aria-label="Annuler la sélection"
                className="flex min-h-12 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" aria-hidden /> Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  renew([...selected]);
                }}
                className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#d4a853] px-3 font-semibold text-white shadow-sm transition-colors hover:bg-[#b88f42]"
              >
                <RefreshCw className="h-5 w-5 shrink-0" aria-hidden />
                Renouveler {plural(selected.size, 'document')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
