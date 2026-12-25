import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CheckoutsList } from '@/components/account/CheckoutsList';
import { NO_COVERS } from '@/lib/account/placeholders';
import type { ActionResult, Checkout } from '@/types';

const { renewAction } = vi.hoisted(() => ({
  renewAction: vi.fn<(barcodes: string[]) => Promise<ActionResult>>(),
}));
vi.mock('@/app/compte/actions', () => ({ renewAction }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

const checkout = (barcode: string, title: string): Checkout => ({
  barcode,
  titleId: null,
  title,
  author: null,
  callNumber: null,
  dueDate: '2026-02-01',
  renewals: 0,
  alert: null,
});

const CHECKOUTS = [checkout('1001', 'Alpha'), checkout('1002', 'Bravo'), checkout('1003', 'Coda')];

const renewed = (barcodes: string[]): ActionResult => ({
  status: 'success',
  message: 'Renouvelé.',
  items: barcodes.map((id) => ({ id, title: id, ok: true, message: 'Renouvelé.' })),
});

function renderList(): void {
  render(<CheckoutsList checkouts={CHECKOUTS} covers={NO_COVERS} today="2026-01-20" />);
}

const box = (title: string): HTMLElement =>
  screen.getByRole('checkbox', { name: `Sélectionner ${title}` });
const button = (name: string): HTMLElement => screen.getByRole('button', { name });

describe('renouvellement depuis la liste des emprunts', () => {
  afterEach(() => {
    renewAction.mockReset();
  });

  it('sans sélection, le bouton d’une carte renouvelle ce seul document', async () => {
    renewAction.mockImplementation((ids) => Promise.resolve(renewed(ids)));
    renderList();
    const [, second] = screen.getAllByRole('button', { name: 'Renouveler' });
    if (!second) throw new Error('bouton absent');
    fireEvent.click(second);
    await waitFor(() => {
      expect(renewAction).toHaveBeenCalledExactlyOnceWith(['1002']);
    });
  });

  it('avec une sélection, seule la barre renouvelle, et pour tous les documents cochés', async () => {
    renewAction.mockImplementation((ids) => Promise.resolve(renewed(ids)));
    renderList();
    fireEvent.click(box('Alpha'));
    expect(screen.queryByRole('button', { name: 'Renouveler' })).not.toBeInTheDocument();
    const [add] = screen.getAllByRole('button', { name: 'Ajouter à la sélection' });
    if (!add) throw new Error('bouton absent');
    fireEvent.click(add);
    expect(box('Bravo')).toBeChecked();
    expect(renewAction).not.toHaveBeenCalled();

    fireEvent.click(button('Renouveler 2 documents'));
    await waitFor(() => {
      expect(renewAction).toHaveBeenCalledExactlyOnceWith(['1001', '1002']);
    });
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Renouveler' })).toHaveLength(3);
    });
    expect(box('Alpha')).not.toBeChecked();
  });

  it('« Annuler » vide la sélection et rend leur bouton aux cartes', () => {
    renderList();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tout sélectionner' }));
    expect(button('Renouveler 3 documents')).toBeInTheDocument();
    fireEvent.click(button('Annuler la sélection'));
    expect(box('Coda')).not.toBeChecked();
    expect(screen.getAllByRole('button', { name: 'Renouveler' })).toHaveLength(3);
  });

  it('un double appui sur « Retirer » ou « Annuler » ne renouvelle rien', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000);
    renewAction.mockImplementation((ids) => Promise.resolve(renewed(ids)));
    renderList();
    const firstRenew = (): void => {
      const [first] = screen.getAllByRole('button', { name: 'Renouveler' });
      if (!first) throw new Error('bouton absent');
      fireEvent.click(first);
    };
    fireEvent.click(box('Alpha'));
    fireEvent.click(button('Retirer de la sélection'));
    now.mockReturnValue(1200);
    firstRenew();
    fireEvent.click(box('Alpha'));
    fireEvent.click(button('Annuler la sélection'));
    now.mockReturnValue(1400);
    firstRenew();
    expect(renewAction).not.toHaveBeenCalled();

    // Un appui voulu, un peu plus tard, fonctionne.
    now.mockReturnValue(2500);
    firstRenew();
    expect(renewAction).toHaveBeenCalledExactlyOnceWith(['1001']);
    now.mockRestore();
  });

  it('vide la sélection même quand la demande n’a pas abouti : elle a pu être traitée', async () => {
    renewAction.mockRejectedValue(new Error('réseau'));
    renderList();
    fireEvent.click(box('Alpha'));
    fireEvent.click(button('Renouveler 1 document'));
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Renouveler' })).toHaveLength(3);
    });
    expect(box('Alpha')).not.toBeChecked();
  });
});
