import { NextResponse } from 'next/server';
import type { WorkStatusResponse } from '@/types';
import { readAccount } from '@/lib/account/dal';
import { cachedLoans, rememberLoans } from '@/lib/account/loans-cache';
import { getAccountSession, isSignedIn } from '@/lib/account/session';
import { todayIso } from '@/lib/account/format';
import { indexLoans, workIdentity, workStatus } from '@/lib/account/work-status';
import { getCatalog } from '@/lib/catalog/source';
import { getAccountLoans } from '@/lib/levis/account';

const HEADERS = { 'Cache-Control': 'private, no-store' };

const none = (): NextResponse<WorkStatusResponse> =>
  NextResponse.json({ status: null }, { headers: HEADERS });

/**
 * Ce que l'usager connecté a d'une œuvre (en main, réservée, déjà empruntée), pour sa fiche.
 * Sous `/compte`, seul chemin où le cookie de session est envoyé : la fiche reste statique et
 * demande cet état après coup. Hors connexion : aucune requête au portail.
 * Le dossier (trois zones en parallèle) est gardé cinq minutes en mémoire, sous une forme réduite
 * (`loans-cache.ts`), et relu dès qu'on passe par Mon dossier ou après une action.
 * Ne renvoie que l'état de l'œuvre demandée, jamais le reste du dossier.
 */
export async function GET(request: Request): Promise<NextResponse<WorkStatusResponse>> {
  const id = new URL(request.url).searchParams.get('oeuvre') ?? '';
  if (!/^[\dXx]{1,13}$/.test(id)) return none();

  const session = await getAccountSession();
  if (!isSignedIn(session)) return none();

  const work = await (await getCatalog()).catalog.getWork(id);
  if (!work) return none();

  try {
    // Le mode démonstration n'a pas de session du portail : lu à chaque fois, sans cache
    const { levis } = session;
    let loans = levis ? cachedLoans(levis) : undefined;
    if (!loans) {
      const read = await readAccount(getAccountLoans);
      if (!read.ok) return none();
      loans = indexLoans(read.value);
      if (levis) rememberLoans(levis, loans);
    }
    return NextResponse.json(
      { status: workStatus(loans, workIdentity(work), todayIso()) },
      { headers: HEADERS },
    );
  } catch {
    // Portail injoignable ou réponse illisible : la fiche s'affiche simplement sans l'état
    return none();
  }
}
