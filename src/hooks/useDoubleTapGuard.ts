'use client';

import { useCallback, useRef } from 'react';

const DOUBLE_TAP_MS = 600;

interface DoubleTapGuard {
  /** À appeler quand un appui fait apparaître un autre bouton sous le doigt. */
  arm: () => void;
  /** Vrai pendant le court délai où un appui serait le second d'un double appui. */
  isArmed: () => boolean;
}

/**
 * Protège une action immédiate qui prend la place d'un autre bouton : sans délai, le second
 * appui d'un double appui la déclencherait sans que l'usager l'ait voulu.
 */
export function useDoubleTapGuard(): DoubleTapGuard {
  const armedAt = useRef(-Infinity);
  const arm = useCallback((): void => {
    armedAt.current = performance.now();
  }, []);
  const isArmed = useCallback(
    (): boolean => performance.now() - armedAt.current < DOUBLE_TAP_MS,
    [],
  );
  return { arm, isArmed };
}
