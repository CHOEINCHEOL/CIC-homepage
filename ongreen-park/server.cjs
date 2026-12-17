const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto');
const random=()=>crypto.randomBytes(24).toString('hex'),hash=x=>crypto.createHash('sha256').update(x).digest();
const pw=process.env.ADMIN_PASSWORD||(process.env.VERCEL?'':random().slice(0,20));
if(!process.env.VERCEL&&pw.length<12)throw Error('관리자 비밀번호는 12자 이상이어야 합니다.');
if(!process.env.ADMIN_PASSWORD&&!process.env.VERCEL)console.log('이번 실행의 관리자 비밀번호',pw);
const file=process.env.DATA_FILE||'park-data.json',port=Number(process.env.PORT||8093);
const today=(i=0)=>new Date(Date.now()+32400000+i*86400000).toISOString().slice(0,10);
const empty=()=>({closed:[],tickets:[],posts:[{id:'welcome',title:'방문 전 휴장일을 확인하세요',body:'휴장 시 입장이 중지됩니다. 내 예약에서 취소할 수 있습니다.',date:today()}]});
const sessions=new Map(),attempts=new Map();
function assert(ok,msg='잘못된 요청입니다.',status=400){if(!ok)throw {msg,status}}
async function handler(req,res,b){
 const hosted=!!process.env.VERCEL;
 let data,etag,put;
 if(hosted){
 const blob=require('@vercel/blob');put=blob.put;
 const value=await blob.get('park-v1.json',{access:'private',useCache:false});
 etag=value?.blob?.etag;
 if(value&&!etag)throw Error('etag');
 data=value?await new Response(value.stream).json():empty()
 }else data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):empty();
 const sign=id=>crypto.createHmac('sha256',pw).update(id).digest('hex');
 const valid=t=>{let [id,mac]=t.split('.');return Number(id.slice(0,13))>Date.now()&&mac===sign(id)&&!(data.revoked||[]).includes(t)};
 
 const send=(o,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(o))};
 const op=req.url.split('?')[0].split('/').pop(),uid=(req.headers.cookie||'').match(/(?:^|; )pg=([a-f0-9]{48})(?:;|$)/)?.[1]||random();
 const owner=hash(uid).toString('hex'),token=req.headers['x-park-admin']||'',admin=pw.length>=12&&valid(token);
 res.setHeader('Set-Cookie','pg='+uid+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000'+(process.env.VERCEL||process.env.SECURE_COOKIE==='1'?'; Secure':''));
 let {tickets,closed,posts}=data;
 const mine=tickets.filter(t=>t.owner===owner);
 if(op==='state')return send({closed,posts,tickets:mine.map(({owner,...t})=>t),slots:tickets.filter(x=>!x.cancel&&x.d>=today()).map(({d,t,c,n})=>({d,t,c,n}))});
 if(op==='login'){assert(pw.length>=12,'관리자 설정이 필요합니다.',403);
 let ip=req.socket.remoteAddress,tries=(attempts.get(ip)||[]).filter(x=>x>Date.now()-60000);
 assert(tries.length<5,'1분 뒤 다시 시도하세요.',429);tries.push(Date.now());attempts.set(ip,tries);
 assert(typeof b.password==='string'&&crypto.timingSafeEqual(hash(b.password),hash(pw)),'비밀번호가 맞지 않습니다.',401);
 attempts.delete(ip);const id=String(Date.now()+900000)+random();return send({id:id+'.'+sign(id)})
 }
 
 if(op==='book'){
 let {d,t,c,n,local}=b;
 assert(Array.from({length:7},(_,i)=>today(i)).includes(d)&&['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00'].includes(t)&&[0,1].includes(c)&&[1,2,3,4].includes(n)&&typeof local==='boolean');
 assert(!closed.includes(d)&&d+'T'+t>new Date(Date.now()+32400000).toISOString().slice(0,16),'휴장 또는 마감된 시간입니다.');
 let same=tickets.filter(x=>!x.cancel&&x.d===d&&x.t===t);
 assert(!same.some(x=>x.owner===owner)&&same.filter(x=>x.c===c).reduce((v,x)=>v+x.n,n)<=4,'중복 예약 또는 잔여 인원 부족입니다.',409);
 tickets.unshift({owner,d,t,c,n,local,amount:n*(local?2000:4000),id:random().slice(0,24),used:false})
 }else if(op==='cancel'){
 let x=mine.find(x=>x.id===b.id);assert(x&&!x.used&&!x.cancel,'취소할 수 없는 예약입니다.',409);x.cancel=true;
 }else{
 assert(admin,'관리자 로그인이 필요합니다.',401);
 if(op==='admin')return send({rows:Array.from({length:7},(_,i)=>{let d=today(i),a=tickets.filter(x=>x.d===d&&!x.cancel);return {d,n:a.reduce((v,x)=>v+x.n,0),used:a.reduce((v,x)=>v+(x.used?x.n:0),0)}})});
 if(op==='logout'){data.revoked=[...(data.revoked||[]).filter(x=>Number(x.slice(0,13))>Date.now()),token]}else if(op==='close'){
 assert(Array.from({length:7},(_,i)=>today(i)).includes(b.d)&&typeof b.closed==='boolean');
 data.closed=closed.filter(d=>d!==b.d);if(b.closed)data.closed.push(b.d)
 }else if(op==='post'){
 assert(typeof b.title==='string'&&typeof b.body==='string'&&b.title.trim()&&b.body.trim()&&b.title.length<=70&&b.body.length<=1500,'제목과 내용을 입력하세요.');
 if(b.id)assert(posts.some(p=>p.id===b.id),'이미 삭제되었습니다.');
 data.posts=[{id:b.id||random(),title:b.title.trim(),body:b.body.trim(),date:today()},...posts.filter(p=>p.id!==b.id)]
 }else if(op==='delete'){data.posts=posts.filter(p=>p.id!==b.id)}
 else if(op==='enter'){let x=tickets.find(x=>x.id===b.id);assert(x&&!x.cancel&&!x.used&&!closed.includes(x.d)&&x.d>=today(),'유효하지 않거나 휴장·만료·사용된 입장권입니다.',409);x.used=true}
 else assert(false)
 }
 if(hosted){
 try{await put('park-v1.json',JSON.stringify(data),{access:'private',addRandomSuffix:false,allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{}),contentType:'application/json'})}
 catch{assert(false,'자료가 변경되었거나 저장에 실패했습니다. 다시 확인하세요.',409)}
 }else try{fs.writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600});fs.renameSync(file+'.tmp',file)}catch(e){console.error(e);process.exit(1)}
 send({ok:true})
}
async function route(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY');res.setHeader('X-Content-Type-Options','nosniff');
 try{
 if(req.method==='GET'&&['/icon192.png','/icon512.png','/manifest.webmanifest','/sw.js'].includes(req.url)){
 res.setHeader('Content-Type',req.url.endsWith('png')?'image/png':req.url.endsWith('js')?'application/javascript':'application/manifest+json');
 return res.end(fs.readFileSync(__dirname+'/public'+req.url))}
 if(req.method==='GET'&&['/','/index.html'].includes(req.url)){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(fs.readFileSync('index.html','utf8').replace('window.connected=false','window.connected=true'))}
 assert(req.method==='POST'&&req.url.startsWith('/api/')&&req.headers['content-type']==='application/json','허용되지 않은 요청입니다.',403);
 if(req.headers.origin)assert(new URL(req.headers.origin).host===req.headers.host||new URL(req.headers.origin).hostname===process.env.CODEX_PREVIEW_HOST,'출처 오류',403);
 if(req.body){return await handler(req,res,typeof req.body==='string'?JSON.parse(req.body):req.body)}let s='';req.setEncoding('utf8');for await(let chunk of req){s+=chunk;assert(s.length<12000)}
 await handler(req,res,JSON.parse(s))
 }catch(e){res.writeHead(e.status||400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.msg||'요청 처리 실패'}))}
}
module.exports=route;
if(require.main===module)http.createServer(route).listen(port,process.env.HOST||'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
