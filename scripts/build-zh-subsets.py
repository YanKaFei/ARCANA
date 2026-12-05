#!/usr/bin/env python3
"""Build local CJK WOFF2 subsets from OFL fonts. Reads only; writes public/fonts/zh."""
from pathlib import Path
import json, re, subprocess, sys, os
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/fonts/zh'
OUT.mkdir(parents=True,exist_ok=True)
chars=set()
def add_text(t):
    for ch in t:
        if ('\u3400'<=ch<='\u4dbf') or ('\u4e00'<=ch<='\u9fff') or ('\uf900'<=ch<='\ufaff'):
            chars.add(ch)
for p in list((ROOT/'data').glob('*.json'))+list((ROOT/'data/m2').rglob('*.json')):
    if p.exists(): add_text(p.read_text(errors='ignore'))
for p in list(ROOT.glob('*.html'))+list((ROOT/'directions').rglob('*.html')):
    if p.exists(): add_text(p.read_text(errors='ignore'))
for p in list((ROOT/'lab').rglob('*.html'))+list((ROOT/'src').rglob('*.js'))+list((ROOT/'src').rglob('*.css')):
    add_text(p.read_text(errors='ignore'))
for p in list((ROOT/'docs/m1.1').rglob('*.md')):
    add_text(p.read_text(errors='ignore'))
# Latin / punctuation / CJK punctuation / fullwidth and common symbols
chars.update(chr(i) for i in range(0x20,0x7f))
chars.update('　、。〃〈〉《》「」『』【】〔〕〖〗〘〙〚〛〜〝〞〟〰〾〿–—‘’‛“”„‟…‧﹏')
chars.update('·×÷°′″€£¥©®™←→↑↓↔↕')
chars.update('斗篷祖涩联血摩擦壹贰叁肆伍陆柒附')
chars.update('0123456789０１２３４５６７８９')
charset=''.join(sorted(chars))
(ROOT/'data/zh-charset.txt').write_text(charset)
print('chars',len(charset))
fonts=[
 ('noto-serif','NotoSerifSC-300.ttf',300),('noto-serif','NotoSerifSC-400.ttf',400),('noto-serif','NotoSerifSC-500.ttf',500),('noto-serif','NotoSerifSC-600.ttf',600),
 ('noto-sans','NotoSansSC-300.ttf',300),('noto-sans','NotoSansSC-400.ttf',400),('noto-sans','NotoSansSC-500.ttf',500),
]
py=ROOT/'.venv-font/bin/pyftsubset'
if not py.exists(): py=Path('pyftsubset')
for fam,src,w in fonts:
    inp=ROOT/'research/fonts-source'/fam/src
    out=OUT/fam/f'{"NotoSerifSC" if fam=="noto-serif" else "NotoSansSC"}-{w}.subset.woff2'
    out.parent.mkdir(parents=True,exist_ok=True)
    cmd=[str(py),str(inp),f'--text-file={ROOT/"data/zh-charset.txt"}',f'--output-file={out}','--flavor=woff2','--layout-features=*','--no-hinting','--desubroutinize']
    subprocess.run(cmd,check=True)
    print(out.name,round(out.stat().st_size/1024/1024,2),'MB')
