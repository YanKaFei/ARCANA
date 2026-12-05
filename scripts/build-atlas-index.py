#!/usr/bin/env python3
"""Build the public Atlas coverage index from Arcanum Atlas, read-only."""
from pathlib import Path
import os
import json, subprocess, datetime, csv
ATLAS = Path(os.environ.get('ARCANUM_ATLAS_PATH', str(Path.home() / 'Desktop' / 'Arcanum Atlas')))
ROOT = Path(__file__).resolve().parents[1]
deck = json.loads((ROOT/'data/deck.rws.json').read_text())
DEEP = {
 'RWS-00': ('RSCH-0029', 'image_observed'),
 'RWS-01': ('RSCH-0034', 'image_observed'),
 'RWS-12': ('RSCH-0031', 'image_observed'),
 'RWS-54': ('RSCH-0032', 'image_observed'),
 'RWS-40': ('RSCH-0033', 'image_observed'),
}
PART_II_FULL = {'RWS-01', 'RWS-02', 'RWS-03', 'RWS-04', 'RWS-05', 'RWS-11', 'RWS-12', 'RWS-13', 'RWS-17', 'RWS-18'}  # RSCH-0111, 10/22, machine draft
commit = subprocess.check_output(['git','-C',str(ATLAS),'rev-parse','--short','HEAD'], text=True).strip()
stats_raw = subprocess.check_output(['python3', str(ATLAS/'scripts/arcanum_vault.py'), 'stats', '--vault', 'vault'], cwd=ATLAS, text=True)
stats = json.loads(stats_raw)
def read_csv(rel):
    p = ATLAS/rel
    return list(csv.DictReader(p.open())) if p.exists() else []
coverage = read_csv('reports/M51_TAROT_CARD_COVERAGE.csv')
summary_map = {r['metric']: r for r in coverage}
with (ROOT/'data/atlas-coverage.json').open('w') as f: pass
cards=[]
for c in deck['cards']:
    deep = c['id'] in DEEP
    p2 = c['id'] in PART_II_FULL
    rec, visual = DEEP.get(c['id'], (None, 'not reviewed'))
    card = {
      **{k:v for k,v in c.items() if k != 'coverage'},
      'research': {
        'depth': 'L3 card section analysed' if deep else 'L2 primary extract',
        'visual': visual,
        'waite_iii': True,
        'waite_ii': bool(c['arcana']=='Major'),
        'waite_ii_full_translation': p2,
        'book_t': 'mapped' if deep else ('mapped/candidate' if c['arcana']=='Major' else 'table available, not mapped'),
        'translation': ('Part II + Part III machine draft' if p2 else ('Part III machine draft + Part II summary' if c['arcana']=='Major' else ('Chinese synopsis in dossier' if deep else 'none'))),
        'review': 'review_pending',
        'rights': 'public domain scan, 1909/1910'
      },
      'research_record': rec,
      'translation_record': 'RSCH-0111' if p2 else ('RSCH-0110' if c['arcana']=='Major' else None)
    }
    cards.append(card)
summary = {
 'atlas_commit': commit,
 'atlas_records': stats['records'],
 'atlas_sources': stats['by_type'].get('SourceDocument', 0),
 'atlas_edges': sum(stats['edges'].values()),
 'atlas_warnings': 1468,
 'total_cards': 78,
 'deep_dossiers': 5,
 'base_only': 73,
 'waite_part_iii_extracted': 78,
 'waite_part_ii_major_integrated': 22,
 'waite_part_ii_full_translation': 10,
 'book_t_written': 78,
 'book_t_identity_verified': 62,
 'book_t_ambiguous': 16,
 'chinese_summary': 22,
 'literal_full_translation_all_78': 0,
 'major_part_iii_machine_draft': 22,
 'image_asset_records': stats['by_type'].get('ImageAsset', 0),
 'images_visually_read': 5,
 'human_reviewed': 0,
 'status_note': 'AI-derived records remain review_pending. M54–M55 accumulated 10/22 Part II full translations (machine draft). No human expert certification is claimed.'
}
out = {'generated_at': datetime.datetime.now().astimezone().isoformat(timespec='seconds'), 'summary': summary, 'cards': cards}
(ROOT/'data/atlas-coverage.json').write_text(json.dumps(out, ensure_ascii=False, indent=2))
print(json.dumps(summary, ensure_ascii=False, indent=2))
