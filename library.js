'use strict';
const shelf=by('shelf'),work=by('work'),files=by('files'),query=by('libq');
let listing=[],filterIndex=0,busy=false;
by('network').checked=autoOnline;
by('network').onchange=()=>{pref.checked=by('network').checked;pref.onchange()};
by('privacy').onclick=()=>modal('本机文库与翻译','<p>论文和笔记保存在此浏览器中，其他设备无法自动同步。清理站点数据或更换浏览器之前，请在文献旁点「备份」，再将得到的 .folio.json 导入新文库。</p><p>PDF 在浏览器本地解析。启用联网划译时，本地词典未收录的选文会发送给 Google 翻译。点击「翻译本段」会将该段文字发送给同一服务。可在文库底部关闭联网划译。</p><p>迁移旧精读页时，请在原页导出带笔记的完整 HTML，再将其导入这里。网站只解析数据，不执行文件中的脚本。</p>');
function stateFor(id){return JSON.parse(localStorage.getItem(bookKey(id))||'null')||structuredClone(init)}
function renderShelf(){
 let items=by('items');items.replaceChildren();by('num').textContent=listing.length;shelf.classList.toggle('populated',!!listing.length);
 for(let item of listing){
 let s=stateFor(item.id),notes=s.marks.filter(x=>x.note).length,finished=s.read.length===item.n;
 if(!item.name.toLowerCase().includes(query.value.trim().toLowerCase())||![true,!!s.opened&&!finished,finished,notes>0][filterIndex])continue;
 let el=document.createElement('div');el.className='row';
 el.innerHTML='<button class="paper">'+(item.thumb?'<img alt="">':'<span class="fileicon">'+esc(item.kind)+'</span>')+'<span><b>'+esc(item.name)+'</b><small>'+item.n+' 页　·　'+(finished?'已读完':s.opened?'读到第 '+s.p+' 页':'未开始')+'　·　'+notes+' 条批注　·　'+s.vocab.length+' 个生词</small></span></button><div><small>已读 '+s.read.length+' / '+item.n+'</small><progress value="'+s.read.length+'" max="'+item.n+'"></progress></div><div class="actions"><button>备份</button><button>移除</button></div>';
 if(item.thumb)el.querySelector('img').src=item.thumb;
 el.querySelector('.paper').onclick=()=>readBook(item.id);
 let [backup,remove]=el.querySelectorAll('.actions button');backup.onclick=async()=>download(JSON.stringify({folio:1,paper:await storage('get',item.id),state:stateFor(item.id)}),'application/json',item.name+'.folio.json');
 remove.onclick=async()=>{if(!confirm('从本机移除《'+item.name+'》和对应笔记？建议先点「备份」。'))return;let req=indexedDB.open('folio-reader-library',1);req.onsuccess=()=>{let db=req.result,tx=db.transaction(['index','books'],'readwrite');for(let k of ['index','books'])tx.objectStore(k).delete(item.id);tx.oncomplete=()=>{localStorage.removeItem(bookKey(item.id));db.close();showShelf()};tx.onabort=()=>toast('移除失败')}};
 items.append(el)}
 if(!items.children.length)items.innerHTML='<div class="noresults">'+(listing.length?'没有匹配的文献':'导入后，文献和阅读进度会显示在这里。')+'</div>'
}
query.oninput=renderShelf;
all('#filter button').forEach((b,i)=>b.onclick=()=>{filterIndex=i;all('#filter button').forEach(x=>x.classList.toggle('on',x===b));renderShelf()});
async function showShelf(){
 if(activeBook){save();activeBook=null;key=''}hide();closeD();clearTimeout(saveTimer);body.classList.add('shelving');by('network').checked=autoOnline;document.title='Folio · 我的文库';scrollTo(0,0);
 try{listing=await storage('list');listing.sort((a,b)=>(stateFor(b.id).opened||b.created)-(stateFor(a.id).opened||a.created));renderShelf()}catch{work.textContent='无法访问本机文库，请允许浏览器存储数据。'}
}
async function readBook(id,push=true){
 let b=await storage('get',id);if(!b){await showShelf();return}
 if(push)history.pushState(null,'','#read/'+id);
 body.classList.remove('shelving');body.classList.toggle('closed',innerWidth<=850);openBook(b);S.opened=Date.now();save()
}
by('library').onclick=()=>{history.replaceState(null,'',location.pathname);showShelf()};
function route(){let id=location.hash.match(/^#read\/([a-z0-9]+)$/)?.[1];if(id)readBook(id,false);else showShelf()}
window.onpopstate=route;
function addTranslation(el,r){
 let b=document.createElement('button');b.className='trans';b.textContent='翻译本段';b.title='将本段发送给 Google 翻译';el.querySelector('.tools').prepend(b);
 if(val(r,'zh')||!val(r,'en')){b.remove();return}
 b.onclick=async()=>{if(!autoOnline)return toast('请先在目录中开启联网划译');const id=key,t=val(r,'en');b.disabled=true;b.textContent='翻译中…';
 try{let result=await requestTranslation(t);if(key!==id||t!==val(r,'en')||val(r,'zh'))return;S.edits[r.id]??={};S.edits[r.id].zh=result;save();if(el.isConnected)showRow(r);refreshPanel()}catch{toast('翻译服务暂不可用，请稍后再试')}finally{b.disabled=false;b.textContent='翻译本段'}}
}
function validateBook(b,state){
 if(!Array.isArray(b.D)||!b.D.length||!Array.isArray(b.titles)||!b.titles.length||!b.titles.every(t=>typeof t==='string')||!Array.isArray(b.pages)||typeof b.name!=='string')throw Error('无法识别文献');
 const validImage=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,/i.test(s);
 if(!b.pages.every(validImage)||!Object.values(b.images||{}).every(validImage))throw Error('不支持外部图片');
 let ids=new Set();for(let r of b.D){if(!/^[SP]\d+$/.test(r.id)||ids.has(r.id)||!Number.isInteger(r.p)||r.p<1||r.p>b.titles.length||![r.title,r.key,r.en,r.zh,r.note,r.img].every(t=>typeof t==='string')||(r.img&&!validImage(b.images[r.img])))throw Error('段落格式不兼容');ids.add(r.id)}
 let s={...structuredClone(init),...state};delete s.draft;
 if(!Number.isInteger(s.p)||s.p<1||s.p>b.titles.length||!Array.isArray(s.read)||!Array.isArray(s.vocab)||!Array.isArray(s.marks)||!s.marks.every(m=>ids.has(m.id)&&/^[a-z0-9]+$/i.test(m.uid)&&Number.isInteger(m.color)&&['zh','en','note'].includes(m.f)&&typeof m.quote==='string'&&typeof m.note==='string'&&Number.isInteger(m.a)&&Number.isInteger(m.b))||!Object.entries(s.edits).every(([id,o])=>ids.has(id)&&Object.entries(o).every(([k,t])=>['en','zh','note'].includes(k)&&typeof t==='string')))throw Error('阅读记录格式不兼容');
 if(!ids.has(s.anchor))s.anchor='';s.vocab=s.vocab.filter(v=>typeof v.word==='string'&&typeof v.meaning==='string').map(v=>({word:v.word,meaning:v.meaning,id:ids.has(v.id)?v.id:null}));s.size=Math.min(26,Math.max(13,Number(s.size)||17));b.thumb=validImage(b.thumb)?b.thumb:null;b.gloss={};return s
}
async function restore(f){
 let raw=await f.text(),paper,state;
 if(/\.html$/i.test(f.name)){
 function payload(id){let tag='<script id="'+id+'" type="application/json">',start=raw.indexOf(tag);if(start<0)throw Error('请使用旧版精读导出的完整 HTML');let i=start+tag.length;return JSON.parse(raw.slice(i,raw.indexOf('</script>',i)))}
 let [D,images,pages,,meta]=payload('dataset');state=payload('backup')||{};paper={name:meta?.name||f.name.slice(0,-5),D,images,pages,titles:meta?.titles||pages.map((_,i)=>D.find(r=>r.p===i+1)?.title||'第 '+(i+1)+' 页')}
 }else{let data=JSON.parse(raw);if(data.folio!==1)throw Error('阅读记录 JSON 请在对应文章的「保存与导出」中导入');paper=data.paper;state=data.state}
 state=validateBook(paper,state);paper.id=uid();paper.kind='Folio';paper.created=Date.now();localStorage.setItem(bookKey(paper.id),JSON.stringify(state));await storage('put',paper);return paper
}
async function ingest(input){
 if(busy||!input.length)return;busy=true;let problems=[],added=[];
 try{for(let f of input){work.textContent='正在导入 '+f.name;try{let b=await (/\.(html|json)$/i.test(f.name)?restore(f):importBook(f,work));added.push(b)}catch(e){problems.push(f.name+' · '+e.message)}}
 query.value='';by('filter').firstElementChild.click();await showShelf();work.textContent=problems.join('\n');if(added.length===1&&!problems.length)await readBook(added[0].id)
 }finally{files.value='';busy=false}
}
by('add').onclick=by('choose').onclick=()=>files.click();files.onchange=()=>ingest(Array.from(files.files));
document.addEventListener('dragover',e=>{e.preventDefault();if(body.classList.contains('shelving'))shelf.classList.add('over')});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)shelf.classList.remove('over')});document.addEventListener('drop',e=>{e.preventDefault();shelf.classList.remove('over');if(body.classList.contains('shelving'))ingest([...e.dataTransfer.files])});
by('demo').onclick=async()=>{
 let D=[['阅读示例 · 从摘要开始','How to read a research paper','如何阅读一篇研究论文','选中英文中的 research paper 查看译文，或选中下段的 Abstract 体验本地词典。'],['先找研究问题','Abstract. A useful first pass identifies the problem, the proposed method, and the evidence for its benefits.','读摘要时，先找出作者研究的问题、提出的方法，以及用来支持结论的证据。','试着选中一句话并添加批注。右侧会显示你的笔记，点击页码可以回到原段。'],['读懂实验结果','Evaluation. When two systems differ in performance, check which variables were held constant and which metrics were measured.','比较两个系统的性能时，先看实验控制了哪些变量，再看作者用什么指标衡量结果。','遇到不熟悉的词可以点击划词浮窗的「详情」，加入生词本。']].map(([title,en,zh,note],i)=>({id:'P'+i,title,en,zh,note,key:'demo',img:'',p:i<2?1:2}));
 let b={id:uid(),name:'如何阅读一篇研究论文',kind:'示例',created:Date.now(),D,titles:['摘要与研究问题','实验与证据'],images:{},pages:[],gloss:{}};await storage('put',b);await readBook(b.id)
};
route()
