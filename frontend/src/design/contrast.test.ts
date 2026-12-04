import { describe, expect, it } from 'vitest';
import { COLOR_TOKENS, CONTRAST_CHECKS, contrastRatio } from './tokens';

describe('AVITA design token contrast ratios', () => {
  it('meets every required WCAG 2.2 contrast target', () => {
    for (const check of CONTRAST_CHECKS) {
      const ratio = contrastRatio(COLOR_TOKENS[check.fg].rgb, COLOR_TOKENS[check.bg].rgb);
      if (check.required) {
        expect(ratio, `${check.label} (${ratio.toFixed(2)}:1)`).toBeGreaterThanOrEqual(check.target);
      } else {
        expect(ratio).toBeLessThan(4.5);
      }
    }
  });
});
