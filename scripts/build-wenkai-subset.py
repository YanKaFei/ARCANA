#!/usr/bin/env python3
"""Merge the 97 WenKai unicode-range slices into one file, then subset to the
characters this site actually renders. Run with the font venv."""
from fontTools.merge import Merger
from pathlib import Path
import subprocess, sys, tempfile
ROOT = Path(__file__).resolve().parents[1]
files = sorted((ROOT/'public/fonts/zh/wenkai/files').glob('*.woff2'))
if not files: raise SystemExit('no WenKai slices')
print('merging', len(files), 'slices')
merged = Merger().merge([str(p) for p in files])
print('merged glyphs', len(merged.getGlyphOrder()), 'cmap', len(merged.getBestCmap() or {}))
tmp = Path(tempfile.gettempdir())/'lxgwwenkai-merged.ttf'
merged.save(tmp)
text = (ROOT/'data/zh-charset.txt').read_text()
out = ROOT/'public/fonts/zh/wenkai/lxgwwenkai-subset.woff2'
subprocess.run([sys.executable, '-m', 'fontTools.subset', str(tmp), f'--text={text}', '--flavor=woff2', '--layout-features=*', '--no-hinting', f'--output-file={out}'], check=True)
print(out, out.stat().st_size, 'bytes')
