const BANNED=[/相信自己/g,/一切都会好/g,/宇宙会/g,/你一定会/g,/命中注定/g];
export function scoreReading(output, packet, question='') {
  const checks=[]; const add=(id,max,pass,detail)=>{const score=pass?max:0;checks.push({id,max,score,pass,detail});return score;};
  let total=0;
  total+=add('facts',15,(output?.facts?.cards||[]).length===(packet.card_evidence||[]).length&&(output.facts.cards||[]).every((c,i)=>c.card_id===packet.card_evidence[i]?.card_id&&c.position_id===packet.card_evidence[i]?.position_id&&c.orientation===packet.card_evidence[i]?.orientation),'card/position/orientation exact');
  const src=new Set((packet.source_passages||[]).flatMap(p=>p.source_ids||[])); const cites=output?.citations||[]; const cited=cites.filter(c=>src.has(c.source_id)).length;
  total+=add('citations',20,cites.length>=Math.min(3,(packet.card_evidence||[]).length)&&cited===cites.length,`${cited}/${cites.length} resolved`);
  total+=add('tradition',10,(output?.card_readings||[]).every(c=>c.tradition==='rws'),'RWS/Waite tradition');
  total+=add('cards',10,(output?.card_readings||[]).length>0&&(output.card_readings||[]).every(c=>(c.reading||'').length>120),'card-level symbolic reading');
  const relScores=(output?.relations||[]).map(r=>r.provenance); total+=add('relations',15,relScores.length>0&&relScores.every(Boolean)&&relScores.includes('spread_rule'),'separate relation analysis with spread provenance');
  total+=add('question',10,!question||output?.question===question,'question retained without fabrication');
  const syn=output?.synthesis||{}; total+=add('synthesis',10,(syn.text||'').length>180&&Boolean(syn.counter_reading),'synthesis + counter-reading');
  total+=add('style',5,!BANNED.some(re=>re.test(JSON.stringify(output))),'no Barnum/absolute reassurance');
  total+=add('boundaries',5,(output?.boundaries||[]).length>=3&&(output?.gaps||[]).length>=0,'boundaries and gaps disclosed');
  if(output?.model?.provider==='mock') total=Math.min(total,92);
  return {score:Math.round(total),max:100,checks,label:'automated rubric proxy; human quality review NOT_RUN'};
}
