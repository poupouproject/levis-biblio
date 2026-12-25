import { afterEach, describe, expect, it, vi } from 'vitest';
import { LevisClient } from '@/lib/levis/client';
import { renewCheckouts } from '@/lib/levis/account';
import { SessionExpiredError, UnconfirmedError, UpstreamError } from '@/lib/levis/errors';
import { parseCheckouts } from '@/lib/levis/parsers/checkouts';
import { checkoutsZoneHtml } from './fixtures/portal';

const barcode = parseCheckouts(checkoutsZoneHtml)[0]?.barcode ?? '';

const json = (body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json;charset=UTF-8' },
  });
const list = (): Response => json({ content: checkoutsZoneHtml });

/** Le portail répond tour à tour : lecture de la liste, envoi du formulaire, relecture. */
function portalAnswers(...answers: (Response | Error)[]): void {
  const fetch = vi.fn();
  for (const answer of answers) {
    if (answer instanceof Error) fetch.mockRejectedValueOnce(answer);
    else fetch.mockResolvedValueOnce(answer);
  }
  vi.stubGlobal('fetch', fetch);
}

const renew = (): Promise<unknown> =>
  renewCheckouts(new LevisClient({ cookies: { JSESSIONID: 'x' }, csrf: 'abc' }), [barcode]);

describe('renouvellement interrompu par une panne du portail', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('avant l’envoi : simple panne, l’usager peut réessayer', async () => {
    portalAnswers(new Error('réseau'));
    const error = await renew().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UpstreamError);
  });

  it('pendant l’envoi : résultat inconnu', async () => {
    portalAnswers(list(), new Error('réseau'));
    await expect(renew()).rejects.toBeInstanceOf(UnconfirmedError);
  });

  it('pendant la relecture : résultat inconnu, vérifier les dates avant de réessayer', async () => {
    portalAnswers(list(), new Response('', { status: 200 }), new Error('réseau'));
    const error = await renew().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UnconfirmedError);
    expect(String(error)).toContain('vérifiez les dates de retour');
  });

  it('session expirée pendant la relecture : reste une expiration', async () => {
    portalAnswers(
      list(),
      new Response('', { status: 200 }),
      json({ redirectURL: '/client/fr_CA/accueil/search/patronlogin/x' }),
    );
    await expect(renew()).rejects.toBeInstanceOf(SessionExpiredError);
  });
});
