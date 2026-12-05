import cardsData from '../../data/knowledge/indexes/current/cards.json' with { type: 'json' };
import sourcesData from '../../data/knowledge/indexes/current/sources.json' with { type: 'json' };
import { listArchives, getArchive } from './archive.js';
import { listCollections, listTopics } from './collection.js';
import { listRelations, RELATION_TYPES } from './relations.js';
const CARD=Object.fromEntries(cardsData.cards.map(c=>[c.card_id,c]));const SOURCE=Object.fromEntries(sourcesData.sources.map(s=>[s.id,s]));const SUIT_ZH={Wands:'权杖',Cups:'圣杯',Swords:'宝剑',Pentacles:'星币'};const DECK_ZH={'rws-1909':'RWS 1909/1910'};
export const NODE_LABEL={reading:'手记',card:'卡牌',source:'文献',topic:'专题',collection:'收藏',reflection:'反思',deck:'牌组',suit:'花色',spread:'牌阵',symbol:'象征',annotation:'注记',concept:'概念',work:'著作',research:'研究记录',image:'图像'};
export const EDGE_LABEL={appearance:'出现于占卜',reflection:'反思属于手记',collection_ref:'收入收藏',topic_ref:'属于专题',card_source:'文献证据',suit_member:'花色结构',deck_use:'使用牌组',spread_use:'使用牌阵',personal:'个人关系',candidate:'候选研究'};
export const CLASS_LABEL={historical:'历史数据',evidence:'知识证据',personal:'个人象征',candidate:'候选研究'};
const key=(t,id)=>`${t}:${id}`;const node=(t,id,label,extra={})=>({id:key(t,id),type:t,entityId:id,label:label||id,...extra});
function sourceNode(id){const s=SOURCE[id];return node('source',id,s?.title_zh||s?.title_en||id,{href:s?.url||'/atlas.html',snapshot:'7c4fc15',rights:s?.rights_status||'metadata_only',subtitle:s?.id||id,date:null})}
function cardNode(id){const c=CARD[id];return node('card',id,c?.name_zh||id,{href:c?`/decks.html?card=${encodeURIComponent(id)}`:'/decks.html',image:c?.thumb||c?.image||'',subtitle:c?.name||id,rights:c?.rights_status||'metadata_only',snapshot:'7c4fc15',date:null,suit:c?.suit||'',rank:c?.rank||'',missing:!c})}
export async function buildGraph({mode='all',center=null,topicId=null,maxNodes=240,classes=null,types=null,from=null,to=null}={}){
  const archives=await listArchives();const collections=await listCollections({});const topics=await listTopics();const relations=await listRelations();
  const nodes=new Map(),edges=new Map();
  const addNode=n=>{if(!n||nodes.has(n.id))return nodes.get(n.id);if(nodes.size>=maxNodes)return null;nodes.set(n.id,n);return n};
  const addEdge=(source,target,type,cls,extra={})=>{if(!source||!target)return;const id=`${source}>${target}:${type}`;if(edges.has(id))return;if(edges.size>=maxNodes*3)return;edges.set(id,{id,source,target,type,class:cls,label:EDGE_LABEL[type]||type,provenance:cls,...extra})};
  // Archives / notes / reflections
  for(const a of archives.slice(0,120)){
    const d=await getArchive(a.archive_id);if(!d)continue;const date=a.created_at;const rn=addNode(node('reading',a.archive_id,a.title,{href:`/journal.html?archive=${encodeURIComponent(a.archive_id)}`,subtitle:a.spread_name||a.spread,date,snapshot:a.knowledge_snapshot_id,rights:'personal',favorite:a.favorite,note:a.question_saved?null:undefined}));if(!rn)continue;
    const spread=addNode(node('spread',a.spread||'unknown',a.spread_name||a.spread||'牌阵',{href:'/atlas.html',subtitle:a.spread_version||'',date,snapshot:a.knowledge_snapshot_id,rights:'metadata_only'}));addEdge(rn.id,spread.id,'spread_use','historical',{citation:`${a.spread} / ${a.spread_version||''}`});
    const deck=addNode(node('deck',a.deck_id||'rws-1909',DECK_ZH[a.deck_id]||a.deck_id||'RWS',{href:'/decks.html',subtitle:a.tradition_id||'',date,snapshot:a.knowledge_snapshot_id,rights:'public_domain_verified'}));addEdge(rn.id,deck.id,'deck_use','historical',{citation:a.tradition_id||''});
    for(const c of a.cards||[]){const cn=addNode(cardNode(c.card_id));if(!cn)continue;addEdge(rn.id,cn.id,'appearance','historical',{citation:`${c.position_name||''} · ${c.orientation==='reversed'?'逆位':'正位'}`,position:c.position_name,orientation:c.orientation});const suit=c.suit||cn.suit;if(suit){const sn=addNode(node('suit',suit,SUIT_ZH[suit]||suit,{href:'/decks.html',subtitle:'花色',rights:'metadata_only',snapshot:a.knowledge_snapshot_id}));addEdge(cn.id,sn.id,'suit_member','evidence',{citation:`Atlas 卡牌花色：${suit}`,snapshot:a.knowledge_snapshot_id});}for(const sid of CARD[c.card_id]?.source_ids||[]){const src=addNode(sourceNode(sid));if(src)addEdge(cn.id,src.id,'card_source','evidence',{citation:sid,snapshot:'7c4fc15',rights:src.rights});}}
    for(const r of d.reflections||[]){const rfn=addNode(node('reflection',r.reflection_id,'反思',{href:`/journal.html?archive=${encodeURIComponent(a.archive_id)}`,subtitle:r.text?.slice(0,36)||'',date:r.created_at,snapshot:a.knowledge_snapshot_id,rights:'personal',private:true}));addEdge(rn.id,rfn.id,'reflection','historical',{citation:'手记反思',date:r.created_at});}
    if(nodes.size>=maxNodes)break;
  }
  // Collections
  for(const c of collections){const cn=addNode(node('collection',c.collection_id,c.personal_title||c.entity_title||c.entity_id,{href:'/collection.html',subtitle:`${c.entity_type} · ${c.rights_status}`,date:c.created_at,snapshot:c.snapshot_id,rights:c.rights_status,image:c.metadata?.image||''}));if(!cn)continue;const et=c.entity_type==='image'?'image':c.entity_type;const targetType=et==='card'?'card':et==='source'?'source':et==='reading'?'reading':et;const target=et==='card'?cardNode(c.entity_id):et==='source'?sourceNode(c.entity_id):node(targetType,c.entity_id,c.entity_title||c.entity_id,{href:c.entity_type==='reading'?`/journal.html?archive=${encodeURIComponent(c.entity_id)}`:'/atlas.html',subtitle:c.entity_type,rights:c.rights_status,snapshot:c.snapshot_id,date:c.created_at});const tn=addNode(target);if(tn)addEdge(cn.id,tn.id,'collection_ref','historical',{citation:`收藏建立于 ${c.created_at}`,snapshot:c.snapshot_id});}
  // Topics
  for(const t of topics){const tn=addNode(node('topic',t.topic_id,t.name,{href:'/collection.html',subtitle:(t.tags||[]).join(' · ')||'个人专题',date:t.created_at,snapshot:'7c4fc15',rights:'personal'}));if(!tn)continue;for(const cid of t.collection_ids||[]){const cn=nodes.get(key('collection',cid));if(cn)addEdge(tn.id,cn.id,'topic_ref','historical',{citation:'个人专题组织'});}}
  // User-created personal relations
  for(const r of relations){if(r.research_status==='candidate'&&classes&&!classes.includes('candidate'))continue;const a=nodes.get(key(r.source_type,r.source_id))||addNode(node(r.source_type,r.source_id,r.source_title||r.source_id,{subtitle:'个人关系端点',rights:'personal',snapshot:r.snapshot_id,date:r.created_at}));const b=nodes.get(key(r.target_type,r.target_id))||addNode(node(r.target_type,r.target_id,r.target_title||r.target_id,{subtitle:'个人关系端点',rights:'personal',snapshot:r.snapshot_id,date:r.created_at}));if(!a||!b)continue;const cls=r.research_status==='candidate'?'candidate':'personal';addEdge(a.id,b.id,r.relation_type,cls,{relationId:r.relation_id,citation:r.citation||'用户主动建立',note:r.note||'',date:r.created_at,updated_at:r.updated_at,snapshot:r.snapshot_id,userCreated:true});}
  let ns=[...nodes.values()],es=[...edges.values()];
  if(types&&types.length)ns=ns.filter(n=>types.includes(n.type));
  const nsIds=new Set(ns.map(n=>n.id));es=es.filter(e=>nsIds.has(e.source)&&nsIds.has(e.target)&&(!classes||classes.includes(e.class)));
  if(from){ns=ns.filter(n=>!n.date||n.date>=from);es=es.filter(e=>!e.date||e.date>=from);}
  if(to){ns=ns.filter(n=>!n.date||n.date<=to+'T23:59:59');es=es.filter(e=>!e.date||e.date<=to+'T23:59:59');}
  const keep=new Set(es.flatMap(e=>[e.source,e.target]));if(mode==='focus'&&center){const start=keep.has(center)?center:null;if(start){const near=new Set([start]);for(const e of es)if(e.source===start)near.add(e.target);else if(e.target===start)near.add(e.source);ns=ns.filter(n=>near.has(n.id));const ids=new Set(ns.map(n=>n.id));es=es.filter(e=>ids.has(e.source)&&ids.has(e.target)&&(e.source===start||e.target===start));}else{ns=[];es=[];}}
  if(mode==='topic'&&topicId){const tid=key('topic',topicId);const near=new Set([tid]);for(let depth=0;depth<2;depth++){for(const e of es){if(near.has(e.source))near.add(e.target);if(near.has(e.target))near.add(e.source);}}ns=ns.filter(n=>near.has(n.id));const ids=new Set(ns.map(n=>n.id));es=es.filter(e=>ids.has(e.source)&&ids.has(e.target));}
  return {nodes:ns,edges:es,archives:archives.length,collections:collections.length,topics:topics.length,relations:relations.length,truncated:archives.length>120||nodes.size>=maxNodes};
}
export function nodeMap(graph){return new Map(graph.nodes.map(n=>[n.id,n]))}
