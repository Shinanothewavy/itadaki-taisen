// いただき大戦：画面と操作
{
const{CARD,RECIPE,WHO,ELS,CRAVE,QUEST,WEAK,MIX,TWIST}=DATA,K=CORE,$=i=>document.getElementById(i);
const safe=s=>String(s||'').replace(/[<>&"'`]/g,'').trim().slice(0,9),NAME=k=>safe(M.names[k])||WHO[k].n;
const WORLD={店:'異世界パンデモニウム',食:'深夜の晩餐会',菌:'喰電菌の世界',他:'別の世界線'};
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},store=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const M=Object.assign({plays:0,wins:0,streak:0,best:0,rec:[],seen:[],who:{},sound:1,fast:0,last:'aoi',n:4,names:{},odd:1,grow:[],mix:[]},load('itadaki.meta',{}));const saveM=()=>store('itadaki.meta',M);
let G=null,tok=0,mode='',sel=[],look=null,ultA=false,gk='',pv=false,done=null,at=null,skip=false,snap=null,net=null;
const PAGE_URL='https://claude.ai/artifact/W5nZmgVQXg9sWKNYgLPsxp';// アーティファクトのURL（招待リンク用）
const WEB_URL='https://shinanothewavy.github.io/itadaki-taisen/';// 誰でも入れる公開版（GitHub Pages）
// 音
let ac;const tone=(f,t,d,ty='square',v=.05,to)=>{if(!M.sound||skip)return;try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+t;o.type=ty;o.frequency.setValueAtTime(f,n);if(to)o.frequency.exponentialRampToValueAtTime(to,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+d)}catch(e){}};
const SE={tap:()=>tone(660,0,.05),atk:()=>tone(220,0,.18,'sawtooth',.05,520),hit:()=>{tone(170,0,.22,'sawtooth',.09,50)},block:()=>{tone(900,0,.07);tone(1250,.05,.1)},eat:()=>[0,.09,.18].forEach((t,i)=>tone(330+i*110,t,.09,'triangle',.1)),heal:()=>[523,659,784].forEach((f,i)=>tone(f,i*.07,.12,'triangle',.07)),recipe:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.08,.2,'square',.05)),ult:()=>{tone(90,0,.6,'sawtooth',.09,700);[784,988,1175].forEach(f=>tone(f,.5,.4,'square',.04))},die:()=>tone(400,0,.7,'triangle',.1,45),dark:()=>tone(130,0,.7,'sine',.14,60),win:()=>[523,523,523,659,784,1047].forEach((f,i)=>tone(f,i*.12,.22,'square',.05))};
const sleep=ms=>new Promise(r=>setTimeout(r,skip?0:ms*(M.fast?.45:1)));
// カード
const val=c=>c.sp?(c.sp==='reflect'?'返す':c.sp==='pass'?'なすり':'無効'):K.as(c)==='W'?'攻'+(c.gold?'?':c.v):c.k==='P'?'＋'+c.v:K.as(c)==='A'?'守'+c.v:c.k==='H'?'仲間':c.k==='T'?'取引':c.fx==='hp'?'HP'+c.v:c.fx==='mp'?'MP'+c.v:'道具';
const face=(id,left)=>{const c=CARD[id],e=G?K.elOf(G,c):c.el;return`<span class="a">${ART(id)}</span><span class="n">${c.n}</span><span class="v">${val(c)}</span>${left?`<span class="g">${left}</span>`:''}${e!=='無'?`<span class="e">${e}</span>`:''}`};
const card=(id,x='')=>`<div class="card el${G?K.elOf(G,CARD[id]):CARD[id].el} ${x}">${face(id)}</div>`;
// カードの効果を、ふつうの言葉で
const eff=c=>{const e=c.el==='無'?'':c.el+'の';let t=c.mp?`MP${c.mp}で、何度でも使える。`:'';
 if(c.x)t+=c.x;else if(c.sp)t+=c.sp==='reflect'?'攻撃を、まるごと打ち返す。':c.sp==='pass'?'攻撃を、別の誰かになすりつける。':'攻撃を、なかったことにする。';
 else if(K.as(c)==='W')t+=c.gold?'持っているGの3分の1が威力になる。':c.el==='闇'?'闇の攻撃。通れば即死。':`${e}攻撃 ${c.v}。`;else if(c.k==='P')t+=`武器に足すと${e}威力+${c.v}。`;else if(K.as(c)==='A')t+=`${c.v}ダメージ防ぐ。${c.el==='無'?'属性つきの攻撃は防げない。':c.el==='光'?'光のほか、全部に使える。':c.el==='闇'?'光と無の攻撃に使える。':WEAK[c.el]+'と無の攻撃に使える。'}`;
 return t+(c.all?'全員に当たる。':'')+(c.hit?`当たる確率${c.hit}％。`:'')+(c.steal?`通ると${c.steal}G盗む。`:'')+(c.crave?'通ると相手が腹ペコになる。':'')+(c.dark?'通ると相手が停電する。':'')+(c.heal?`守ったあとHPが${c.heal}もどる。`:'')};
const grow=(c,a=0)=>c.age?`あと${Math.max(1,c.age[0]-a)}番で、${M.grow.includes(c.id)?kg(CARD[c.age[1]].n)+'になる。':'何かに変わる。'}`:c.note||'';
const desc=(c,a)=>`<span><b>${c.n}</b>　${eff(c)}${grow(c,a)}<i>${c.d}</i></span>`;
// 同じ人物が重なったら、席の順に2P・3P…の色（絵は test/recolor.py で作る）
const col=(l,k)=>{const n=l.slice(0,k+1).filter(x=>x.who===l[k].who).length;return n>1?Math.min(n,6):''},face1=p=>`assets/f_${p.who}${col(G.p,p.i)}.webp`;
// 描画
const SH=['','空','飢','獄','悟'];
// 相手は1文字の印だけ。くわしくは、ねらうと下に出る
const marks=p=>[G.king===p.i&&'<span class="mk k">魔</span>',p.buff>1&&'<span class="mk k">倍</span>',p.crave&&`<span class="mk">${SH[p.crave]}</span>`,p.dark&&'<span class="mk">停</span>',p.help&&'<span class="mk">仲</span>'].filter(Boolean).slice(0,2).join('');
const chips=p=>(G.king===p.i?'<span class="mk k">魔王</span>':'')+(p.crave?`<span class="mk">${CRAVE[p.crave]}</span>`:'')+(p.dark?'<span class="mk">停電</span>':'')+(p.buff>1?'<span class="mk k">攻撃2倍</span>':'');
const dots=p=>[0,1,2].map(i=>`<i class="dt ${p.belly[i]?'on el'+K.elOf(G,CARD[p.belly[i]]):''}"></i>`).join('');
const about=p=>`<span><b>${adj(p)}${lab1(p)}</b>　MP${p.mp}　${p.g}G${G.king===p.i?'　魔王':''}${p.crave?'　'+CRAVE[p.crave]:''}${p.dark?'　停電':''}${p.help?`　仲間は${CARD[p.help].n}`:''}<br>${bodyTx(p).replace(/自分の.*$/,'')||'食べると、体が変わる。'}</span>`;
const detail=p=>{const u=p.belly.length>=K.FULL?K.ultOf(G,p):null;box(`<h2>${adj(p)}${lab1(p)}</h2><p>HP ${p.hp}　MP ${p.mp}　${p.g}G　${chips(p)}</p>${p.help?`<h3>仲間</h3><p>${CARD[p.help].n}。${CARD[p.help].x}</p>`:''}<h3>腹の中</h3><p>${p.belly.map(i=>CARD[i].n).join('、')||'まだ何も食べていない。食べると、体が変わる。'}</p><p>${bodyTx(p)}</p><p>${u?`いつでも必殺技「${u.n}」を使える。`:`あと${K.FULL-p.belly.length}つ食べると、必殺技を使える。`}</p><div class="row"><button class="y" id="cl">とじる</button></div>`);$('cl').onclick=closeOv};
const cardBox=c=>{const d=CARD[c.id];box(`<div class="res cb"><div>${card(c.id)}</div><div><h2>${d.n}</h2><p>${eff(d)}${grow(d,c.a)}</p><p>${d.d}</p></div></div><div class="row"><button class="y" id="cl">とじる</button></div>`);$('cl').onclick=closeOv};
const pips=p=>[0,1,2].map(i=>p.belly[i]?`<i class="bl el${K.elOf(G,CARD[p.belly[i]])}">${ART(p.belly[i])}</i>`:'<i class="bl no"></i>').join('');
const adj=p=>p.belly.length?CARD[p.belly[p.belly.length-1]].b||'':'';
const bodyTx=(p,e=K.bodyEl(G,p))=>e==='無'?'':e==='光'?'光の体：光は半分、闇でも即死しない。':e==='闇'?'闇の体：闇でも即死しない。光は1.5倍。':`${e}の体：${e}は半分、${WEAK[e]}は1.5倍。自分の${e}の攻撃は+2。`;
const hpb=p=>`<div class="hp"><b>${Math.max(0,p.hp)}</b></div>`,ring=(b,p)=>{const e=K.bodyEl(G,p),f=b.querySelector('.f');f.className='f el'+e;f.dataset.e=e==='無'?'':e;f.style.setProperty('--h',Math.max(0,Math.min(100,p.hp/K.HP*100))+'%')},cls=(p,now)=>(now?' now':'')+(p.dead?' dead':'')+(p.hp<=10?' low':'');
function draw(){if(!G)return;const am=aims(),Q=G.quest;preview();$('app').classList.toggle('aiming',am.length>0);$('app').classList.toggle('kind',am.length>0&&(gk==='good'||mode==='def'||mode==='act'&&!G.p[G.you].dark&&!ultA&&plan1()?.type==='use'&&plan1().to!=='foe'));
 $('round').textContent=G.round+'巡目';$('night').textContent=(G.round>K.NIGHT?`深夜 毎番−${2*(G.round-K.NIGHT)}`:G.round>K.NIGHT-3?`深夜まで、あと${K.NIGHT-G.round+1}巡`:'')+(G.erased.length?`　消えた属性 ${G.erased.join('')}`:'');
 $('quest').innerHTML=Q?`美食家の注文「<b>${QUEST[Q.k]}</b>」`:'';

 G.p.forEach(p=>{const now=G.turn===p.i&&!G.over,b=$('p'+p.i);ring(b,p);
  const hit=am.includes(p.i),fc=hit?fore(p):'';if(p.i===G.you){b.className='bar'+cls(p,now)+(hit?' aim':'');b.querySelector('.d').innerHTML=hpb(p);b.querySelector('.nm').textContent=adj(p)+lab1(p);b.querySelector('.st').innerHTML=`${hit?`<span class="fc">${fc||'ここをタップ'}</span>`:chips(p)}<span>MP<b>${p.mp}</b></span><span>G<b>${p.g}</b></span><span class="by">${pips(p)}</span>`;return}
  b.className='pl'+cls(p,now)+(hit?' aim':'');b.disabled=p.dead;b.querySelector('.in').innerHTML=`${hpb(p)}<div class="st">${fc?`<span class="fc">${fc}</span>`:dots(p)+marks(p)}</div><div class="nm">${lab1(p)}</div>`});
 drawHand();drawAct()}
