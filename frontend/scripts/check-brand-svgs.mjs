import { readdirSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const brandDir = resolve(process.cwd(), 'public/brand');
const files = readdirSync(brandDir).filter((f) => f.endsWith('.svg'));

const forbidden = [
  /<linearGradient/i,
  /<radialGradient/i,
  /<filter/i,
  /<image/i,
  /data:image/i,
];

if (files.length === 0) {
  console.error('No SVG files found in public/brand');
  process.exit(1);
}

for (const file of files) {
  const content = readFileSync(join(brandDir, file), 'utf8');
  for (const rx of forbidden) {
    if (rx.test(content)) {
      console.error(`Forbidden construct ${rx} found in ${file}`);
      process.exit(1);
    }
  }
  console.log(`OK: ${file} (${content.length} bytes)`);
}

