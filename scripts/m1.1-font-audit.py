#!/usr/bin/env python3
from fontTools.ttLib import TTFont
from pathlib import Path
import json, os, re, hashlib
ROOT=Path(__file__).resolve().parents[1]
def info(p):
    try:
        f=TTFont(p); cmap=f.getBestCmap() or {}; n=len(cmap)
        cjk=sum(1 for cp in cmap if 0x3400<=cp<=0x9fff or 0xf900<=cp<=0xfaff)
        names=f['name']
        def nm(i):
            for r in names.names:
                if r.nameID==i:
                    try:return r.toUnicode()
                    except:pass
            return ''
        out={'file':str(p.relative_to(ROOT)),'bytes':p.stat().st_size,'family':nm(1),'subfamily':nm(2),'glyphs':len(f.getGlyphOrder()),'cmap':n,'cjk':cjk,'unitsPerEm':f['head'].unitsPerEm}
        f.close(); return out
    except Exception as e: return {'file':str(p.relative_to(ROOT)),'error':str(e),'bytes':p.stat().st_size if p.exists() else 0}
sources=[(ROOT/'research/fonts-source/noto-serif/NotoSerifSC-400.ttf'),(ROOT/'research/fonts-source/noto-sans/NotoSansSC-400.ttf')]
subs=sorted((ROOT/'public/fonts/zh/noto-serif').glob('*.woff2'))+sorted((ROOT/'public/fonts/zh/noto-sans').glob('*.woff2'))
wk=list((ROOT/'public/fonts/zh/wenkai/files').glob('*.woff2'))
lic={p.name:p.read_text(errors='ignore')[:120].replace(chr(10),' ') for p in (ROOT/'research/fonts-source/licenses').glob('*')}
lic={p.name:p.read_text(errors='ignore')[:120].replace('\n',' ') for p in Path('research/fonts-source/licenses').glob('*')}
out={'generated_at':__import__('datetime').datetime.now().astimezone().isoformat(timespec='seconds'),'fonttools':__import__('fontTools').version,'source':[info(p) for p in sources],'subsets':[info(p) for p in subs],'wenkai_slices':{'count':len(wk),'bytes':sum(p.stat().st_size for p in wk),'css':'public/fonts/zh/wenkai/lxgwwenkai-regular.css'},
 'wenkai_shipped_subset':info(ROOT/'public/fonts/zh/wenkai/lxgwwenkai-subset.woff2'),'licenses':lic,'not_adopted':{'neoxihei':'IPA Font License; release binary not loaded in this pass','zhuque':'source-only repository; no ready web binary found','source_han':'OFL-1.1; Google Noto distribution used as the loaded equivalent for the same design'}}
Path('reports/m1.1-font-audit.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print(json.dumps(out,ensure_ascii=False,indent=2)[:1800])