const cs=()=>sel.map(u=>G.p[G.you].hand.find(c=>c.u===u)).filter(Boolean);
// カードを選ぶと、使える人だけが光る。顔をタップすると、その人に使う
const plan1=()=>K.plan(G,G.p[G.you],cs());
const aims=()=>{const y=G.p[G.you],fs=K.foes(G,y).map(p=>p.i);if(mode==='ghost')return gk?fs:[];if(mode==='def')return sel.length?[G.you]:[];if(mode!=='act')return[];if(ultA)return fs;if(!sel.length)return[];if(y.dark)return[...fs,G.you];
 const pl=plan1();return!pl?[]:pl.to==='any'?[...fs,G.you]:pl.to==='self'?[G.you]:fs};
// 顔の下に出す、結果の見込み
const fore=p=>{if(mode==='ghost')return gk==='good'?'＋3':'−3';if(mode==='def')return'';if(ultA)return'−'+K.ultOf(G,G.p[G.you]).v;if(G.p[G.you].dark)return'？';const pl=plan1();if(!pl)return'';
 if(pl.type==='atk'){const n=K.dmgTo(G,pl.a,p);return pl.a.el==='闇'?K.darkOk(G,p)?'−12':'即死':`−${n}${n>pl.a.v?'↑':n<pl.a.v?'↓':''}`}
 const d=CARD[cs()[0].id];return d.fx==='hp'?'＋'+Math.max(0,Math.min(d.v,K.HPMAX-p.hp)):d.fx==='cure'?'＋4':''};
// 選んでいるカードを、まん中に並べて見せる
const preview=()=>{const y=G.p[G.you],ids=cs().map(c=>c.id),say=t=>$('msg').textContent=t;
 if(mode==='def'){if(y.dark)return;dish(at,[y],ids.length?ids:undefined);return}
 if(mode!=='act')return;if(ultA){pv=true;table(few(y.belly)+`<div class="pw"><small>必殺</small>${K.ultOf(G,y).v}</div>`);return say('だれに、ごちそうさま？')}
 if(!ids.length){if(pv){pv=false;table('');say('何を出す？')}return}pv=true;if(y.dark){table('');return say('だれに出してみる？')}
 const pl=plan1(),d=CARD[ids[0]];table(few(ids)+(pl&&pl.type==='atk'?`<div class="pw el${pl.a.el}"><small>${pl.a.el==='無'?'':pl.a.el}</small>${pl.a.v}</div>`:''));
 say(!pl?ids.length===1&&K.as(d)==='A'?'守るときに使うカード':d.id==='hardsell'&&ids.length===1?'売るカードも選ぶ':(d.mp||0)>y.mp?'MPが足りない':'一緒には出せない':pl.to==='all'?'全員に！':pl.type==='sell'?'だれに売りつける？':pl.to==='self'?'自分の顔をタップ':d.fx==='hp'||d.fx==='cure'?'だれを回復する？':pl.type==='atk'?'だれを攻撃する？':'だれに使う？')};
const fire=i=>{if(!done||!aims().includes(i))return false;SE.tap();const c=sel.slice();if(mode==='ghost')done({k:gk,t:i});else if(mode==='def')done({cards:c});else done(ultA?{type:'ult',cards:[],t:i}:{type:'go',cards:c,t:i});return true};
function drawHand(){const p=G.p[G.you],h=$('hand');if(p.dead){h.innerHTML='';return}
 const ids=p.hand.map(c=>c.id),ice=ids.includes('icehouse'),comb=mode==='act'&&!p.dark?RECIPE.filter(r=>M.rec.includes(r.id)&&r.c.every(x=>ids.includes(x))).flatMap(r=>r.c):[];
 h.innerHTML=p.hand.map(c=>{const d=CARD[c.id],off=mode==='def'?!p.dark&&!K.canBlock(G,at,d,p):mode==='act'?!p.dark&&((K.as(d)==='A')||(d.mp||0)>p.mp):false;
  if(!p.dark&&!M.seen.includes(c.id))M.seen.push(c.id);
  return p.dark&&mode?`<button class="card back ${sel.includes(c.u)?'sel':''}" data-u="${c.u}" aria-label="見えないカード"><span class="a">${ART('pan')}</span><span class="n">停電中</span></button>`:`<button class="card el${K.elOf(G,d)} ${sel.includes(c.u)?'sel':''} ${off?'off':''} ${comb.includes(c.id)?'combo':''}" data-u="${c.u}" aria-pressed="${sel.includes(c.u)}">${face(c.id,d.age?ice?'停止':'あと'+Math.max(1,d.age[0]-(c.a||0)):'')}</button>`}).join('')}
