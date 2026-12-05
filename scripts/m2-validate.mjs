import Ajv from 'ajv'; import addFormats from 'ajv-formats'; import fs from 'node:fs';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const ajv = new Ajv({ allErrors: true, strict: false });
try { addFormats(ajv); } catch {}
for (const f of ['card.schema.json','deck.schema.json','spread.schema.json','spreads.schema.json','session.schema.json','reading-input.schema.json']) {
  ajv.addSchema(read(`data/m2/schemas/${f}`), f);
}
const deck = read('data/deck.rws.json');
const catalogue = read('data/m2/spreads.json');
const session = read('data/m2/examples/session.example.json');
const input = read('data/m2/examples/reading-input.example.json');
const checks = [];
const run = (name, schema, data) => {
  const fn = ajv.getSchema(schema) || ajv.compile(read(`data/m2/schemas/${schema}`));
  const ok = fn(data); checks.push({ name, ok, errors: ok ? [] : fn.errors });
};
run('deck','deck.schema.json',deck);
run('spreads','spreads.schema.json',catalogue);
run('session','session.schema.json',session);
run('reading-input','reading-input.schema.json',input);
const ids=deck.cards.map(c=>c.card_id);
checks.push({name:'78 unique card ids',ok:ids.length===78&&new Set(ids).size===78,errors:[]});
checks.push({name:'22 major',ok:deck.cards.filter(c=>c.arcana_type==='major').length===22,errors:[]});
for(const suit of ['Wands','Cups','Swords','Pentacles']) checks.push({name:`14 ${suit}`,ok:deck.cards.filter(c=>c.suit===suit).length===14,errors:[]});
for(const s of catalogue.spreads){
  const countOk=s.positions.length===s.count;
  const layoutOk=s.layout.desktop.length===s.count&&s.layout.mobile.length===s.count;
  const posIds=new Set(s.positions.map(p=>p.position_id));
  checks.push({name:`spread ${s.spread_id} positions/layout`,ok:countOk&&layoutOk&&posIds.size===s.positions.length,errors:[]});
}
checks.push({name:'12 official + legacy',ok:catalogue.spreads.filter(s=>s.source_type!=='legacy').length===12&&catalogue.spreads.length===14,errors:[]});
const out={generated_at:new Date().toISOString(),pass:checks.every(c=>c.ok),checks}; fs.writeFileSync('reports/m2-schema-validation.json',JSON.stringify(out,null,2)); console.log(JSON.stringify(out,null,2)); process.exit(out.pass?0:1);
