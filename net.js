// いただき大戦：部屋の通信。どちらの方式でも形は同じ
//   open(code, host, onMsg) → {me, send(obj), close()}   onMsg(相手のid, obj か null=いなくなった)
// send は「自分の最新の状態」を丸ごと渡す。部屋主は全員へ、参加者は部屋主へ届く
(function(R){
// claude.ai のアーティファクトで開いたとき：ページの room 機能（ログイン済みで、共有された人だけ）
async function viaRoom(code,host,onMsg){
 const room=await Promise.race([claude.use('room'),new Promise(r=>setTimeout(()=>r(null),15000))]);if(!room)throw Error('login');
 let r;try{r=await room.join('ita-'+code)}catch(e){throw Error(e.code==='not_permitted'||e.code==='not_granted'?'login':'net')}
 const seen=new Map();let me=null;
 const ready=new Promise(ok=>{const t=setTimeout(ok,4000);r.onPeers(c=>{for(const p of c.peers){if(p.sameTab){if(!me){me=p.peer;clearTimeout(t);ok()}continue}if(p.kind!=='viewer')continue;const m=p.presence.m;if(m&&seen.get(p.peer)!==m){seen.set(p.peer,m);onMsg(p.peer,m)}}for(const p of c.left)if(!p.sameTab){seen.delete(p.peer);onMsg(p.peer,null)}},()=>onMsg('*',null))});
 await ready;if(!me)me=r.peers().find(p=>p.sameTab)?.peer;if(!me)throw Error('net');
 return{me,send:o=>r.presence({m:o}).catch(e=>console.warn('presence',e.code)),close:()=>r.leave().catch(()=>{})}}
// ふつうのWebサーバーに置いたとき：ブラウザどうしを直接つなぐ（PeerJS）。URLを知っていれば誰でも入れる
const lib=()=>R.Peer?Promise.resolve():new Promise((ok,ng)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js';s.onload=ok;s.onerror=()=>ng(Error('net'));document.head.append(s)});
async function viaPeer(code,host,onMsg){await lib();const id='itadaki-taisen-'+code,peer=host?new Peer(id):new Peer();let last=null;const cs=new Map();
 await new Promise((ok,ng)=>{peer.on('open',ok);peer.on('error',e=>ng(Error(e.type==='unavailable-id'?'dup':'net')));setTimeout(()=>ng(Error('net')),12000)});
 const hook=(c,key)=>{const gone=()=>{if(cs.get(key)===c){cs.delete(key);onMsg(key,null)}};c.on('open',()=>{cs.set(key,c);if(last)c.send(last)});c.on('data',d=>onMsg(key,d));c.on('close',gone);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed'||s==='disconnected')gone()})};
 const back=()=>{if(!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch(e){}};peer.on('disconnected',()=>setTimeout(back,1000));
 // スマホで部屋主がほかのアプリへ移ると一時的に切れる。画面に戻ったらつなぎ直す
 const vis=()=>{if(!document.hidden)back()};document.addEventListener('visibilitychange',vis);
 // 部屋主につながるまで、4秒おきに新しく探し直す（中継サーバーは「いない」を1度しか返さない）。あきらめる時間は ui.js の findT
 let c=null,at=0,dialT;const dial=()=>{if(peer.destroyed||cs.size)return;
  if(c&&Date.now()-at<12000&&/checking|connected/.test(c.peerConnection?.iceConnectionState))return;// つながりかけなら待つ
  if(c)c.close();at=Date.now();if(!peer.disconnected&&(c=peer.connect(id,{serialization:'json',reliable:true})))hook(c,id)};
 if(host)peer.on('connection',c=>hook(c,c.peer));else{dial();dialT=setInterval(dial,4000)}
 return{me:peer.id,send:o=>{last=o;cs.forEach(c=>c.open&&c.send(o))},close:()=>{clearInterval(dialT);document.removeEventListener('visibilitychange',vis);peer.destroy()}}}
R.NET={claude:!!(R.claude&&R.claude.use),open:(...a)=>(R.claude&&R.claude.use?viaRoom:viaPeer)(...a)};
})(window);
