// いただき大戦：ルール。画面なしでも動く。io が「決める」と「見せる」を受け持つ
(function(R){
const{CARD,RECIPE,WHO,ELS,WEAK,CRAVE,QUEST,MIX,TWIST}=R.DATA;
const HP=40,HPMAX=60,MPMAX=30,HANDMAX=10,NIGHT=10,FULL=3;
const kg=n=>n[0]==='「'?n:`「${n}」`,rnd=n=>Math.random()*n|0,pick=a=>a[rnd(a.length)];
const POOL=Object.values(CARD).filter(c=>c.wt>0),SUM=POOL.reduce((a,c)=>a+c.wt,0);
const drawId=f=>{if(f){const a=POOL.filter(f);return pick(a).id}let r=Math.random()*SUM;for(const c of POOL)if((r-=c.wt)<0)return c.id;return'pan'};
const as=c=>c.as||c.k;
const elOf=(G,c)=>G.erased.includes(c.el)?'無':c.el;
function newGame(who,you=0,odd=true){const G={odd:!!odd,twist:odd?{k:pick(Object.keys(TWIST))}:null,used:[],round:1,turn:0,king:-1,erased:[],uid:1,log:[],over:false,you,stats:{dealt:0,kills:0,eats:0,recipes:[]}};
 G.p=who.map((w,i)=>({i,who:w,n:WHO[w].n,hp:HP,mp:10,g:20,belly:[],crave:0,dark:0,buff:1,help:null,hand:[],dead:false,prev:HP}));
 G.p.forEach(p=>{refill(G,p);if(!p.hand.some(c=>as(CARD[c.id])==='W'))p.hand[0].id=drawId(c=>c.k==='W'&&!c.hit)});return G}
const size=()=>8;
const give=(G,p,id)=>{if(p.hand.length<HANDMAX){p.hand.push({u:G.uid++,id});return true}return false};
// 11％の確率で、手札の材料とつながる合体料理の片割れを引く
function lucky(p){const ids=p.hand.map(c=>c.id),l=[];for(const r of RECIPE){const m=r.c.filter(x=>!ids.includes(x));if(m.some(x=>!CARD[x].wt))continue;if(m.length&&m.length<r.c.length)l.push(...m,...(m.length===1&&r.c.length===3?[m[0],m[0],m[0]]:[]))}return l.length?pick(l):null}
function refill(G,p){while(p.hand.length<size(p))give(G,p,Math.random()<.11&&lucky(p)||drawId())}
const alive=G=>G.p.filter(p=>!p.dead);
const foes=(G,p)=>G.p.filter(q=>!q.dead&&q!==p);
// 腹の中：最後に食べた属性つきの札が、体の属性になる
const bodyEl=(G,p)=>{for(let i=p.belly.length-1;i>=0;i--){const e=elOf(G,CARD[p.belly[i]]);if(e!=='無')return e}return'無'};
const darkOk=(G,q)=>['光','闇'].includes(bodyEl(G,q));
const ultName=p=>p.belly.map(i=>CARD[i].b||'').join('')+WHO[p.who].un;
// 必殺技は全員共通。腹の中の3つだけで決まる
const ultOf=(G,p)=>{const ds=p.belly.map(i=>CARD[i]),e=elOf(G,ds[0]),pure=e!=='無'&&ds.every(d=>elOf(G,d)===e),all=ds.some(d=>d.all);
 return{n:ultName(p),all,pure:pure?e:'',crave:ds.some(d=>d.crave),dark:ds.some(d=>d.dark),v:Math.round((6+.42*ds.reduce((a,d)=>a+(d.gold||d.el==='闇'?9:d.v),0))*(all?.6:1)*(pure?1.5:1))}};
// 選んだカードで攻撃を組み立てる。組めなければ null
function build(G,p,cs){if(!cs.length)return null;const ds=cs.map(c=>CARD[c.id]);
 if(ds.some(d=>as(d)!=='W'&&d.k!=='P'))return null;
 if(ds.reduce((a,d)=>a+(d.mp||0),0)>p.mp)return null;
 const ids=ds.map(d=>d.id),rs=RECIPE.filter(r=>r.c.every(x=>ids.includes(x))).sort((a,b)=>b.b-a.b),r=rs[0];
 const mains=ds.filter(d=>as(d)==='W');if(mains.length>1&&!(r&&mains.every(d=>r.c.includes(d.id))))return null;
 if(new Set(ids).size<ids.length&&mains.length>1)return null;
 let v=0,el='無',mix=false,hit=100,all=false,crave=0,dark=0,steal=0,carrot=false;
 for(const d of ds){v+=d.gold?Math.max(2,Math.floor(p.g/3)):d.v;if(d.hit)hit=Math.min(hit,d.hit);if(d.all)all=true;crave+=d.crave||0;dark+=d.dark||0;steal+=d.steal||0;if(d.carrot)carrot=true;
  const e=elOf(G,d);if(e!=='無'){if(el==='無'&&!mix)el=e;else if(el!==e){el='無';mix=true}}}
 if(r){v+=r.b;if(r.el&&!G.erased.includes(r.el))el=r.el;if(r.hit)hit=r.hit;if(r.all)all=true}
 if(el!=='無'&&el===bodyEl(G,p))v+=2;if(G.king===p.i)v+=3;v*=p.buff;
 return{from:p.i,cards:ds.map(d=>d.id),v,el,hit,all,crave,dark,steal,carrot,r:r?r.id:null,n:r?r.n:ds.filter(d=>d.k==='P'&&(mains[0]||d!==ds[0])).slice(0,3).map(d=>d.adj).join('')+(mains[0]||ds[0]).n}}
// この選び方で何ができるか
function plan(G,p,cs){if(!cs.length)return null;const a=build(G,p,cs);if(a)return{type:'atk',a,to:a.all?'all':'foe'};
 const d=CARD[cs[0].id];if(cs.length===1){if(as(d)==='S'){if((d.mp||0)>p.mp)return null;return{type:'use',to:d.t?'foe':['hp','cure'].includes(d.fx)?'any':['tax','erase','glaaki'].includes(d.fx)?'all':'self'}}if(d.k==='H')return{type:'use',to:'self'};if(d.id==='contract')return{type:'use',to:'foe'}}
 if(cs.length===2&&cs.some(c=>c.id==='hardsell')&&(cs[0].id!=='hardsell'||cs[1].id!=='hardsell'))return{type:'sell',to:'foe'};return null}
const canBlock=(G,at,d,p)=>{if(as(d)!=='A'||(d.mp||0)>p.mp)return false;if(at.sure)return false;if(d.sp)return true;const e=elOf(G,d);
 if(at.el==='無')return true;if(at.el==='光')return e==='闇';if(at.el==='闇')return e==='光';return e==='光'||e===WEAK[at.el]};
// 体と同じ属性は半分、苦手な属性は1.5倍
const dmgTo=(G,at,q)=>{let v=at.v;if(at.carrot&&q.crave)v*=2;const b=bodyEl(G,q);if(b!=='無'&&at.el!=='無'){if(b===at.el)v=Math.ceil(v/2);else if(WEAK[b]===at.el||b==='闇'&&at.el==='光')v=Math.ceil(v*1.5)}return v};
// 金で解決：ダメージの2倍（闇は40G）を攻撃した人に払う
const payCost=(G,at,q)=>at.el==='闇'?40:dmgTo(G,at,q)*2;
function useUp(G,p,cs){for(const c of cs){const d=CARD[c.id];if(d.k==='M')p.mp-=d.mp;else p.hand=p.hand.filter(x=>x.u!==c.u)}}

function Game(G,io){
 const ev=(t,o={})=>io.show({t,...o}),name=p=>p.n;
 const log=s=>{G.log.push(s);if(G.log.length>80)G.log.shift()};
 const heal=async(p,n)=>{const b=p.hp;p.hp=Math.min(HPMAX,p.hp+n);await ev('heal',{p,n:p.hp-b})};
 const crave=async(q,n)=>{if(!n||q.dead)return;q.crave=Math.min(4,q.crave+n);log(`${name(q)}は「${CRAVE[q.crave]}」になった`);await ev('status',{p:q,s:CRAVE[q.crave]})};
 const dark=async(q,n)=>{if(!n||q.dead)return;q.dark=Math.max(q.dark,2);log(`${name(q)}は停電した`);await ev('status',{p:q,s:'停電'})};
 async function die(q,by){if(q.dead)return;q.dead=true;q.by=by&&by!==q?by.i:-1;q.hp=0;log(`${name(q)}は食卓を去った`);await ev('die',{p:q});
  const wasKing=G.king===q.i;if(wasKing)G.king=-1;
  if(by&&by!==q&&!by.dead){if(by.i===G.you)G.stats.kills++;if(alive(G).length>1){G.king=by.i;log(`${name(by)}が魔王の呪いを受けついだ`);await ev('king',{p:by});await heal(by,wasKing?12:5)}}}
 async function hurt(q,n,by,o={}){if(q.dead)return 0;if(o.dark&&!darkOk(G,q)){log(`${name(q)}は深淵にのまれた`);await ev('abyss',{p:q});await die(q,by);return 99}
  if(o.dark)n=12;if(q.help==='knight'&&n>0&&!o.raw)n=Math.max(0,n-2);n=Math.max(0,Math.round(n));q.hp-=n;if(by&&by.i===G.you&&q!==by)G.stats.dealt+=n;await ev('dmg',{p:q,n});if(q.hp<=0)await die(q,by);return n}
 // おかしなルールが効いたときの、わずかな手がかり
 const tw=k=>G.twist&&G.twist.k===k,weird=p=>ev('weird',{p});
 async function odd(at,q,eat){let n=dmgTo(G,at,q),m=n;if(at.el==='闇')return n;const f=G.p[at.from];
  if(tw('odd')&&at.v%2)n+=4;if(tw('plain')&&at.el==='無')n=Math.ceil(n/2);if(tw('hungry')&&f.crave)n+=5;if(tw('long')&&[...q.n].length>=7)n+=3;if(tw('first')&&at.first)n+=5;if(tw('eat')&&eat)n=Math.ceil(n/2);
  if(n!==m)await weird(q);return n}
 async function feed(q,ids){for(const id of ids){q.belly.push(id);if(q.belly.length>FULL)q.belly.shift()}log(`${name(q)}は「${CARD[ids[ids.length-1]].b}」体になった`);await ev('fed',{p:q,ids});
  for(const m of MIX)if(!q.dead&&m.c.every(x=>q.belly.includes(x))&&m.c.some(x=>ids.includes(x))){log(`食べ合わせ「${m.n}」 ${m.x}`);await ev('mix',{p:q,m:m.id});
   if(m.cure)q.crave=0;if(m.mp)q.mp=Math.min(MPMAX,q.mp+m.mp);if(m.buff)q.buff=2;if(m.g)q.g+=m.g;if(m.hp>0)await heal(q,m.hp);if(m.all)for(const o of foes(G,q)){if(alive(G).length>1)await hurt(o,m.all,q,{raw:1})}if(m.hp<0&&alive(G).length>1)await hurt(q,-m.hp,null,{raw:1})}}
 async function resolve(at,q,depth=0){const from=G.p[at.from];if(q.dead)return;
  if(at.hit<100&&Math.random()*100>=at.hit){log(`${name(q)}には当たらなかった`);await ev('miss',{p:q});return}
  await ev('serve',{at,q});
  const d=await io.defend(G,q,at),fee=payCost(G,at,q);if(d.pay&&q.g>=fee&&from!==q){q.g-=fee;from.g+=fee;log(`${name(q)}は${fee}Gで解決した`);await ev('pay',{p:q,to:from,n:fee});await quest(q,'pay');return}let mp=q.mp;const cs=[...new Set(d.cards||[])].map(u=>q.hand.find(c=>c.u===u)).filter(c=>c&&canBlock(G,at,CARD[c.id],q)&&(mp-=CARD[c.id].mp||0)>=0);
  if(d.eat||!cs.length){let n=await odd(at,q,true);log(`${name(q)}「いただきます」`);if(at.el!=='闇'||darkOk(G,q))await ev('eat',{p:q});
   n=await hurt(q,n,from,{dark:at.el==='闇'});if(q.dead)return;let got=[];for(const id of at.cards)if(CARD[id].k!=='M'&&!at.eaten.includes(id)&&give(G,q,id)){got.push(id);at.eaten.push(id)}
   if(q.i===G.you)G.stats.eats++;await ev('got',{p:q,ids:got});if(tw('thanks')){q.g+=5;await weird(q);await ev('gold',{p:q,n:5})}
   await feed(q,at.r?RECIPE.find(r=>r.id===at.r).c.slice(0,2):[at.cards.find(i=>as(CARD[i])==='W')||at.cards[0]]);if(q.dead||alive(G).length<2)return;await quest(q,'eat');await after(at,q,n);return}
  useUp(G,q,cs);const ds=cs.map(c=>CARD[c.id]),sp=ds.find(x=>x.sp);await ev('block',{p:q,ids:ds.map(x=>x.id)});
  if(sp){refill(G,q);log(`${name(q)}の${kg(sp.n)}`);if(sp.sp==='void'){await ev('void',{p:q});return}
   const o=sp.sp==='reflect'?from:pick(foes(G,q));if(!o||o.dead||depth>4){await ev('void',{p:q});return}
   await ev('bounce',{p:q,to:o});await resolve({...at,from:q.i,hit:100},o,depth+1);return}
  const def=ds.reduce((a,x)=>a+x.v,0),n=Math.max(0,await odd(at,q)-def);const hb=ds.reduce((a,x)=>a+(x.heal||0),0);
  if(n>0){const k=await hurt(q,n,from,{dark:at.el==='闇'});if(!q.dead)await after(at,q,k)}else{log(`${name(q)}は防ぎきった`);await ev('guard',{p:q})}
  if(!q.dead){if(hb)await heal(q,hb);refill(G,q)}}
 async function after(at,q,n){if(n<=0||q.dead)return;const f=G.p[at.from];await crave(q,at.crave);await dark(q,at.dark);if(at.steal&&f!==q){const s=Math.min(q.g,at.steal);if(s){q.g-=s;f.g+=s;await ev('gold',{p:f,n:s})}}}
 async function doAtk(p,cs,t){const at=build(G,p,cs);if(!at)return;at.eaten=[];if(G.fr!==G.round){G.fr=G.round;at.first=1}if(!at.r&&at.el!=='闇'&&Math.random()<1/14){at.crit=true;at.v=Math.round(at.v*1.5)}
  useUp(G,p,cs);p.buff=1;const ts=at.all?foes(G,p):[t];
  log(`${name(p)}の${at.crit?'神焼き！ ':''}${kg(at.n)} ${at.el}${at.v}`);await ev('atk',{p,at,ts});
  await quest(p,at.r&&'combo',at.v>=16&&'big',at.el);
  if(at.r){if(p.i===G.you&&!G.stats.recipes.includes(at.r))G.stats.recipes.push(at.r);await ev('recipe',{p,at});if(RECIPE.find(r=>r.id===at.r).cure){p.crave=0;p.dark=0}}
  for(const q of ts){if(p.dead&&at.all)break;await resolve({...at,eaten:at.eaten},q)}}
 // わがまま美食家：2巡目から3巡ごとに来る
 async function quest(p,...ks){const Q=G.quest;if(!Q||p.dead||!ks.includes(Q.k))return;G.quest=null;p.g+=10;log(`${name(p)}が美食家を満足させた`);await ev('questok',{p});await heal(p,6);await feed(p,[drawId(c=>as(c)==='W'&&c.k==='W'&&c.el!=='闇')])}
 async function newRound(){if(G.quest&&G.round>=G.quest.end){G.quest=null;alive(G).forEach(q=>q.g=Math.max(0,q.g-5));log('美食家は怒って、全員から5Gずつ取って帰った');await ev('questng')}
  if(!G.quest&&G.round%3===2&&G.round<=NIGHT){G.quest={k:pick(Object.keys(QUEST).filter(k=>!G.erased.includes(k))),end:G.round+2};log(`美食家の注文「${QUEST[G.quest.k]}」`);await ev('quest',{k:G.quest.k})}
  for(const p of G.p)if(p.dead&&alive(G).length>1)await ghost(p)}
 // やられた人は、番が来るたびに化けて出る
 async function ghost(p){const a=await io.ghost(G,p),t=a&&G.p[a.t];if(!t||t.dead)return;const good=a.k==='good';if(good)p.fan=t.i;log(`${name(p)}の霊が${name(t)}に${good?'差し入れ':'いやがらせ'}`);await ev('ghost',{p,q:t,good});if(good)await heal(t,3);else await hurt(t,3,null,{raw:1})}
 async function doUlt(p,t){const u=ultOf(G,p);p.belly=[];log(`${name(p)}「ごちそうさま！」 ${u.n}`);await ev('ult',{p,n:u.n,pure:u.pure});
  for(const q of u.all?foes(G,p):[t]){if(q.dead||p.dead)continue;await hurt(q,u.v,p,{raw:1});if(!q.dead&&alive(G).length>1){if(u.crave)await crave(q,1);if(u.dark)await dark(q,1)}}}
 async function doUse(p,c,t){const d=CARD[c.id];useUp(G,p,[c]);log(`${name(p)}は${kg(d.n)}を使った${t&&t!==p?`（${name(t)}へ）`:''}`);await ev('use',{p,id:d.id,q:t});
  if(d.k==='H'){p.help=d.id;return}
  if(d.id==='contract'){if(!t.hand.length)return;const x=pick(t.hand),cd=CARD[x.id],ok=p.g>=cd.p&&await io.buy(G,p,t,cd);if(ok){p.g-=cd.p;t.g+=cd.p;t.hand=t.hand.filter(y=>y!==x);give(G,p,x.id);refill(G,t);log(`${name(p)}は${kg(cd.n)}を${cd.p}Gで買った`);await ev('bought',{p,id:x.id})}else await ev('nobuy',{p,q:t,id:x.id});return}
  switch(d.fx){case'hp':if(tw('heal')){await weird(t);await hurt(t,Math.ceil(d.v/2),t===p?null:p,{raw:1});if(t.dead)return}else await heal(t,d.v);if(d.cure)t.crave=0;break;case'mp':p.mp=Math.min(MPMAX,p.mp+d.v);break;case'buff':p.buff=2;break;case'cure':t.crave=0;t.dark=0;await heal(t,4);break;
   case'draw':{const n=Math.min(HANDMAX,size(p)+3);while(p.hand.length<n)give(G,p,drawId());break}case'gold':p.g+=d.v;break;case'spice':for(let i=0;i<3;i++)give(G,p,drawId(x=>x.k==='P'));break;
   case'crave':await crave(t,2);break;case'dark':await dark(t,1);break;case'discard':for(let i=0;i<4&&t.hand.length;i++)t.hand.splice(rnd(t.hand.length),1);await ev('status',{p:t,s:'手札を4枚失った'});break;
   case'glaaki':for(const q of alive(G))await crave(q,1);give(G,p,drawId(x=>x.k==='M'));break;case'erase':{const l=ELS.filter(e=>!G.erased.includes(e));if(l.length){const e=pick(l);G.erased.push(e);log(`属性「${e}」が、この世から消えた`);await ev('erase',{e})}break}
   case'rewind':if(p.prev>p.hp)await heal(p,p.prev-p.hp);else await ev('status',{p,s:'何も起きなかった'});break;case'full':{const l=p.hand.filter(c=>['W','P'].includes(CARD[c.id].k));if(!l.length){await ev('status',{p,s:'食べるものがなかった'});break}const c=pick(l);p.hand=p.hand.filter(y=>y!==c);await feed(p,[c.id]);break}case'tax':for(const q of foes(G,p)){const s=Math.min(q.g,d.v);q.g-=s;p.g+=s}await ev('status',{p,s:'取り立て完了'});break}}
 async function doSell(p,cs,t){const x=cs.find(c=>c.id!=='hardsell')||cs[1],cd=CARD[x.id];p.hand=p.hand.filter(c=>!cs.includes(c));log(`${name(p)}は${name(t)}に${kg(cd.n)}を${cd.p}Gで売りつけた`);await ev('sell',{p,q:t,id:x.id});
  p.g+=cd.p;let r=cd.p;const a=Math.min(t.g,r);t.g-=a;r-=a;const b=Math.min(t.mp,r);t.mp-=b;r-=b;if(t.hand.length<HANDMAX+1)t.hand.push({u:G.uid++,id:x.id});if(r)await hurt(t,r,p,{raw:1})}
 async function start(p){const keep=p.hp;await ev('turn',{p});
  if(G.round>NIGHT){const n=2*(G.round-NIGHT);await ev('night',{p,n});log(`深夜の晩餐会：${name(p)}に${n}ダメージ`);await hurt(p,n,null,{raw:1});if(p.dead)return}
  if(G.king===p.i&&alive(G).length>1){log(`魔王の呪いが${name(p)}をむしばむ`);await ev('curse',{p});await hurt(p,2,null,{raw:1});if(p.dead)return}
  if(tw('rich')&&foes(G,p).every(q=>q.g<p.g)){await weird(p);await hurt(p,3,null,{raw:1});if(p.dead)return}
  // 手札は、自分の番が来るたびに育つか、腐る（氷の部屋のドアを持っていれば止まる）
  if(!p.hand.some(c=>c.id==='icehouse')){const ids=[];for(const c of p.hand){c.a=(c.a||0)+1;const g=CARD[c.id].age;if(g&&c.a>=g[0]){ids.push(c.id,g[1]);c.id=g[1];c.a=0}}if(ids.length)await ev('aged',{p,ids})}
  if(p.help==='saki'){p.crave=0;p.dark=0}
  if(p.crave){if(p.crave<4){await ev('status',{p,s:CRAVE[p.crave]});await hurt(p,[0,1,2,5][p.crave],null,{raw:1});if(p.dead)return;if(Math.random()<.16)await crave(p,1)}
   else{await heal(p,5);if(Math.random()<.14){log(`${name(p)}は満たされて、昇天した`);await ev('status',{p,s:'満たされすぎた'});await die(p,null);return}}}
  p.mp=Math.min(MPMAX,p.mp+1);
  if(p.help==='emi')await heal(p,3);if(p.help==='yagi')p.g+=5;if(p.help==='sarutaiko')p.mp=Math.min(MPMAX,p.mp+3);
  if(p.help==='hashiba'){const q=pick(foes(G,p));await ev('helper',{p,q});await hurt(q,4,p,{raw:1})}
  p.next=keep}
 // 「おかしい！」：当てればHP+10と、次に狂わせるルールを決める権利。外せば4ダメージ
 async function guess(p,k){p.gr=G.round;await ev('guess',{p,k});if(!tw(k)){log(`${name(p)}の推理は外れた「${TWIST[k]}」`);await ev('wrong',{p,k});await hurt(p,4,null,{raw:1});return}
  log(`${name(p)}が見破った「${TWIST[k]}」`);G.used.push(k);await ev('found',{p,k});await heal(p,10);const l=Object.keys(TWIST).filter(x=>!G.used.includes(x));if(!l.length){G.twist=null;G.odd=false;return}
  const c=await io.rule(G,p,l);G.twist={k:l.includes(c)?c:pick(l)};G.tb=p.i;await ev('newrule',{p})}
 async function turn(p){await start(p);if(p.dead||alive(G).length<2)return;
  let a;for(let i=0;i<4;i++){a=await io.act(G,p);if(a.type!=='guess')break;if(G.twist&&p.gr!==G.round&&G.tb!==p.i&&TWIST[a.k]){await guess(p,a.k);if(p.dead||alive(G).length<2)return}}
  const cs=[...new Set(a.cards||[])].map(u=>p.hand.find(c=>c.u===u)).filter(Boolean);const pl=plan(G,p,cs),any=pl&&pl.to==='any'&&a.type==='go';let t=a.t!=null?G.p[a.t]:null;if(!t||t.dead||t===p&&!any)t=any?p:pick(foes(G,p));
  if(a.type==='ult'&&p.belly.length>=FULL)await doUlt(p,t);else if(a.type==='swap'){const n=cs.slice(0,4);p.hand=p.hand.filter(c=>!n.includes(c));log(`${name(p)}は${n.length}枚を仕込み直した`);await ev('swap',{p,n:n.length})}
  else if(pl&&pl.type==='atk')await doAtk(p,cs,t);else if(pl&&pl.type==='sell')await doSell(p,cs,t);else if(pl)await doUse(p,cs[0],['foe','any'].includes(pl.to)?t:null);else await ev('swap',{p,n:0});
  p.prev=p.next??p.hp;if(p.dark)p.dark--;G.p.forEach(q=>{if(!q.dead)refill(G,q)})}
 async function run(){while(alive(G).length>1){if(io.stop&&io.stop())return null;const p=G.p[G.turn];if(!p.dead){await(io.save&&io.save(G));await turn(p)}
   if(alive(G).length<2)break;let n=G.turn;do{n=(n+1)%G.p.length;if(n===0){G.round++;if(G.round===NIGHT+1){log('0時。深夜の晩餐会が始まった');await ev('midnight')}await newRound()}}while(G.p[n].dead);G.turn=n}
  G.over=true;const w=alive(G)[0]||null;await ev('over',{p:w});return w}
 return{run}}

// ---- コンピューター ----
const AI={
 cands(G,p){const h=p.hand,out=[],add=cs=>{const a=build(G,p,cs);if(a)out.push({cs,a})};const P=h.filter(c=>CARD[c.id].k==='P');
  const W=h.filter(c=>as(CARD[c.id])==='W');
  for(const w of[null,...W]){for(const e of['無',...ELS]){const we=w?elOf(G,CARD[w.id]):'無';if(we!=='無'&&e!==we)continue;const ps=P.filter(c=>{const x=elOf(G,CARD[c.id]);return x==='無'||x===e});
    if(w)add([w]);for(let n=1;n<=Math.min(3,ps.length);n++)add((w?[w]:[]).concat(ps.slice(0,n)))}}
  for(const r of RECIPE){const cs=r.c.map(id=>h.find(c=>c.id===id));if(cs.every(Boolean)&&Math.random()<.7)add(cs)}return out},
 rule(G,p,l){return pick(l)},
 act(G,p){const f=foes(G,p);if(G.twist&&G.round>=3&&p.gr!==G.round&&G.tb!==p.i&&Math.random()<.09){const l=Object.keys(TWIST).filter(k=>!G.used.includes(k));return{type:'guess',k:Math.random()<.2?G.twist.k:pick(l)}}if(p.dark){const w=p.hand.filter(c=>as(CARD[c.id])==='W'&&(CARD[c.id].mp||0)<=p.mp);if(w.length&&Math.random()<.8)return{type:'go',cards:[pick(w).u],t:pick(f).i}}
  const score=q=>(q.hp<14?14-q.hp:0)+(G.king===q.i?7:0)+Math.random()*9+(q.belly.length>=2?3:0);const best=f.slice().sort((a,b)=>score(b)-score(a))[0];
  if(p.belly.length>=FULL)return{type:'ult',t:f.slice().sort((a,b)=>a.hp-b.hp)[0].i};
  const S=p.hand.filter(c=>as(CARD[c.id])==='S'&&(CARD[c.id].mp||0)<=p.mp),by=fx=>S.find(c=>CARD[c.id].fx===fx),go=(c,t)=>({type:'go',cards:[c.u],t:(t||(['hp','cure'].includes(CARD[c.id].fx)?p:best)).i});
  if(p.hp<17){const c=S.filter(c=>CARD[c.id].fx==='hp').sort((a,b)=>CARD[b.id].v-CARD[a.id].v)[0];if(c&&Math.random()<.8)return go(c);if(by('rewind')&&p.prev-p.hp>8)return go(by('rewind'))}
  if((p.crave===3||p.crave===2)&&by('cure'))return go(by('cure'));
  const cs=this.cands(G,p);let top=null,ts=-1;const Q=G.quest&&G.quest.k;for(const c of cs){const a=c.a,exp=(a.el==='闇'?16:a.v)*a.hit/100*(a.all?Math.min(2.2,1+.35*(f.length-1)):1)*(a.el==='無'?1:1.12);const s=exp-c.cs.length*1.3+Math.random()*3+(a.r?3:0)+(Q&&(a.el===Q||a.r&&Q==='combo'||a.v>=16&&Q==='big')?4:0);if(s>ts){ts=s;top=c}}
  const H=p.hand.find(c=>CARD[c.id].k==='H');if(H&&!p.help&&Math.random()<.55)return go(H);
  if(by('buff')&&top&&top.a.v>=8&&p.buff===1&&Math.random()<.6)return go(by('buff'));
  if(ts<6||Math.random()<.14){for(const fx of['crave','discard','dark','full','spice','draw','erase','glaaki','tax','gold','mp']){const c=by(fx);if(c&&Math.random()<.5&&!(fx==='mp'&&p.mp>14))return go(c)}
   const T=p.hand.find(c=>c.id==='hardsell'),x=p.hand.find(c=>c.id!=='hardsell'&&CARD[c.id].p>=8);if(T&&x)return{type:'go',cards:[T.u,x.u],t:f.slice().sort((a,b)=>a.g-b.g)[0].i};const B=p.hand.find(c=>c.id==='contract');if(B&&p.g>8)return go(B)}
  if(top)return{type:'go',cards:top.cs.map(c=>c.u),t:best.i};const any=S.find(c=>CARD[c.id].fx!=='hp');if(any)return go(any);
  return{type:'swap',cards:p.hand.slice().sort(()=>Math.random()-.5).slice(0,4).map(c=>c.u)}},
 ghost(G,p){if(Math.random()<.35)return null;const f=alive(G);if(Math.random()<.6)return{k:'bad',t:f.some(q=>q.i===p.by)?p.by:pick(f).i};return{k:'good',t:f.slice().sort((a,b)=>a.hp-b.hp)[0].i}},
 defend(G,p,at){const r=this.def0(G,p,at),n=dmgTo(G,at,p),fee=payCost(G,at,p);if(p.g<fee)return r;const dead=at.el==='闇'?!darkOk(G,p):n>=p.hp;if(r.eat&&(dead||n>=9&&Math.random()<(G.quest&&G.quest.k==='pay'?.8:.4)))return{pay:true};return r},
 def0(G,p,at){const us=p.hand.filter(c=>canBlock(G,at,CARD[c.id],p)),n=dmgTo(G,at,p);if(!us.length)return{eat:true};if(p.dark)return Math.random()<.6?{cards:[pick(us).u]}:{eat:true};
  const N=us.filter(c=>!CARD[c.id].sp).sort((a,b)=>CARD[a.id].v-CARD[b.id].v),X=us.filter(c=>CARD[c.id].sp);
  const lethal=n>=p.hp||at.el==='闇'&&!darkOk(G,p),small=n<=8&&p.hp>n+10;
  if(!lethal&&small&&Math.random()<(p.belly.length===2?.85:.55))return{eat:true};if(X.length&&(lethal||n>=13||Math.random()<.15))return{cards:[X[0].u]};
  let one=N.find(c=>CARD[c.id].v>=n);if(one)return{cards:[one.u]};let s=0,o=[],mp=p.mp;for(const c of N.reverse()){if(s>=n)break;const m=CARD[c.id].mp||0;if(m>mp)continue;mp-=m;o.push(c.u);s+=CARD[c.id].v}
  if(lethal&&s<n&&X.length)return{cards:[X[0].u]};if(!lethal&&s<n*.4&&p.hp>n+8)return{eat:true};return{cards:o}},
 buy(G,p,t,cd){return cd.p<=p.g*.7&&(cd.k==='W'||cd.k==='A'||cd.k==='M')}};
R.CORE={ultOf,bodyEl,darkOk,ultName,payCost,newGame,Game,AI,build,plan,canBlock,dmgTo,elOf,as,alive,foes,HP,HPMAX,NIGHT,FULL};
})(typeof window==='undefined'?globalThis:window);
