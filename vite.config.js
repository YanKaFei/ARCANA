import { defineConfig } from 'vite';
import { resolve } from 'node:path';
const localLabs = process.env.M4_LOCAL_LABS === '1';
const input = {
  main: resolve(process.cwd(), 'index.html'),
  atlas: resolve(process.cwd(), 'atlas.html'),
  oracle: resolve(process.cwd(), 'oracle.html'),
  journal: resolve(process.cwd(), 'journal.html'),
  collection: resolve(process.cwd(), 'collection.html'),
  decks: resolve(process.cwd(), 'decks.html'),
  constellation: resolve(process.cwd(), 'constellation.html'),
  timeline: resolve(process.cwd(), 'timeline.html'),
  compare: resolve(process.cwd(), 'compare.html'),
  settings: resolve(process.cwd(), 'settings.html'),
  directions: resolve(process.cwd(), 'directions/index.html'),
  emblema: resolve(process.cwd(), 'directions/emblema.html'),
  sublunar: resolve(process.cwd(), 'directions/sublunar.html')
};
if (localLabs) {
  input.lab = resolve(process.cwd(), 'lab/card-materials/index.html');
  input.labCompare = resolve(process.cwd(), 'lab/card-materials/compare.html');
  input.typography = resolve(process.cwd(), 'lab/typography/index.html');
  input.spreads = resolve(process.cwd(), 'lab/spreads/index.html');
  input.knowledgeLab = resolve(process.cwd(), 'lab/knowledge/index.html');
  input.interpretationLab = resolve(process.cwd(), 'lab/interpretation/index.html');
  input.acceptance = resolve(process.cwd(), 'lab/acceptance/index.html');
  input.homeDesign = resolve(process.cwd(), 'lab/home-design/index.html');
  input.productM5 = resolve(process.cwd(), 'lab/product-m5/index.html');
  input.m5Journal = resolve(process.cwd(), 'lab/product-m5/journal.html');
  input.m5Collection = resolve(process.cwd(), 'lab/product-m5/collection.html');
  input.m5Constellation = resolve(process.cwd(), 'lab/product-m5/constellation.html');
}
export default defineConfig({ build: { rollupOptions: { input } } });
