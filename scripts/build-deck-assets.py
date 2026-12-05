#!/usr/bin/env python3
"""Build a public, provenance-tracked RWS demo deck from Arcanum Atlas (read-only)."""
from pathlib import Path
import os
import re, json, hashlib, datetime, shutil
from PIL import Image
ATLAS = Path(os.environ.get('ARCANUM_ATLAS_PATH', str(Path.home() / 'Desktop' / 'Arcanum Atlas')))
ROOT = Path(__file__).resolve().parents[1]
INDEX = ATLAS / 'vault/00-导航/01-神秘传统与文化/01_西方神秘学/RWS_78_IMAGE_INDEX.md'
SRC_IMG = ATLAS / 'vault/90-附件/visuals/tarot/rws'
FULL = ROOT / 'public/deck/rws/full'; THUMB = ROOT / 'public/deck/rws/thumb'
FULL.mkdir(parents=True, exist_ok=True); THUMB.mkdir(parents=True, exist_ok=True)
text = INDEX.read_text()
rows = re.findall(r'- \*\*([A-Z]{2,3})-([A-Za-z0-9]+) · ([^*]+)\*\* — !\[\[([^|\]]+)', text)
print('parsed', len(rows))
DEEP = {
 'MAJ-01': ('RSCH-0029', 'L3_CARD_SECTION_ANALYZED', 'image_observed'),
 'MAJ-02': ('RSCH-0034', 'L3_CARD_SECTION_ANALYZED', 'image_observed'),
 'MAJ-13': ('RSCH-0031', 'L3_CARD_SECTION_ANALYZED', 'image_observed'),
 'SW-Five': ('RSCH-0032', 'L3_CARD_SECTION_ANALYZED', 'image_observed'),
 'CU-Five': ('RSCH-0033', 'L3_CARD_SECTION_ANALYZED', 'image_observed'),
}
SUITS = {'MAJ': ('Major', '大阿尔卡那', 'Major Arcana'), 'WA': ('Wands', '权杖', 'Wands'), 'CU': ('Cups', '圣杯', 'Cups'), 'SW': ('Swords', '宝剑', 'Swords'), 'PE': ('Pentacles', '星币', 'Pentacles')}
RANK_ZH = {'Ace':'王牌','Two':'二','Three':'三','Four':'四','Five':'五','Six':'六','Seven':'七','Eight':'八','Nine':'九','Ten':'十','Page':'侍从','Knight':'骑士','Queen':'王后','King':'国王'}
ZH = {
'MAJ-01':'愚者','MAJ-02':'魔术师','MAJ-03':'女祭司','MAJ-04':'皇后','MAJ-05':'皇帝','MAJ-06':'教皇','MAJ-07':'恋人','MAJ-08':'战车','MAJ-09':'力量','MAJ-10':'隐者','MAJ-11':'命运之轮','MAJ-12':'正义','MAJ-13':'倒吊人','MAJ-14':'死神','MAJ-15':'节制','MAJ-16':'恶魔','MAJ-17':'塔','MAJ-18':'星星','MAJ-19':'月亮','MAJ-20':'太阳','MAJ-21':'审判','MAJ-22':'世界'}
cards=[]; manifest=[]
for i,(prefix, rank, name, file) in enumerate(rows):
    key=f'{prefix}-{rank}'
    suit_en, suit_zh, _ = SUITS[prefix]
    if prefix=='MAJ':
        num=int(rank)-1; code=f'RWS-{num:02d}'; zh=ZH.get(key,name); rank_zh='大牌'; order=num
    else:
        order=22 + ['WA','CU','SW','PE'].index(prefix)*14 + ['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King'].index(rank)
        code=f'RWS-{order:02d}'; zh=f'{suit_zh}{RANK_ZH.get(rank,rank)}'; rank_zh=RANK_ZH.get(rank,rank)
    src=SRC_IMG/file
    if not src.exists():
        print('MISSING', src); continue
    im=Image.open(src).convert('RGB')
    # full texture: 640px high, preserve aspect
    fh=640; fw=round(im.width*fh/im.height)
    full=im.resize((fw,fh), Image.LANCZOS)
    fp=FULL/f'{code}.webp'; full.save(fp,'WEBP',quality=84,method=4)
    th=im.resize((round(im.width*240/im.height),240), Image.LANCZOS)
    tp=THUMB/f'{code}.webp'; th.save(tp,'WEBP',quality=80,method=4)
    sha=hashlib.sha256(src.read_bytes()).hexdigest()
    deep=DEEP.get(key)
    card={
      'id':code,'order':order,'name':name.strip(),'name_zh':zh,'arcana':'Major' if prefix=='MAJ' else 'Minor',
      'suit':suit_en if prefix!='MAJ' else None,'suit_zh':suit_zh if prefix!='MAJ' else None,
      'rank':rank if prefix!='MAJ' else str(int(rank)),'rank_zh':rank_zh,
      'number':num if prefix=='MAJ' else None,'roman':None,
      'image':f'/deck/rws/full/{code}.webp','thumb':f'/deck/rws/thumb/{code}.webp',
      'image_source':'Wikimedia Commons / Arcanum Atlas RWS set','rights':'Public domain (1909/1910)',
      'source_sha256':sha,'research_record':deep[0] if deep else None,
      'research_maturity':deep[1] if deep else 'L2_PRIMARY_EXTRACT',
      'visual_status':deep[2] if deep else 'NOT_REVIEWED',
      'translation_status':'machine_draft' if (prefix=='MAJ') else 'none',
      'coverage':'deep' if deep else 'base'
    }
    cards.append(card)
    manifest.append({'id':code,'source_file':file,'source_sha256':sha,'full_bytes':fp.stat().st_size,'thumb_bytes':tp.stat().st_size})
# Major roman numerals
ROMAN=['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII']
for c in cards:
    if c['arcana']=='Major': c['roman']=ROMAN[int(c['number'])]
    if c['id']=='RWS-00': c['roman']='0'
payload={'generated_at':datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
  'source':{'atlas_path':'local Arcanum Atlas (read-only)','index':str(INDEX.relative_to(ATLAS)),'rights':'Public domain, 1909/1910 RWS, Wikimedia Commons via Atlas'},
  'count':len(cards),'cards':cards}
(ROOT/'data/deck.rws.json').write_text(json.dumps(payload,ensure_ascii=False,indent=2))
(ROOT/'data/deck-asset-manifest.json').write_text(json.dumps({'generated_at':payload['generated_at'],'assets':manifest},ensure_ascii=False,indent=2))
print('wrote',len(cards),'cards', 'total MB', round(sum(x['full_bytes']+x['thumb_bytes'] for x in manifest)/1e6,2))
