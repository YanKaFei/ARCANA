#!/usr/bin/env python3
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.misc.transform import Transform
from pathlib import Path
import re
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/brand'; OUT.mkdir(parents=True,exist_ok=True)

def glyph_path(font_path, char, size=100):
    f=TTFont(font_path)
    cmap=f.getBestCmap(); name=cmap.get(ord(char))
    gs=f.getGlyphSet(); glyph=gs[name]
    pen=SVGPathPen(gs)
    # normalize by font units: place baseline at 0, cap height roughly 0.72em
    upm=f['head'].unitsPerEm
    sx=size/upm
    # y flip for SVG, baseline at size*.82
    t=Transform(sx,0,0,-sx,0,size*.82)
    glyph.draw(TransformPen(pen,t))
    path=pen.getCommands()
    b=glyph.getBounds() if hasattr(glyph,'getBounds') else None
    f.close()
    return path

def make(font, fill, outline, bg=None, tracking=0, hatch=False, cls='a', font2=None):
    p1=glyph_path(font,'秘',140); p2=glyph_path(font2 or font,'仪',140)
    # each path has baseline at 114.8, width ~140; place second at 165+tracking
    x2=170+tracking
    body=f'<path d="{p1}" fill="{fill}" stroke="{outline}" stroke-width="1.2"/><path d="{p2}" transform="translate({x2} 0)" fill="{fill}" stroke="{outline}" stroke-width="1.2"/>'
    if hatch:
        body=f'<defs><pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="5" stroke="#8E2F2A" stroke-width=".55" opacity=".9"/></pattern><clipPath id="c"><path d="{p1}"/><path d="{p2}" transform="translate({x2} 0)"/></clipPath></defs>'+body+f'<rect width="420" height="180" fill="url(#h)" clip-path="url(#c)" opacity=".55"/>'
    seal='<rect x="386" y="22" width="24" height="24" fill="none" stroke="#8E2F2A" stroke-width="1"/><rect x="392" y="28" width="12" height="12" fill="#8E2F2A"/>'
    if cls=='c':
        seal='<line x1="0" y1="154" x2="420" y2="154" stroke="#B39A65" stroke-width=".8" opacity=".6"/>'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 180" role="img" aria-labelledby="t"><title id="t">秘仪</title><desc>ARCANA Chinese wordmark, scheme {cls.upper()}</desc>{body}{seal}</svg>'''

serif=ROOT/'research/fonts-source/noto-serif/NotoSerifSC-400.ttf'
sans=ROOT/'research/fonts-source/noto-sans/NotoSansSC-400.ttf'
wenkai=ROOT/'public/fonts/zh/wenkai/files/lxgwwenkai-regular-subset-4.woff2'
# WenKai subset 4 is symbol only; use a CJK subset file that contains 秘仪. Find a slice with both.
import glob
wenkai_paths=[]
for ch in ['秘','仪']:
    found=None
    for p in glob.glob(str(ROOT/'public/fonts/zh/wenkai/files/*.woff2')):
        try:
            f=TTFont(p); cmap=f.getBestCmap(); f.close()
            if cmap.get(ord(ch)):
                found=p; break
        except Exception: pass
    wenkai_paths.append(found or serif)
print('wenkai',wenkai_paths)
(OUT/'wordmark-a.svg').write_text(make(serif,'#C8AF79','#8E6F3F',tracking=8,cls='a'))
(OUT/'wordmark-b.svg').write_text(make(wenkai_paths[0],'#E7DECA','#8E2F2A',tracking=18,hatch=True,cls='b',font2=wenkai_paths[1]))
(OUT/'wordmark-c.svg').write_text(make(sans,'#DFD2B6','#DFD2B6',tracking=34,cls='c'))
(OUT/'wordmark-final.svg').write_text((OUT/'wordmark-a.svg').read_text())
PY