const btn=(t,k,c='')=>`<button data-k="${k}" class="${c}">${t}</button>`;
function drawAct(){const p=G.p[G.you],a=$('act');let h='',inf='';const s=cs();
 if(mode==='ghost'){h=btn('差し入れ','good',gk==='good'?'y':'')+btn('いやがらせ','bad',gk==='bad'?'r':'')+btn('成仏する','pass')+(net?'':btn('早送り','skip'));inf=`<span><b>化けて出る番。</b>　${gk?'だれに？ 顔をタップ。':'差し入れはHP+3、いやがらせは3ダメージ。'}</span>`}
 else if(p.dead){h=G.over||net&&(!net.host||humans().length)?'<span>観戦中</span>':btn(skip?'早送り中':'結果まで早送り','skip','y')}
 else if(mode==='act'){const pl=plan1(),x=pl&&pl.a;
  if(ultA){inf=`<span><b>${K.ultName(p)}</b>　防御できない。</span>`;h=btn('やめる','clr')}
  else if(!s.length){const u=p.belly.length>=K.FULL?K.ultOf(G,p):null;if(u)h=btn(u.all?`ごちそうさま！（全員に ${u.v}）`:'ごちそうさま！','ult','r');if(G.odd&&p.gr!==G.round&&G.tb!==p.i&&!p.dark)h+=btn('おかしい！','odd');h=h||'<span>カードを選ぶ</span>';
   inf=p.dark?'停電中。カードが見えない。勘で選ぶ。':look!=null&&!G.p[look].dead?about(G.p[look]):u?`<span><b>${u.n}</b>　防御できない${u.v}ダメージを、${u.all?'全員':'一人'}に。</span>`:M.plays<3?'<span>カードを選ぶと、使える人が光る。その顔をタップ。長押しで、くわしく見られる。</span>':`<span>${bodyTx(p)||'カードを選んで、使う人の顔をタップ。'}</span>`}
  else{if(!p.dark&&pl&&pl.to==='all')h=btn(x?`全員に ${x.el==='無'?'':x.el}${x.v} で攻撃`:'使う','go','r');
   inf=p.dark?'停電中。何を出すかは、出してからのお楽しみ。':s.length===1?desc(CARD[s[0].id],s[0].a):!x?pl?'<span>金が足りなければ、MP、次にHPで払わせる。</span>':'<span>「攻」は1枚だけ。「＋」は何枚でも足せる。</span>':x.r?M.rec.includes(x.r)?`<span><b>合体料理「${x.n}」</b>${x.hit<100?`　命中${x.hit}％`:''}</span>`:'<span><b>……何かが、できあがりそうだ。</b></span>':`<span><b>${x.n}</b>${x.hit<100?`　命中${x.hit}％`:''}${x.el==='無'&&new Set(s.map(c=>K.elOf(G,CARD[c.id])).filter(e=>e!=='無')).size>1?'　属性が混ざって、無属性になった':''}</span>`;
   h+=s.length<=4?btn(`${s.length}枚交換`,'swap'):'';h+=btn('選び直す','clr')}}
 else if(mode==='def'){const n=K.dmgTo(G,at,p),df=s.reduce((q,c)=>q+CARD[c.id].v,0),sp=s.some(c=>CARD[c.id].sp),dead=at.el==='闇'&&!K.darkOk(G,p);
  if(s.length)h+=btn(p.dark?'これで守る':sp?`${kg(CARD[s.find(c=>CARD[c.id].sp).id].n)}`:df>=n?'防ぎきる':dead?'守る（1でも通れば即死）':`守る（−${n-df}）`,'go','y');
  h+=btn(dead?'いただきます（即死）':`いただきます（−${n}）`,'eat','r');const fee=K.payCost(G,at,p);if(p.g>=fee)h+=btn(`${fee}Gで解決`,'pay','g');
  inf=s.length===1&&!p.dark?desc(CARD[s[0].id],s[0].a):`<span><b>${lab1(G.p[at.from])}</b>の攻撃。${at.el==='無'?'どの守りでも防げる。':at.el==='闇'?'深淵。光の守りだけが防ぐ。1でも通れば即死。':at.el==='光'?'光。闇の守りだけが防ぐ。':`${at.el}。${DATA.WEAK[at.el]}か光の守りで防げる。`}</span>`}
 else inf=`<span><b>${lab1(p)}</b>　${bodyTx(p)||'長押しで、くわしく見られる。'}</span>`;
 a.innerHTML=h;$('info').innerHTML=inf}
