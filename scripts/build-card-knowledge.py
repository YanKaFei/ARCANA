#!/usr/bin/env python3
"""Build a compact, source-located card knowledge index from Arcanum Atlas.
Only short public-domain quotations and metadata are copied; the vault itself is read-only."""
from pathlib import Path
import os, re, json, datetime
ATLAS = Path(os.environ.get('ARCANUM_ATLAS_PATH', str(Path.home() / 'Desktop' / 'Arcanum Atlas')))
ROOT = Path(__file__).resolve().parents[1]
DECK = json.loads((ROOT/'data/deck.rws.json').read_text())
COMMIT = os.popen(f'git -C "{ATLAS}" rev-parse --short HEAD').read().strip()

def fm(text):
    m = re.search(r'^---\n(.*?)\n---', text, re.S)
    block = m.group(1) if m else ''
    out = {}
    for key in ('id','title_zh','title_en','status','rights_status','research_maturity'):
        mm = re.search(r'^'+key+r':\s*(.*)$', block, re.M)
        out[key] = mm.group(1).strip().strip('"') if mm else ''
    return out

def section(text, needle):
    m = re.search(r'(?m)^##[^\n]*'+re.escape(needle)+r'[^\n]*\n(.*?)(?=^## |\Z)', text, re.S)
    return m.group(1).strip() if m else ''
def blockquote(body):
    lines = []
    for line in body.splitlines():
        if line.startswith('>'):
            lines.append(re.sub(r'^>\s?', '', line).strip())
        elif lines:
            break
    return ' '.join(lines).strip()
def first_para(body):
    for line in body.splitlines():
        line=line.strip()
        if line and not line.startswith(('#','|','-','>','*')): return line
    return ''

records=[]
for p in (ATLAS/'vault/records/Research').glob('RSCH-*.md'):
    t=p.read_text()
    f=fm(t)
    if f.get('id') and ('Tarot' in f.get('title_en','') or 'tarot' in f.get('title_en','') or 'RWS' in f.get('title_en','') or 'RWS' in f.get('title_zh','') or '卡片' in f.get('title_zh','')):
        records.append({'path':p,'fm':f,'text':t})
# simple Chinese-name match; fall back to English keywords
RANK_NUM={'Two':'2','Three':'3','Four':'4','Five':'5','Six':'6','Seven':'7','Eight':'8','Nine':'9','Ten':'10'}
def english_variants(card):
    name=card['name']
    out=[name.lower().replace('the ','').replace('judgment','judgement')]
    parts=name.split(' of ')
    if len(parts)==2 and parts[0] in RANK_NUM:
        out.append((RANK_NUM[parts[0]]+' of '+parts[1]).lower())
        out.append(('RWS '+RANK_NUM[parts[0]]+' of '+parts[1]).lower())
    return out
def find_record(card):
    zh=card['name_zh']
    for r in records:
        if zh and zh in r['fm']['title_zh'] and ('RWS' in r['fm']['title_zh'] or '基础原典' in r['fm']['title_zh'] or '单牌' in r['fm']['title_zh']):
            return r
    for r in records:
        title=(r['fm']['title_en']+' '+r['fm']['title_zh']).lower()
        if any(en in title for en in english_variants(card)) and ('rws' in title or 'tarot' in title):
            return r
    return None

# parse the 22 major Part III machine translations (original + translation)
trans={}
t0110=(ATLAS/'vault/records/Research/RSCH-0110_Waite_PartIII_Major_Translation.md')
if t0110.exists():
    txt=t0110.read_text()
    for m in re.finditer(r'(?ms)^##\s+\d+\.\s+([^\n/]+?)\s*/\s*([^\n]+)\n(.*?)(?=^##\s+\d+\.|\Z)', txt):
        en=m.group(1).strip(); zh_name=m.group(2).strip(); body=m.group(3)
        enq=re.search(r'\*\*原文\*\*[：:]\s*(.+)', body)
        tr=re.search(r'\*\*译文\*\*[：:]\s*(.+)', body)
        key=en.lower().replace('the last judgment','judgment').replace('last judgment','judgment').replace('fortitude','strength')
        trans[key] = {'en': enq.group(1).strip() if enq else '', 'zh':tr.group(1).strip() if tr else '', 'record':'RSCH-0110'}
# seed image observations
seed=json.loads((ROOT/'data/atlas-seed.json').read_text())
obs={c['id']:c['image_observed'] for c in seed['cards'] if c.get('image_observed')}
cards={}; missing=[]
for c in DECK['cards']:
    r=find_record(c)
    if not r:
        missing.append((c['id'],c['name_zh'])); continue
    text=r['text']
    wt=section(text,'Waite Part III') or section(text,'Waite III')
    quote=blockquote(wt)
    book=blockquote(section(text,'Book T')) or first_para(section(text,'Book T'))
    key=c['name'].lower().replace('judgment','judgment')
    tr=trans.get(key) or trans.get(key.replace('judgment','judgement'))
    # deep dossier may have image observation under "真实图像"/"图像"
    image=obs.get(c['id'])
    if not image:
        body=section(text,'真实图像') or section(text,'图像')
        image=first_para(body) if body else ''
    if tr and tr.get('en'):
        quote=tr['en']
    cards[c['id']]={
      'record': r['fm']['id'], 'path': str(r['path'].relative_to(ATLAS)),
      'status': r['fm']['status'], 'maturity': r['fm']['research_maturity'] or 'L2_PRIMARY_EXTRACT',
      'rights': r['fm']['rights_status'],
      'quote_en': quote, 'quote_zh': tr['zh'] if tr else '', 'translation_record': tr['record'] if tr else '',
      'translation_status': 'machine_draft' if tr else 'none',
      'book_t': book, 'image_observed': image
    }
out={'generated_at':datetime.datetime.now().astimezone().isoformat(timespec='seconds'),
     'atlas_commit':COMMIT,'count':len(cards),'missing':missing,'cards':cards}
(ROOT/'data/card-knowledge.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
print('matched',len(cards),'missing',len(missing))
print(missing)
print('with zh',sum(1 for x in cards.values() if x['quote_zh']))
