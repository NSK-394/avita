import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

describe('scripts/contrast.mjs CLI', () => {
  it('verifies all contrast pairs and exits cleanly', () => {
    const scriptPath = resolve(process.cwd(), 'scripts/contrast.mjs');
    const output = execFileSync(process.execPath, [scriptPath], { encoding: 'utf8' });
    expect(output).toContain('All required contrast targets passed.');
  });
});