const msg=t=>{$('msg').textContent=t;if(net&&!net.host&&G&&t){G.log.push(t);if(G.log.length>80)G.log.shift()}};
// 食卓：左に攻める人と札、右に受ける人と守り
const pic=p=>`<img class="who" src="${face1(p)}" alt="${lab1(p)}">`,few=ids=>`<div class="cs">${ids.slice(0,4).map(i=>card(i)).join('')}</div>`;
const table=(l,r='')=>{$('dish').innerHTML=l?`<div class="side">${l}</div>${r?`<svg class="ar" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h10V3l9 9-9 9v-6H3z"/></svg><div class="side">${r}</div>`:''}`:''};
const L=a=>pic(G.p[a.from])+few(a.cards)+`<div class="pw el${a.el}"><small>${a.el==='無'?'':a.el}</small>${a.v}</div>`;let cur=null;
const kg=n=>/^[「]/.test(n)?n:`「${n}」`;
const dish=(a,ts=[],b)=>{cur=a;if(!a)return table('');table(L(a),ts.map(pic).join('')+(b?few(b)+(b.some(i=>CARD[i].sp)?'':`<div class="pw gd">${b.reduce((n,i)=>n+CARD[i].v,0)}</div>`):''))};
const say=(p,k)=>{if(skip||p.dead&&k!=='die')return;const b=$('p'+p.i);b.querySelector('.say')?.remove();const s=document.createElement('div');s.className='say';s.textContent=WHO[p.who].say[k];b.append(s);setTimeout(()=>s.remove(),M.fast?900:1900)};
const num=(p,t,g)=>{if(skip)return;const s=document.createElement('div');s.className='num'+(g?' g':'');s.textContent=t;$('p'+p.i).append(s);setTimeout(()=>s.remove(),900)};
const shake=p=>{const b=$('p'+p.i);b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')};
async function cut(img,s,b,c,ms){if(skip)return;$('cut').className='on '+c;$('cut').innerHTML=`<div class="b">${img?`<img src="assets/c_${img.who}${col(G.p,img.i)}.webp" alt="">`:''}<div><small>${s}</small><b>${b}</b></div></div>`;await sleep(ms);$('cut').className=''}
const lab1=p=>p.nick||NAME(p.who),nm=p=>p.i===G.you?'あなた':lab1(p);
async function show(e){const p=e.p;switch(e.t){
 case'turn':at=null;dish(null);msg(`${adj(p)}${nm(p)}の番`);draw();await sleep(p.i===G.you?250:380);break;
 case'serve':dish(e.at,[e.q]);break;
 case'atk':dish(e.at,e.ts);msg(`${e.at.crit?'神焼き！ ':''}${e.at.n}`);if(Math.random()<.4||e.at.el==='闇')say(p,'atk');SE.atk();draw();await sleep(1150);break;
 case'recipe':{const r=RECIPE.find(x=>x.id===e.at.r),nw=p.i===G.you&&!M.rec.includes(r.id);if(nw){M.rec.push(r.id);G.fresh=(G.fresh||[]).concat(r.id);saveM()}SE.recipe();await cut(p,nw?`新発見！ 合体料理 ${M.rec.length}／${RECIPE.length}`:'合体料理',r.n,'',nw?1900:1250);break}
 case'miss':msg(`${nm(e.p)}には当たらなかった`);num(p,'ミス');await sleep(650);break;
 case'eat':SE.eat();msg(`${nm(p)}「いただきます」`);say(p,'eat');await sleep(480);break;
 case'got':draw();if(e.ids.length){msg(`${nm(p)}は${e.ids.map(i=>`${kg(CARD[i].n)}`).join('')}を奪った`);await sleep(750)}break;
 case'fed':SE.eat();draw();msg(`${adj(p)}${nm(p)}になった`);await sleep(1000);break;
 case'mix':{const m=MIX.find(x=>x.id===e.m),nw=!M.mix.includes(m.id);if(nw){M.mix.push(m.id);saveM()}SE.recipe();await cut(p,nw?`新発見！ 食べ合わせ　${m.x}`:`食べ合わせ　${m.x}`,m.n,'',nw?2300:1600);break}
 case'aged':if(p.i===G.you){for(let i=0;i<e.ids.length;i+=2){const a=e.ids[i],b=e.ids[i+1],nw=!M.grow.includes(a);if(nw)M.grow.push(a);draw();table(few([a]),few([b]));SE.recipe();msg(`${CARD[a].n}が、${CARD[b].n}になった`);await sleep(nw?1700:1000)}saveM()}break;
 case'weird':SE.dark();msg('……何かが、おかしい');num(p,'？');await sleep(750);break;
 case'guess':msg(`${nm(p)}「おかしい！」`);SE.atk();await sleep(700);break;
 case'wrong':G.no=(G.no||[]).concat(e.k);await cut(p,'推理は、外れた',TWIST[e.k],'d',1700);break;
 case'found':G.no=(G.no||[]).concat(e.k);SE.win();await cut(p,`${lab1(p)}が見破った！`,TWIST[e.k],'',2300);break;
 case'newrule':G.no=G.done=[...(G.done||[]),...(G.no||[]).slice(-1)];await cut(null,`${lab1(p)}が、次のルールを決めた`,'また、何かがおかしくなった','d',1700);draw();break;
 case'block':SE.block();if(cur)dish(cur,[p],e.ids);msg(`${nm(p)}は${e.ids.map(i=>`${kg(CARD[i].n)}`).join('')}で受けた`);draw();await sleep(900);break;
 case'pay':SE.heal();msg(`${nm(p)}は、${e.n}Gで解決した`);num(p,`−${e.n}G`);num(e.to,`+${e.n}G`,1);draw();await sleep(1100);break;
 case'quest':SE.recipe();await cut(null,'わがまま美食家があらわれた',`「${QUEST[e.k]}」`,'',1500);draw();break;
 case'questok':SE.heal();msg(`美食家「すばらしい！」　${nm(p)}に、10GとHP6とおみやげ`);draw();await sleep(1200);break;
 case'questng':SE.dark();msg('美食家「もういい！」　全員から5Gずつ取って帰った');draw();await sleep(1200);break;
 case'ghost':SE.dark();table(pic(p),pic(e.q));msg(`${nm(p)}が化けて出た　${nm(e.q)}に${e.good?'差し入れ':'いやがらせ'}`);await sleep(850);break;
 case'guard':num(p,'0');msg(`${nm(p)}は防ぎきった`);await sleep(450);break;
 case'void':msg('攻撃は消えた');await sleep(600);break;
 case'bounce':SE.atk();msg(`攻撃は ${nm(e.to)} へ！`);await sleep(850);break;
 case'dmg':if(e.n>0){SE.hit();num(p,e.n);shake(p);if(e.n>=9)say(p,'hurt')}else num(p,'0');draw();await sleep(620);break;
 case'heal':if(e.n>0){SE.heal();num(p,'+'+e.n,1);draw();await sleep(420)}break;
 case'gold':msg(`${nm(p)}は${e.n}Gを手に入れた`);draw();await sleep(350);break;
 case'status':SE.dark();msg(`${nm(p)}：${e.s}`);draw();await sleep(620);break;
 case'abyss':SE.dark();await cut(null,`${nm(p)}は`,'闇に食べられた','d',1100);break;
 case'die':SE.die();say(p,'die');draw();msg(`${nm(p)}は、食べられてしまった`);await sleep(1200);if(p.i===G.you)draw();break;
 case'king':SE.dark();await cut(p,'倒した者が、次の魔王になる',`${lab1(p)}が呪いを受けついだ`,'d',1500);draw();break;
 case'curse':msg('魔王の呪いがうずく（攻撃+3、毎番2ダメージ）');await sleep(350);break;
 case'midnight':SE.dark();await cut(null,'午前0時','深夜の晩餐会が、始まった','d',1900);break;
 case'night':msg('上座の何かが、こちらを見ている');await sleep(400);break;
 case'ult':SE.ult();msg('ごちそうさま！');await cut(p,e.pure?`${e.pure}だけで満たされた腹！ 威力1.5倍`:`「${WHO[p.who].say.ult}」`,String(e.n||WHO[p.who].un),'u',2000);draw();break;
 case'use':table(pic(p)+few([e.id]),e.q&&e.q!==p?pic(e.q):'');SE.tap();msg(`${nm(p)}は${kg(CARD[e.id].n)}を使った`);await sleep(1050);break;
 case'erase':SE.dark();await cut(null,'最初から、なかったことになった',`属性「${e.e}」が消えた`,'d',1500);draw();break;
 case'bought':msg(`${kg(CARD[e.id].n)}を買い取った`);draw();await sleep(650);break;case'nobuy':msg('商談は決裂した');await sleep(500);break;
 case'sell':table(pic(p)+few([e.id]),pic(e.q));msg(`${nm(p)}が${nm(e.q)}に${kg(CARD[e.id].n)}を${CARD[e.id].p}Gで売りつけた`);await sleep(1200);break;
 case'swap':msg(e.n?`${nm(p)}は${e.n}枚を交換した`:'……何も起きなかった');draw();await sleep(600);break;
 case'helper':msg('橋場「完全に理解した！」');await sleep(400);break}}
const ask=m=>new Promise(r=>{mode=m;sel=[];look=null;ultA=false;gk='';pv=false;done=v=>{done=null;mode='';sel=[];ultA=false;gk='';draw();r(v)};draw()});
const cancel=()=>{if(mode==='buy'||mode==='rule'||$('gs'))closeOv();if(mode){mode='';sel=[];ultA=false;gk='';done=null;at=null;draw()}};
// 自分が決める：act 手番 / def 守り / buy 商談
// おかしなルールの一覧。外れと分かったものは消える
const rules=(h,t,l,no,f)=>{box(`<h2>${h}</h2><p>${t}</p><div class="rs" id="gs">${l.map(k=>`<button data-r="${k}" ${no.includes(k)?'disabled':''}>${TWIST[k]}</button>`).join('')}</div>${f?'<div class="row"><button id="cl">やめる</button></div>':''}`);if(f)$('cl').onclick=closeOv};
const guessBox=()=>{rules('何が、おかしい？','この試合は、下のどれか1つだけルールが狂っている。当てればHP+10と、次に狂わせるルールを決める権利。外せば4ダメージ。1巡に1回まで。',Object.keys(TWIST),G.no||[],1);$('gs').onclick=e=>{const k=e.target.closest('[data-r]')?.dataset.r;if(!k||!done||mode!=='act')return;closeOv();done({type:'guess',k})}};
const local={rule:l=>new Promise(r=>{mode='rule';rules('見破った！','次に狂わせるルールを選ぶ。知っているのは、あなただけ。だから、これを自分で言い当てることはできない。',l,[]);$('gs').onclick=e=>{const k=e.target.closest('[data-r]')?.dataset.r;if(!k)return;mode='';closeOv();r(k)}}),
 ghost:()=>{msg('……化けて出る？');return ask('ghost')},
 act:()=>{msg('あなたの番　何を出す？');return ask('act')},
 def:async a=>{at=a;dish(a);msg(`${nm(G.p[a.from])}から${kg(a.n)}が来た！`);const r=await ask('def');at=null;return r},
 buy:({q,id})=>{const t=G.p[q],cd=CARD[id],p=G.p[G.you];return new Promise(r=>{mode='buy';const end=v=>{mode='';closeOv();r(v)};box(`<h2>商談</h2><div class="res"><div>${card(cd.id)}</div><div><p>${desc(cd)}</p><p>${lab1(t)}から <b>${cd.p}G</b> で買い取りますか。所持金は${p.g}G。</p></div></div><div class="row"><button class="y" id="yes">買う</button><button id="no">見送る</button></div>`);$('yes').onclick=()=>end(true);$('no').onclick=()=>end(false)})}};
const decide=(p,m,x,ai)=>net&&net.host?hostAsk(p,m,x,ai):p.i===G.you?local[m](x):ai();
function setup(g){const my=++tok;G=g;skip=false;mode='';sel=[];look=null;ultA=false;gk='';at=null;$('title').className='';closeOv();dish(null);
 $('foes').innerHTML=G.p.filter(p=>p.i!==G.you).map(p=>`<button class="pl" id="p${p.i}" data-t="${p.i}" aria-label="${p.n}をねらう"><div class="f"><img src="${face1(p)}" alt=""></div><div class="in"></div></button>`).join('');
 const y=G.p[G.you];$('me').innerHTML=`<div class="bar" id="p${y.i}"><div class="f"><img src="${face1(y)}" alt=""></div><div class="nm">${lab1(y)}</div><div class="d"></div><div class="st"></div></div>`;draw();
 return my}
function start(g){const my=setup(g);const live=f=>(...a)=>my===tok?f(...a):new Promise(()=>{});
 const io={stop:()=>my!==tok,show:live(async e=>{if(net)hostEvent(e);await show(e);if(my!==tok)await new Promise(()=>{})}),save:live(g=>{if(net)return;snap=JSON.stringify(g);if(!g.p[g.you].dead)store('itadaki.save',g)}),
  act:live((g,p)=>decide(p,'act',null,()=>K.AI.act(g,p))),defend:live((g,p,a)=>decide(p,'def',a,()=>K.AI.defend(g,p,a))),
  buy:live((g,p,t,cd)=>decide(p,'buy',{q:t.i,id:cd.id},()=>K.AI.buy(g,p,t,cd))),
  rule:live((g,p,l)=>decide(p,'rule',l,()=>K.AI.rule(g,p,l))),
  ghost:live((g,p)=>skip?null:decide(p,'ghost',null,()=>K.AI.ghost(g,p)))};
 K.Game(G,io).run().then(w=>my===tok&&finish(w))}
function finish(w){if(net)return finishNet(w);store('itadaki.save',null);snap=null;const y=G.p[G.you],win=w===y;M.plays++;if(win){M.wins++;M.streak++;M.best=Math.max(M.best,M.streak);M.who[y.who]=(M.who[y.who]||0)+1}else M.streak=0;saveM();skip=false;if(win)SE.win();draw();
 const s=G.stats,nw=G.fresh||[];
 box(`<div class="res"><img src="${face1(w||y)}" alt=""><div><h2>${win?'完食！ 優勝':w?`${lab1(w)}の勝ち`:'全員、昇天'}</h2>${w&&y.fan===w.i?'<p><b>あなたの差し入れが、優勝を決めた。</b></p>':''}<p>「${WHO[(w||y).who].say[w?'win':'die']}」</p></div></div>
 <div class="nums" style="margin-top:12px"><span>与えたダメージ <b>${s.dealt}</b></span><span>倒した数 <b>${s.kills}</b></span><span>食べた回数 <b>${s.eats}</b></span><span>連勝 <b>${M.streak}</b></span></div>
 ${nw.length?`<p><b>新発見：</b>${nw.map(i=>RECIPE.find(r=>r.id===i).n).join('、')}（${M.rec.length}／${RECIPE.length}）</p>`:`<p>合体料理 ${M.rec.length}／${RECIPE.length}。ヒントは図鑑に。</p>`}
 <div class="row"><button class="r big" id="again">おかわり（もう一戦）</button><button id="home">人物を選ぶ</button><button id="dx">図鑑</button></div>`);
 const res=$('ov').innerHTML;const bind=()=>{$('again').onclick=()=>begin();$('home').onclick=title;$('dx').onclick=()=>dex(()=>{$('ov').innerHTML=res;$('ov').className='on';bind()})};bind()}
// ---- 友だちと対戦：部屋主の画面でゲームが動き、ほかの人には出来事と状態を送る ----
const LIMIT=60,clean=x=>typeof x==='string'?x.replace(/[<>&"'`]/g,'').slice(0,200):Array.isArray(x)?x.slice(0,60).map(clean):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,clean(v)])):x;
const nick=s=>clean(String(s||'')).trim().slice(0,9)||NAME(M.last),okWho=w=>typeof w==='string'&&Object.hasOwn(WHO,w)?w:'aoi';
const humans=()=>net&&G?G.p.filter(p=>!p.dead&&net.slots.some(s=>s.i===p.i&&!s.gone)):[];
let clockT;const clock=n=>{clearInterval(clockT);const f=()=>{$('time').textContent=n>0?`残り${n}秒`:'';if(n--<=0)clearInterval(clockT)};if(n){f();clockT=setInterval(f,1000)}else $('time').textContent=''};
const pack=()=>({r:G.round,t:G.turn,k:G.king,e:G.erased,o:+G.over,q:G.quest,p:G.p.map(p=>[p.hp,p.mp,p.g,p.belly.join('.'),p.crave,p.dark,p.buff,p.help||0,+p.dead,humans().includes(p)?p.hand.map(c=>c.u+':'+c.id+':'+(c.a||0)).join():'',+(p.gr===G.round||G.tb===p.i)]),w:+!!G.odd});
const unpack=s=>{G.round=+s.r;G.turn=+s.t;G.king=+s.k;G.erased=s.e;G.over=!!s.o;G.odd=!!s.w;G.quest=s.q&&QUEST[s.q.k]?s.q:null;s.p.forEach((a,i)=>{const p=G.p[i];if(!p)return;[p.hp,p.mp,p.g,,p.crave,p.dark,p.buff]=a.map(Number);p.belly=String(a[3]).split('.').filter(x=>CARD[x]).slice(0,3);p.gr=a[10]?G.round:0;p.help=CARD[a[7]]?a[7]:null;p.dead=!!a[8];p.hand=String(a[9]).split(',').map(x=>x.split(':')).filter(x=>CARD[x[1]]).map(([u,id,a])=>({u:+u,id,a:+a||0}))})};
const slimAt=a=>({from:a.from,cards:a.cards,v:a.v,el:a.el,hit:a.hit,all:+a.all,carrot:+a.carrot,crit:+!!a.crit,r:a.r,n:a.n});
const bytes=o=>new TextEncoder().encode(JSON.stringify(o)).length;
function publish(){if(!net||!net.host)return;const on=G&&net.gid;const o={h:1,n:M.n,odd:+M.odd,lob:net.slots.filter(s=>!s.gone).map(s=>({id:s.id,name:s.name,who:s.who,i:s.i??-1})),gid:net.gid||0};
 if(on){o.pl=G.p.map(p=>[p.who,p.nick||'']);o.s=pack();o.ask=net.ask;o.ev=net.ev;while(o.ev.length>1&&bytes(o)>3700)o.ev=net.ev=net.ev.slice(1)}net.t.send(o)}
function hostEvent(e){const x={k:++net.seq};for(const[k,v]of Object.entries(e)){x[k]=k==='p'||k==='q'||k==='to'?v?v.i:-1:k==='ts'?v.map(q=>q.i):k==='at'?slimAt(v):v}net.ev=net.ev.concat(x).slice(-14);publish()}
function hostAsk(p,m,x,ai){const s=net.slots.find(s=>s.i===p.i&&!s.gone);if(!s)return ai();const q=++net.q,lim=s.miss>=2||m==='ghost'?12:LIMIT;
 return new Promise(res=>{const fin=v=>{if(net?.pend?.q!==q)return;clearTimeout(T);net.pend=null;net.ask=null;clock(0);cancel();res(v)};const T=setTimeout(()=>{s.miss=(s.miss||0)+1;fin(ai())},lim*1000);
  net.pend={q,s,fin,ai};net.ask={q,i:p.i,m,x:m==='def'?slimAt(x):x,l:lim};publish();clock(lim);if(s.me)local[m](x).then(v=>{s.miss=0;fin(v)});else msg(`${lab1(p)}が考えている`)})}
const cleanAns=(m,v)=>m==='rule'?(typeof v==='string'?v:null):m==='buy'?v===true:m==='ghost'?(v&&Number.isInteger(v.t)?{k:v.k==='good'?'good':'bad',t:v.t}:null):{pay:v?.pay===true,type:['go','swap','ult','guess'].includes(v?.type)?v.type:'go',k:typeof v?.k==='string'&&Object.hasOwn(TWIST,v.k)?v.k:null,eat:v?.eat===true,cards:(Array.isArray(v?.cards)?v.cards:[]).filter(Number.isInteger).slice(0,12),t:Number.isInteger(v?.t)?v.t:null};
function hostMsg(id,o){if(!net)return;let s=net.slots.find(s=>s.id===id);
 if(!o){if(id==='*')return netLost('接続が切れた。');if(!s)return;s.gone=true;if(net.pend&&net.pend.s===s)net.pend.fin(net.pend.ai());if(s.i==null)net.slots=net.slots.filter(x=>x!==s)}
 else{o=clean(o);if(o.h)return;if(!s&&o.k){s=net.slots.find(x=>x.k===o.k&&!x.me);if(s){s.id=id;s.gone=false}}
  if(!s){if(net.slots.filter(x=>!x.gone).length>=6)return;s={id,k:o.k,i:null};net.slots.push(s)}const was=s.name+s.who;s.name=clean(String(o.name||'')).trim().slice(0,9)||WHO[okWho(o.who)].n;s.who=okWho(o.who);
  if(o.ans&&net.pend&&net.pend.s===s&&o.ans.q===net.pend.q){s.miss=0;net.pend.fin(cleanAns(net.ask.m,o.ans.v));return}if(was===s.name+s.who&&s.seen){return}s.seen=1}
 publish();if(net.view==='lobby')lobby()}
function beginNet(){net.slots=net.slots.filter(s=>!s.gone).slice(0,6);const hs=net.slots,n=Math.max(M.n,hs.length,2),rest=Object.keys(WHO).filter(k=>!hs.some(s=>s.who===k)).sort(()=>Math.random()-.5);
 const g=K.newGame([...hs.map(s=>s.who),...rest.slice(0,n-hs.length)],0,M.odd);g.p.forEach(p=>p.nick=p.n=NAME(p.who));const used=[];hs.forEach((s,i)=>{let n=s.name,k=2;while(used.includes(n))n=s.name.slice(0,8)+k++;used.push(n);s.i=i;s.miss=0;g.p[i].nick=g.p[i].n=n});g.turn=Math.random()*n|0;net.gid=Math.random()*1e9|0||1;net.ev=[];net.seq=0;net.ask=null;net.view='game';start(g)}
// 参加者
function guestMsg(id,o){if(!net)return;if(!o){if(id==='*'||id===net.hid){clearTimeout(net.lostT);net.lostT=setTimeout(()=>netLost('部屋主との接続が切れた。'),id==='*'?0:25000)}return}
 o=clean(o);if(!o.h||net.hid&&net.hid!==id&&!net.lostT)return;net.hid=id;clearTimeout(net.lostT);net.lostT=null;clearTimeout(net.findT);net.o=o;const me=o.lob.find(s=>s.id===net.t?.me);
 if(o.gid&&o.gid!==net.gid&&me&&me.i>=0&&!o.s.o){net.gid=o.gid;net.seq=o.ev.length?o.ev[0].k-1:0;net.view='game';net.aq=0;const g={round:1,turn:0,king:-1,erased:[],log:[],over:false,you:me.i,stats:{},p:o.pl.map(([w,k],i)=>({i,who:okWho(w),nick:k||null,n:k||NAME(okWho(w)),hand:[],hp:40,mp:0,g:0,belly:[],crave:0,dark:0,buff:1,help:null,dead:false}))};G=g;unpack(o.s);setup(g)}
 if(net.view==='lobby')lobby();else if(net.view==='game')guestRun()}
async function guestRun(){if(net.aq&&net.aq!==net.o.ask?.q){net.aq=0;clock(0);cancel()}if(net.busy)return;net.busy=true;const my=net,tk=tok;
 try{for(;;){if(net!==my||tk!==tok||my.view!=='game'||my.o.gid!==my.gid)break;const l=my.o.ev.filter(e=>e.k>my.seq);if(!l.length)break;const e=l[0];my.seq=e.k;if(l.length===1)unpack(my.o.s);skip=l.length>4;
  const x={...e};for(const k of['p','q','to'])if(k in x)x[k]=G.p[x[k]];if(x.ts)x.ts=x.ts.map(i=>G.p[i]);try{if(e.t==='over'){skip=false;unpack(my.o.s);G.over=true;finishNet(x.p);break}await show(x)}catch(err){console.warn(err)}}}
 finally{skip=false;my.busy=false}
 if(net!==my||my.view!=='game'||my.o.gid!==my.gid)return my===net&&my.o.gid!==my.gid?guestMsg(my.hid,my.o):undefined;const a=my.o.ask;
 if(a&&a.q!==my.aq&&a.q!==my.done){unpack(my.o.s);my.aq=a.q;clock(a.l);if(a.i===G.you&&local[a.m]){const v=await local[a.m](a.x);if(net!==my||my.aq!==a.q)return;my.done=a.q;my.aq=0;clock(0);guestSend({q:a.q,v})}else{draw();msg(`${lab1(G.p[a.i])}が考えている`)}}}
const guestSend=ans=>net.t.send({name:nick(M.nick),who:M.last,k:net.k,...(ans?{ans}:{})});
function finishNet(w){const y=G.p[G.you],win=w===y;net.view='end';clock(0);skip=false;if(win){M.who[y.who]=(M.who[y.who]||0)+1;saveM();SE.win()}draw();const z=w||y;
 box(`<div class="res"><img src="${face1(z)}" alt=""><div><h2>${win?'完食！ 優勝':w?`${lab1(w)}の勝ち`:'全員、昇天'}</h2><p>「${WHO[z.who].say[w?'win':'die']}」</p></div></div><div class="row"><button class="y big" id="lb">部屋にもどる</button></div>`);$('lb').onclick=()=>{net.view='lobby';lobby()}}
function netLost(t){const f=net&&!net.o&&!net.host;leave();title();box(`<h2>${f?'部屋が見つからない':'部屋が閉じた'}</h2><p>${t}</p><div class="row"><button class="y" id="cl">とじる</button></div>`);$('cl').onclick=closeOv}
function leave(){if(!net)return;clearTimeout(net.lostT);clearTimeout(net.findT);clock(0);const t=net.t;net=null;if(t)t.close();try{history.replaceState(null,'','#')}catch(e){}}
const ERR={login:'部屋に入れるのは、claude.ai にログインしていて、このページに直接招待された人だけ。公開リンクで開いた人は入れない。<a href="'+WEB_URL+'" target="_blank" rel="noopener">だれでも入れる公開版</a>なら、ログインなしで遊べる。',dup:'同じ合言葉の部屋がすでにある。もう一度作る。',net:'接続できなかった。少し待ってから、もう一度。'};
async function enter(code,host){if(net)return;let k;try{k=sessionStorage.getItem('itadaki.k')||Math.random().toString(36).slice(2,10);sessionStorage.setItem('itadaki.k',k)}catch(e){k=Math.random().toString(36).slice(2,10)}
 const me=net={host,code,k,slots:[],view:'wait',seq:0,q:Math.random()*1e6|0,ev:[]};box(`<h2>${host?'部屋を作っている':'部屋を探している'}</h2><p>少し待つ。</p><div class="row"><button id="cl">やめる</button></div>`);$('cl').onclick=()=>{leave();closeOv()};
 try{const t=await NET.open(code,host,host?hostMsg:guestMsg);if(net!==me){t.close();return}me.t=t}catch(e){if(net!==me)return;net=null;box(`<h2>つながらなかった</h2><p>${ERR[e.message]||ERR.net}</p><div class="row"><button class="y" id="cl">とじる</button></div>`);$('cl').onclick=closeOv;return}
 try{history.replaceState(null,'','#room-'+code)}catch(e){}
 if(host){me.slots.unshift({id:me.t.me,name:nick(M.nick),who:M.last,me:1,i:null});me.view='lobby';publish();lobby()}else{me.view='lobby';guestSend();me.findT=setTimeout(()=>netLost('その合言葉の部屋が見つからない。合言葉が合っているか、部屋主がこのページを開いたままにしているか確かめる。'),30000);if(me.o)guestMsg(me.hid,me.o);else lobby()}}
const oddRow=()=>`<div class="row"><button id="od" class="sw" role="switch" aria-checked="${!!M.odd}"><i></i>おかしなルール　${M.odd?'あり':'なし'}</button><small>${M.odd?'ルールが1つ、こっそり狂う。見破れば有利に。':'いつもどおりのルールで遊ぶ。'}</small></div>`;
function lobby(){const h=net.host,o=net.o,list=h?net.slots.filter(s=>!s.gone):o?o.lob:[],n=h?M.n:o?o.n:0,url=(NET.claude?PAGE_URL:location.href.split('#')[0])+'#room-'+net.code,cpu=Math.max(0,Math.max(n,list.length,2)-list.length),mine=h?net.slots[0].id:net.t.me;
 if(!h&&!o){box(`<h2>部屋を探している</h2><p>合言葉 ${net.code}</p><p>部屋主がこのページを開いていれば、つながる。見つからなければ30秒ほどで知らせる。</p><div class="row"><button id="out">やめる</button></div>`)}
 else box(`<h2>${h?'あなたの部屋':'部屋に入った'}</h2><p>合言葉</p><p class="code">${net.code}</p>${h?`<p class="url" id="u">${url}</p><div class="row" style="margin-top:0"><button id="cp">招待リンクをコピー</button></div>${NET.claude?'<p style="margin-top:8px">ここに入れるのは、claude.ai にログインしていて、このページに直接招待された人だけ。それ以外の人とは<a href="'+WEB_URL+'" target="_blank" rel="noopener">だれでも入れる公開版</a>で。</p>':''}`:''}
 <div class="mem">${list.map((s,i)=>`<div><img src="assets/f_${okWho(s.who)}${col(list,i)}.webp" alt="">${s.name}${s.id===mine?'（自分）':''}</div>`).join('')}</div><p>${cpu?`空いた席の${cpu}人は、コンピューターが座る。`:'満席。'}${!h&&o.gid&&!o.s.o?'いまは対戦中。次の試合から入れる。':''}</p>
 ${h?`<div class="row seg">${[2,4,6].map(x=>`<button data-n="${x}" class="${M.n===x?'on':''}">${x}人で</button>`).join('')}</div>${oddRow()}<div class="row"><button class="r big" id="st">はじめる</button><button id="out">部屋を閉じる</button></div>`:`<p>おかしなルール：${o.odd?'あり':'なし'}</p><p>部屋主がはじめるのを待っている。</p><div class="row"><button id="out">部屋を出る</button></div>`}
 <h3>自分の人物</h3><div class="pick">${Object.keys(WHO).map(k=>`<button data-w="${k}" class="${k===M.last?'on':''}" aria-label="${WHO[k].n}"><img src="assets/f_${k}.webp" alt=""></button>`).join('')}</div><p><b>${WHO[M.last].n}</b>　${WHO[M.last].job}。</p>
`);
 $('out').onclick=()=>{leave();title()};$('ov').querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{M.last=b.dataset.w;saveM();if(h){net.slots[0].who=M.last;publish()}else guestSend();lobby()});$('ov').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{M.n=+b.dataset.n;saveM();publish();lobby()});
 if(h){$('od').onclick=()=>{M.odd=M.odd?0:1;saveM();publish();lobby()};$('st').onclick=beginNet;$('cp').onclick=()=>navigator.clipboard.writeText(url).then(()=>{$('cp').textContent='コピーした'},()=>{getSelection().selectAllChildren($('u'));$('cp').textContent='上のリンクを選んだ。手でコピーする'})}}
function friends(code=''){box(`<h2>友だちと対戦</h2><p>部屋を作って、合言葉かリンクを送る。2人から6人まで。足りない席はコンピューターが座る。</p>${NET.claude?`<p><a href="${WEB_URL}" target="_blank" rel="noopener">だれでも入れる公開版</a>なら、友だちはログインなしで入れる。</p>`:''}<label for="nk">あなたの名前（9文字まで）</label><input id="nk" maxlength="9" autocomplete="off">
 <label for="cd2">合言葉</label><div class="row" style="margin:0"><input id="cd2" maxlength="5" autocomplete="off" autocapitalize="none" placeholder="部屋に入る人だけ"><button class="r" id="jn">部屋に入る</button></div><div class="row"><button class="y" id="mk">部屋を作る</button><button id="cl">とじる</button></div>`);
 $('nk').value=M.nick||NAME(M.last);$('cd2').value=code;$('nk').oninput=()=>{M.nick=$('nk').value;saveM()};$('cl').onclick=closeOv;
 $('mk').onclick=()=>enter(Array.from({length:5},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0]).join(''),true);$('jn').onclick=()=>{const c=$('cd2').value.trim().toLowerCase();if(/^[a-z0-9]{5}$/.test(c))enter(c,false);else $('cd2').focus()}}
const begin=()=>{const o=Object.keys(WHO).filter(k=>k!==M.last).sort(()=>Math.random()-.5).slice(0,M.n-1);const w=[M.last,...o];const g=K.newGame(w,0,M.odd);g.p.forEach(p=>p.nick=p.n=NAME(p.who));g.turn=Math.random()*M.n|0;start(g)};
const box=h=>{$('ov').innerHTML=`<div class="box" role="dialog">${h}</div>`;$('ov').className='on'},closeOv=()=>{$('ov').className='';$('ov').innerHTML=''};
function dex(back=closeOv){let tab=0;const G0=Object.values(CARD).filter(c=>c.age),q='<b>？？？</b>',T=[`合体料理 ${M.rec.length}／${RECIPE.length}`,`育つカード ${M.grow.length}／${G0.length}`,`食べ合わせ ${M.mix.length}／${MIX.length}`,`カード ${M.seen.length}／${Object.keys(CARD).length}`];
 const P=[()=>`<p>材料を一緒に出すと、合体料理になって威力が跳ね上がる。</p><div class="rl">${RECIPE.map(r=>M.rec.includes(r.id)?`<div class="got"><b>${r.n}</b>${r.c.map(i=>CARD[i].n).join(' ＋ ')}</div>`:`<div>${q}${r.h}（${r.c.length}枚）</div>`).join('')}</div>`,
 ()=>`<p>手札に持っているだけで、自分の番が来るたびに変わっていく。強くなるものも、だめになるものもある。</p><div class="rl">${G0.map(c=>M.grow.includes(c.id)?`<div class="got"><b>${c.n} → ${CARD[c.age[1]].n}</b>${c.age[0]}番。${eff(CARD[c.age[1]])}</div>`:M.seen.includes(c.id)?`<div><b>${c.n} → ？？？</b>${c.age[0]}番たつと、変わる。</div>`:`<div>${q}まだ見ていないカード。</div>`).join('')}</div>`,
 ()=>`<p>腹の中（食べた3つまで）で2つがそろうと、何かが起きる。相手に何を食べさせるかも、作戦のうち。</p><div class="rl">${MIX.map(m=>M.mix.includes(m.id)?`<div class="got"><b>${m.n}</b>${m.c.map(i=>CARD[i].n).join(' ＋ ')}<br>${m.x}</div>`:`<div>${q}${m.h}</div>`).join('')}</div>`,
 ()=>Object.keys(WORLD).map(w=>`<h3>${WORLD[w]}</h3><div class="grid">${Object.values(CARD).filter(c=>c.w===w).map(c=>M.seen.includes(c.id)?`<button class="card el${c.el}" data-c="${c.id}">${face(c.id)}</button>`:`<div class="card back"><span class="a">${ART('pan')}</span><span class="n">？？？</span></div>`).join('')}</div>`).join('')+'<p id="cd" style="min-height:3em;margin-top:10px"></p>'];
 const f=()=>{box(`<h2>図鑑</h2><div class="row seg" style="margin:0 0 12px">${T.map((t,i)=>`<button data-tb="${i}" class="${i===tab?'on':''}">${t}</button>`).join('')}</div>${P[tab]()}<div class="row"><button class="y" id="cl">とじる</button></div>`);$('cl').onclick=back;
  $('ov').querySelectorAll('[data-tb]').forEach(b=>b.onclick=()=>{tab=+b.dataset.tb;f()});$('ov').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{$('cd').innerHTML=desc(CARD[b.dataset.c]);$('cd').scrollIntoView({block:'nearest'})})};f()}
