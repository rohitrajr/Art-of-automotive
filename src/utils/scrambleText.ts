const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/**
 * Runs a crisp hover text-scramble effect on an element while preserving final width.
 */
export function scrambleElementText(
  el: HTMLElement | null,
  originalText: string,
  durationMs = 340
): () => void {
  if (!el) return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = originalText;
    return () => {};
  }

  let frameId = 0;
  const start = performance.now();
  const length = originalText.length;

  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / durationMs);
    const revealedCount = Math.floor(progress * length);

    let output = '';
    for (let i = 0; i < length; i++) {
      const ch = originalText[i];
      if (ch === ' ') {
        output += ' ';
      } else if (i < revealedCount) {
        output += ch;
      } else {
        output += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      }
    }

    el.textContent = output;

    if (progress < 1) {
      frameId = requestAnimationFrame(step);
    } else {
      el.textContent = originalText;
    }
  };

  frameId = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(frameId);
    el.textContent = originalText;
  };
}
