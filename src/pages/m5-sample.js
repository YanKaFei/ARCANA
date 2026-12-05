// M5-A only: clearly labelled demonstration material. Never mixed with real archives.
export const M5_SAMPLE_NOTICE = '示例数据 · 不代表你的历史 · 不写入个人档案';
const card = (id,name,zh,img,pos,orientation) => ({id,name,name_zh:zh,image:img,position:pos,orientation});
export const records = [
  {
    archive_id:'ARC-DEMO-0001', session_id:'DEMO-7C4F-01', created_at:'2026-11-17T21:40:00+08:00',
    question:null, question_saved:false, deck:'RWS 1909', tradition:'Rider–Waite–Smith',
    spread:{id:'three',name:'三牌阵',version:'1.0'}, snapshot:'7c4fc15', methodology:'M4.1',
    tags:['夜','工作'], favorite:true,
    cards:[card('RWS-03','The Empress','女皇','/deck/rws/full/RWS-03.webp','过去','upright'),card('RWS-09','The Hermit','隐者','/deck/rws/full/RWS-09.webp','现在','reversed'),card('RWS-16','The Tower','高塔','/deck/rws/full/RWS-16.webp','未来','upright')],
    note:'我没有保存问题，只保留了桌面。女皇与隐者之间，像是一段从照料他人转向照料自己的路。',
    reflections:[{at:'2026-11-18T08:10:00+08:00',text:'第二天回看，高塔不再像灾难，更像一次必须发生的腾空。'},{at:'2026-11-22T23:05:00+08:00',text:'我仍然不想把这次牌阵解释成对现实的判决。它更像一张我允许自己停下来看的图。'}]
  },
  {
    archive_id:'ARC-DEMO-0002', session_id:'DEMO-7C4F-02', created_at:'2026-11-20T07:15:00+08:00',
    question:'我尚未看见的是什么？', question_saved:true, deck:'RWS 1909', tradition:'Rider–Waite–Smith',
    spread:{id:'celtic',name:'凯尔特十字·韦特十位版',version:'1.0'}, snapshot:'7c4fc15', methodology:'M4.1',
    tags:['关系','边界'], favorite:false,
    cards:[card('RWS-02','The High Priestess','女祭司','/deck/rws/full/RWS-02.webp','核心','upright'),card('RWS-13','Death','死神','/deck/rws/full/RWS-13.webp','交叉','reversed'),card('RWS-18','The Moon','月亮','/deck/rws/full/RWS-18.webp','根源','upright'),card('RWS-21','The World','世界','/deck/rws/full/RWS-21.webp','目标','upright')],
    note:'“尚未看见”在这里不是缺少答案，而是一个仍然被保存为问题的空间。',
    reflections:[]
  },
  {
    archive_id:'ARC-DEMO-0003', session_id:'DEMO-7C4F-03', created_at:'2026-11-23T19:02:00+08:00',
    question:'在工作里，下一步诚实的动作是：', question_saved:true, deck:'RWS 1909', tradition:'Rider–Waite–Smith',
    spread:{id:'five',name:'五牌阵（基础）',version:'1.0'}, snapshot:'7c4fc15', methodology:'M3',
    tags:['工作','行动'], favorite:true,
    cards:[card('RWS-01','The Magician','魔术师','/deck/rws/full/RWS-01.webp','起点','upright'),card('RWS-08','Strength','力量','/deck/rws/full/RWS-08.webp','内在','upright'),card('RWS-14','Temperance','节制','/deck/rws/full/RWS-14.webp','方法','upright'),card('RWS-19','The Sun','太阳','/deck/rws/full/RWS-19.webp','结果','upright'),card('RWS-20','Judgement','审判','/deck/rws/full/RWS-20.webp','召唤','reversed')],
    note:'不是“应该更努力”，而是把力量放回可以持续的地方。',
    reflections:[{at:'2026-11-25T12:30:00+08:00',text:'节制比力量更接近这次的答案：少一点证明，多一点调配。'}]
  },
  {
    archive_id:'ARC-DEMO-0004', session_id:'DEMO-7C4F-04', created_at:'2026-11-27T22:48:00+08:00',
    question:null, question_saved:false, deck:'RWS 1909', tradition:'Rider–Waite–Smith',
    spread:{id:'single',name:'单牌之镜',version:'1.0'}, snapshot:'7c4fc15', methodology:'M4.1',
    tags:['静默'], favorite:false,
    cards:[card('RWS-17','The Star','星星','/deck/rws/full/RWS-17.webp','凝视','upright')],
    note:'没有命名问题。只留下星星。',
    reflections:[]
  }
];
export const collection = [
  {id:'COL-01',type:'card',title:'女祭司',latin:'The High Priestess',body:'在 Waite 的文本里，她既是秘密传统，也是建制秘仪的更高意义。',rights:'public_domain_verified',tags:['女祭司','Waite'],ref:'RWS-02 · RSCH-0110'},
  {id:'COL-02',type:'concept',title:'Gnosis',latin:'灵知',body:'不是知识量，而是一种被重新照亮的认识方式。此处仅保留概念索引，不展开受限正文。',rights:'metadata_only',tags:['概念','Gnosis'],ref:'Lexicon'},
  {id:'COL-03',type:'source',title:'Waite · Part I §2',latin:'The Trumps Major',body:'大阿卡那的历史牌名与作者评论；机器翻译仍待人工审校。',rights:'public_domain_verified',tags:['原典','Waite'],ref:'SRC-0108 · RSCH-0123'},
  {id:'COL-04',type:'symbol',title:'Shekinah',latin:'神圣临在',body:'与女祭司的象征阅读相关；保留为候选关系，不宣称唯一对应。',rights:'metadata_only',tags:['象征','候选'],ref:'Atlas candidate'},
  {id:'COL-05',type:'research',title:'Book T 1912',latin:'Golden Dawn',body:'当前只有摘录与对应结构，7 批翻译仍未完成（0/7）。',rights:'metadata_only',tags:['Book T','研究'],ref:'RSCH-0124'},
  {id:'COL-06',type:'reading',title:'未命名之夜',latin:'Archive demo',body:'一份没有保存问题的示例释读；只保留牌面与个人手记。',rights:'personal_demo',tags:['手记','夜'],ref:'ARC-DEMO-0001'},
  {id:'COL-07',type:'card',title:'星星',latin:'The Star',body:'图像观察尚有缺口；不以牌名替代图像学描述。',rights:'public_domain_verified',tags:['星星','图像'],ref:'RWS-17'},
  {id:'COL-08',type:'source',title:'受限研究段落',latin:'Restricted',body:'此处只显示元数据。正文、导出与前端缓存均不包含受限内容。',rights:'restricted',tags:['权利','边界'],ref:'restricted record'},
  {id:'COL-09',type:'concept',title:'象征不是预言',latin:'Method',body:'ARCANA 的个人象征研究不把共现当作历史对应，也不推断命运。',rights:'arcana_original',tags:['方法','伦理'],ref:'methodology'}
];
export const graphNodes = [
  {id:'J1',label:'未命名之夜',type:'history',x:170,y:150,r:9,detail:'占卜记录 · 三牌阵'},
  {id:'J2',label:'尚未看见',type:'history',x:300,y:110,r:11,detail:'占卜记录 · 凯尔特十字'},
  {id:'C1',label:'女祭司',type:'card',x:470,y:100,r:12,detail:'卡牌 · RWS-02'},
  {id:'C2',label:'星星',type:'card',x:650,y:165,r:12,detail:'卡牌 · RWS-17'},
  {id:'C3',label:'高塔',type:'card',x:735,y:300,r:10,detail:'卡牌 · RWS-16'},
  {id:'S1',label:'大阿卡那',type:'suit',x:560,y:255,r:18,detail:'花色/组 · Major'},
  {id:'SP1',label:'凯尔特十字',type:'spread',x:410,y:315,r:15,detail:'牌阵 · 10 位'},
  {id:'T1',label:'#边界',type:'tag',x:210,y:330,r:9,detail:'用户标签'},
  {id:'R1',label:'Waite §2',type:'source',x:595,y:420,r:13,detail:'文献 · SRC-0108'},
  {id:'SY1',label:'Shekinah',type:'symbol',x:420,y:465,r:11,detail:'候选象征关系'},
  {id:'P1',label:'我的关系',type:'personal',x:245,y:465,r:8,detail:'用户主动建立'},
  {id:'J3',label:'节制之路',type:'history',x:760,y:460,r:10,detail:'占卜记录 · 五牌阵'}
];
export const graphEdges = [
  {from:'J1',to:'C1',type:'history'},{from:'J1',to:'SP1',type:'history'},{from:'J2',to:'J1',type:'history'},
  {from:'J2',to:'C1',type:'history'},{from:'J2',to:'SP1',type:'history'},{from:'J2',to:'T1',type:'history'},
  {from:'C1',to:'S1',type:'atlas'},{from:'C2',to:'S1',type:'atlas'},{from:'C3',to:'S1',type:'atlas'},
  {from:'C1',to:'R1',type:'atlas'},{from:'C3',to:'R1',type:'candidate'},
  {from:'SY1',to:'C1',type:'candidate'},{from:'SY1',to:'R1',type:'candidate'},
  {from:'P1',to:'C2',type:'personal'},{from:'P1',to:'J1',type:'personal'},{from:'J3',to:'C3',type:'history'}
];