function help(){box(`<h2>遊び方</h2><p>最後まで食卓に残った人の勝ち。人物は見た目だけで、強さは全員同じ。使ったカードは、すぐ補充される。覚えるのは3つだけ。</p>
 <h3>1. カードを選んで、顔をタップ</h3><p>カードを選ぶと、使える人が光る。攻撃は相手の顔、回復は自分の顔をタップ。回復は、ほかの人にも使える。「攻」には「＋」を好きなだけ足せる。材料がそろうと「合体料理」になる。いいカードがなければ、4枚まで交換できる。顔やカードを長押しすると、くわしく見られる。</p>
 <h3>2. 攻撃されたら、選ぶ</h3><p><b>守る</b>　「守」を何枚でも出して防ぐ。<br><b>いただきます</b>　全部くらう代わりに、相手のカードを奪い、<b>食べたものの体になる</b>。3つ食べると、腹の中身がまざった必殺技が使える。食べたものが強いほど、強くなる。<br><b>金で解決</b>　ダメージの2倍のGを、相手に払う。</p>
 <h3>3. 右上の漢字を見る</h3><p>火と水、森と鉄は、おたがいを防ぐ。光を防げるのは闇だけ。闇を防げるのは光だけで、闇は1でも通ると即死する。漢字のない攻撃は、どの「守」でも防げる。</p>
 <h3>知っていると強い</h3><p><b>体</b>　最後に食べた属性の体になる。同じ属性は半分、苦手な属性は1.5倍くらう。だから、わざと変なものを食べさせる手もある。<br><b>食べ合わせ</b>　腹の中で特定の2つがそろうと、回復したり、おなかをこわしたりする。<br><b>育つカード</b>　「あと2」と書かれたカードは、持っているだけで変わる。いつ使うかが勝負。<br><b>おかしなルール</b>　ありにすると、試合ごとにルールが1つ、こっそり狂う。「何かがおかしい」と出たら手がかり。自分の番に「おかしい！」で言い当てる。</p>
 <h3>そのほか</h3><p><b>魔王の呪い</b>　誰かを倒した人にうつる。攻撃+3、自分の番のたびに2ダメージ。<br><b>わがまま美食家</b>　ときどき来て注文を出す。最初に応えた人は、10GとHP6と、おみやげの食べものをもらえる。<br><b>化けて出る</b>　やられても、1巡に1回、誰かに差し入れか、いやがらせができる。<br><b>腹ペコ</b>　自分の番のたびにHPがへる。放っておくと悪化する。<br><b>深夜</b>　${K.NIGHT}巡が終わると、全員がじわじわ削られる。</p>
 <div class="row"><button class="y" id="cl">とじる</button></div>`);$('cl').onclick=closeOv}
