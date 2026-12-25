import type { Page } from '@playwright/test';

/**
 * Pairs of controls that break the rule of WCAG 2.2 (2.5.8): 24 px in size, or as much space around the middle.
 * The marks on sliders are left out, as the slider does the same, and so are the arrows for arranging:
 * they share the place of the "×", and a wrong click is easily undone.
 */
export function tooClose(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const LEAST = 24;
    const targets = [...document.querySelectorAll('button:not(.mark, .default, .move > *), select, input')]
      .map((element) => ({ name: `${element.className || element.tagName} ${(element as HTMLElement).ariaLabel ?? ''}`, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0);
    const isSmall = ({ box }: (typeof targets)[number]) => Math.min(box.width, box.height) < LEAST - 0.1;
    return targets.filter(isSmall).flatMap((target) => {
      const [x, y] = [target.box.x + target.box.width / 2, target.box.y + target.box.height / 2];
      return targets.filter((other) => {
        if (other === target) return false;
        const { left, right, top, bottom } = other.box;
        const [dx, dy] = isSmall(other)
          ? [(left + right) / 2 - x, (top + bottom) / 2 - y]
          : [Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)];
        return Math.hypot(dx, dy) < (isSmall(other) ? LEAST : LEAST / 2) - 0.1;
      }).map((other) => `${target.name} / ${other.name}`);
    });
  });
}