function title(){leave();tok++;mode='';done=null;G=null;closeOv();const t=$('title');t.className='on';const w=WHO[M.last],sv=(x=>x&&x.p&&x.p[0].belly?x:null)(load('itadaki.save',null));
 t.innerHTML=`<div class="tw"><div class="art"><h1>いただき<br>大戦</h1><img src="assets/c_${M.last}.webp" alt=""></div><div class="l">
 <div class="pick">${Object.keys(WHO).map(k=>`<button data-w="${k}" class="${k===M.last?'on':''}" aria-label="${NAME(k)}"><img src="assets/f_${k}.webp" alt=""></button>`).join('')}</div>
 <label for="nm1" class="vh">名前</label><div class="nmr"><input id="nm1" maxlength="9" autocomplete="off"><button id="rn">名前を元にもどす</button></div>
 <p class="bio">${w.job}。<br>「${w.say.atk}」</p>
 <div class="row seg">${[2,4,6].map(n=>`<button data-n="${n}" class="${M.n===n?'on':''}">${n}人</button>`).join('')}</div>
 ${oddRow()}
 <div class="row"><button class="r big" id="go">いただきます</button><button class="big" id="fr">友だちと対戦</button></div>
 <div class="row tx">${sv?'<button id="cont">続きから</button>':''}<button id="hp">遊び方</button><button id="dx">図鑑</button><span>${M.plays?`${M.plays}戦${M.wins}勝　合体料理 ${M.rec.length}／${RECIPE.length}`:''}</span></div></div></div>`;const pk=t.querySelector('.pick'),on=pk.querySelector('.on');pk.scrollLeft=on.offsetLeft-pk.offsetLeft-pk.clientWidth/2+24;
 const i=$('nm1');i.value=NAME(M.last);i.oninput=()=>{M.names[M.last]=safe(i.value);saveM()};i.onblur=()=>{i.value=NAME(M.last)};$('rn').onclick=()=>{delete M.names[M.last];saveM();i.value=NAME(M.last)};
 t.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{M.last=b.dataset.w;saveM();SE.tap();title()});t.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{M.n=+b.dataset.n;saveM();title()});
 $('od').onclick=()=>{M.odd=M.odd?0:1;saveM();title()};$('go').onclick=begin;$('hp').onclick=help;$('fr').onclick=()=>friends();$('dx').onclick=()=>dex();if(sv)$('cont').onclick=()=>start(sv)}
$('hand').onclick=e=>{const b=e.target.closest('[data-u]');if(!b||mode!=='act'&&mode!=='def')return;const u=+b.dataset.u;ultA=false;sel=sel.includes(u)?sel.filter(x=>x!==u):[...sel,u];SE.tap();draw()};
$('foes').onclick=e=>{const b=e.target.closest('[data-t]');if(!b||!G)return;const v=+b.dataset.t;if(!fire(v)&&mode==='act'&&!sel.length){look=look===v?null:v;SE.tap();draw()}};
$('me').onclick=()=>{if(G)fire(G.you)};
$('act').onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;if(k==='skip'){skip=true;if(done)done(null);draw();return}if(!done)return;
 if(mode==='ghost'){if(k==='pass')return done(null);gk=k;SE.tap();return draw()}if(k==='odd')return guessBox();if(k==='clr'){sel=[];ultA=false;return draw()}
 if(k==='ult'){if(K.ultOf(G,G.p[G.you]).all)return done({type:'ult',cards:[]});ultA=true;SE.tap();return draw()}
 const c=sel.slice();if(k==='eat')done({eat:true});else if(k==='pay')done({pay:true});else if(mode==='def')done({cards:c});else done({type:k,cards:c})};
// 長押し（パソコンは右クリックでも）で、くわしく見る
let hT,held=false,hx=0,hy=0;const hold=e=>{if(!G||$('ov').className==='on')return;const f=e.target.closest('[data-t]'),c=e.target.closest('[data-u]'),y=G.p[G.you];let g;
 if(f)g=()=>detail(G.p[+f.dataset.t]);else if(c){const x=y.hand.find(h=>h.u===+c.dataset.u);if(x&&!y.dark)g=()=>cardBox(x)}else if(e.target.closest('#me'))g=()=>detail(y);if(g){held=true;SE.tap();g()}};
$('app').addEventListener('pointerdown',e=>{held=false;hx=e.clientX;hy=e.clientY;clearTimeout(hT);if(e.button===0)hT=setTimeout(()=>hold(e),420)});
for(const t of['pointerup','pointercancel'])addEventListener(t,()=>clearTimeout(hT));addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-hx,e.clientY-hy)>12)clearTimeout(hT)});
$('app').addEventListener('contextmenu',e=>{e.preventDefault();clearTimeout(hT);if(!held)hold(e)});addEventListener('click',e=>{if(held){held=false;e.stopPropagation();e.preventDefault()}},true);
const logs=()=>{box(`<h2>記録</h2>${G.log.slice().reverse().map(l=>`<p class="lg">${l}</p>`).join('')||'<p>まだ何も起きていない。</p>'}<div class="row"><button class="y" id="cl">とじる</button></div>`);$('cl').onclick=closeOv};
const menu=()=>{if(!G||$('ov').className==='on')return;const f=()=>{box(`<h2>メニュー</h2><div class="mn"><button id="m1">これまでの記録</button><button id="m2">遊び方</button><button id="m3">進む速さ<span>${M.fast?'速い':'ふつう'}</span></button><button id="m4">音<span>${M.sound?'あり':'なし'}</span></button><button id="m5">対戦をやめる</button></div><div class="row"><button class="y" id="cl">とじる</button></div>`);
 $('m1').onclick=logs;$('m2').onclick=help;$('m3').onclick=()=>{M.fast=M.fast?0:1;saveM();f()};$('m4').onclick=()=>{M.sound=M.sound?0:1;saveM();f()};$('m5').onclick=title;$('cl').onclick=closeOv};f()};$('bMenu').onclick=menu;
const joinHash=()=>{const m=/^#room-([a-z0-9]{5})$/.exec(location.hash);if(m&&!net)friends(m[1])};addEventListener('hashchange',joinHash);
const hot=window.claude?.hot;hot?.snapshot(()=>({g:G&&!G.over?snap:null}));const boot=d=>{title();if(d&&d.g)start(JSON.parse(d.g));else joinHash()};hot?.ready?hot.ready(boot):boot(hot?.data);
}
