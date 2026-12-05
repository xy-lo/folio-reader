
let $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q)),by=id=>document.getElementById(id),D=[],images={},pages=[],gloss={},titles=[],key="",N=0;
const icons={menu:'M3 5h18M3 12h18M3 19h18',find:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',note:'M3 3h18v13l-5 5H3zM16 21v-5h5M7 8h10M7 12h6',save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',pic:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M16 8h1v1h-1z',doc:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h8',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',close:'M5 5l14 14M5 19 19 5',edit:'M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3h.1',add:'M3 4h18v13H9l-5 4v-4H3zM12 7v7M8.5 10.5h7'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';all('[data-i]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.i)));
const init={version:1,p:1,size:17,read:[],marks:[],edits:{},hide:false,anchor:'',vocab:[]};let S=structuredClone(init),sel=null,timer,saveTimer,zoom=1,mode=0;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'), rec=id=>D.find(r=>r.id===id),val=(r,f)=>S.edits[r.id]?.[f]??r[f],dlg=$('dialog'),content=by('content');
function save(){if(!key)return;try{localStorage.setItem(key,JSON.stringify(S));by('status').textContent='✓ 已存至本机'}catch{by('status').textContent='请导出备份'}by('count').textContent=(S.marks.length+Object.keys(S.edits).length)||''}
function toast(s){by('toast').textContent=s;by('toast').style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>by('toast').style.opacity=0,2200)}
function modal(title,html,wide=false){$('dialog h3').textContent=title;by('zoom').innerHTML='';content.innerHTML=html;dlg.classList.toggle('wide',wide);if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
function closeD(){dlg.close()}by('close').onclick=closeD;dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)closeD()};
function zoomImage(src,title){modal(title,'<img id="large" alt="原文放大图">',true);by('large').src=src;zoom=100;by('zoom').innerHTML='<button id="out">−</button><button id="norm">100%</button><button id="in">+</button>';function z(v){zoom=Math.max(50,Math.min(350,v));by('large').style.width=zoom+'%';by('norm').textContent=zoom+'%'}by('out').onclick=()=>z(zoom-25);by('in').onclick=()=>z(zoom+25);by('norm').onclick=()=>z(100);z(100)}
function painted(r,f){let s=val(r,f),marks=S.marks.filter(m=>m.id===r.id&&m.f===f&&m.b>m.a&&s.slice(m.a,m.b)===m.quote),idx=[...new Set([0,s.length,...marks.flatMap(m=>[m.a,m.b])])].sort((a,b)=>a-b);return idx.slice(1).map((b,i)=>{let a=idx[i],m=marks.filter(m=>m.a<=a&&m.b>=b).pop(),t=esc(s.slice(a,b));return m?'<mark class="c'+m.color+'" data-uid="'+m.uid+'" title="点击查看或编辑">'+t+'</mark>':t}).join('')}
function showRow(r){let el=by(r.id),memo=S.marks.filter(m=>m.id===r.id&&m.note),edit=S.edits[r.id];el.className='entry '+(r.img?'fig ':'')+(r.id==='S001'?'cover ':'')+(r.key.startsWith('ref')?'ref':'');el.innerHTML='<div class="line"><span class="index">'+r.id.slice(1)+'</span><b>'+esc(r.title)+'</b><div class="tools"><button data-action="edit" title="修改本段">'+icon('edit')+(edit?' 已修改':' 编辑')+'</button><button data-action="note" title="添加段落批注">'+icon('add')+' 批注</button></div></div><div class="pair"><div class="cell">'+(r.img?'<img class="art" alt="'+esc(r.title)+'" title="点击放大" tabindex="0">':'')+'<div class="copy en" lang="en" data-f="en">'+painted(r,'en')+'</div></div><div class="cell"><div class="copy zh" data-f="zh">'+painted(r,'zh')+'</div>'+(val(r,'note')?'<div class="exbox"><b>读懂这一段</b><div class="ex" data-f="note">'+painted(r,'note')+'</div></div>':'')+'</div></div>';
if(r.img){let a=el.querySelector('img');a.src=images[r.img];a.onclick=()=>zoomImage(a.src,r.title);a.onkeydown=e=>{if(e.key==='Enter')a.click()}}

if(!r.img) addTranslation(el,r);el.querySelector('[data-action="edit"]').onclick=()=>editRow(r);el.querySelector('[data-action="note"]').onclick=()=>memoEdit({id:r.id,f:'zh',quote:'',a:0,b:0,color:0});
el.querySelectorAll('[data-uid]').forEach(a=>a.onclick=()=>{if(getSelection().isCollapsed)memoEdit(S.marks.find(m=>m.uid===a.dataset.uid))})}

function sync(){by('page').value=S.p;by('loc').textContent=titles[S.p-1];by('prev').disabled=by('back').disabled=S.p===1;by('next').disabled=S.p===N;by('read').classList.toggle('on',S.read.includes(S.p));by('read').textContent=S.read.includes(S.p)?'✓ 已读':'标为已读';by('finish').textContent=S.p===N?'完成本页':'读完本页，继续 →';by('done').textContent=S.read.length+' / '+N;$('.track i').style.width=S.read.length/N*100+'%';document.body.style.setProperty('--size',S.size+'px');document.body.classList.toggle('noex',S.hide);by('explain').classList.toggle('on',!S.hide);$('nav').innerHTML=titles.map((t,i)=>'<button class="'+(S.p===i+1?'on':'')+'" data-p="'+(i+1)+'"><small>'+String(i+1).padStart(2,'0')+'</small><span>'+esc(t)+'</span>'+(S.read.includes(i+1)?'✓':'')+'</button>').join('');let active=$('nav .on'),rail=$('.rail');if(active.offsetTop<rail.scrollTop||active.offsetTop>rail.scrollTop+rail.clientHeight-45)rail.scrollTop=active.offsetTop-rail.clientHeight/2;save();refreshPanel()}
function goto(p,id=''){closeD();hide();if(innerWidth<=850)document.body.classList.add("closed");S.p=Math.min(N,Math.max(1,p));S.anchor=id;let a=D.filter(r=>r.p===S.p);by('paper').innerHTML=a.map(r=>'<article id="'+r.id+'"></article>').join('');a.forEach(showRow);if(innerWidth<=1050)document.body.classList.add('off');sync();scrollTo(0,0);if(id&&by(id)&&id!==a[0]?.id){by(id).scrollIntoView();by(id).classList.add('flash')}}
by('page').innerHTML=titles.map((_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' / '+N+' 页</option>').join('');by('page').onchange=e=>goto(+e.target.value);$('nav').onclick=e=>{let a=e.target.closest('button');if(a)goto(+a.dataset.p)};by('menu').onclick=()=>document.body.classList.toggle('off');by('next').onclick=()=>goto(S.p+1);by('back').onclick=by('prev').onclick=()=>goto(S.p-1);by('read').onclick=()=>{S.read=S.read.includes(S.p)?S.read.filter(x=>x!==S.p):[...S.read,S.p];sync()};by('finish').onclick=()=>{if(!S.read.includes(S.p))S.read.push(S.p);if(S.p<N)goto(S.p+1);else{sync();toast('已读 '+S.read.length+' / '+N+' 页')}};by('top').onclick=()=>scrollTo(0,0);by('fac').onclick=()=>zoomImage(pages[S.p-1],'原版 PDF · 第 '+S.p+' 页');by('explain').onclick=()=>{S.hide=!S.hide;sync()};by('plus').onclick=()=>{S.size=Math.min(26,S.size+1);sync()};by('minus').onclick=()=>{S.size=Math.max(13,S.size-1);sync()};by('mode').onclick=()=>{mode=(mode+1)%3;document.body.classList.toggle('zhonly',mode===1);document.body.classList.toggle('enonly',mode===2);by('mode').textContent=['双语','中文','英文'][mode]};
function hide(){by('bubble').style.display='none';sel=null;clearTimeout(delay)}
function pick(){if(dragging||dlg.open)return;let s=getSelection();if(s.isCollapsed||!s.rangeCount)return hide();let r=s.getRangeAt(0),e=r.startContainer.parentElement?.closest('[data-f]');if(!e||!e.contains(r.endContainer)){hide();return}let pre=document.createRange();pre.selectNodeContents(e);pre.setEnd(r.startContainer,r.startOffset);let a=pre.toString().length,id=e.closest('article').id,f=e.dataset.f;sel={id,f,a,b:a+r.toString().length,quote:r.toString(),color:0};let rect=r.getBoundingClientRect(),b=by('bubble');quick(sel.quote);b.style.display='flex';b.style.left=Math.max(6,Math.min(innerWidth-b.offsetWidth-6,rect.left+rect.width/2-b.offsetWidth/2))+'px';b.style.top=(rect.top>b.offsetHeight+105?rect.top-b.offsetHeight-7:Math.min(innerHeight-b.offsetHeight-5,rect.bottom+9))+'px'}
by('paper').addEventListener('pointerup',()=>setTimeout(pick,25));document.addEventListener('selectionchange',()=>{if(!dragging&&!dlg.open&&!getSelection().isCollapsed&&!document.body.classList.contains('typing')){clearTimeout(window.pickTimer);window.pickTimer=setTimeout(pick,220)}});by('bubble').onpointerdown=e=>e.preventDefault();document.addEventListener('pointerdown',e=>{if(!e.target.closest('#bubble'))hide()});window.addEventListener('scroll',()=>{hide();clearTimeout(saveTimer);saveTimer=setTimeout(()=>{if(body.classList.contains('shelving'))return;let v=all('#paper article').find(e=>e.getBoundingClientRect().bottom>135);if(v){S.anchor=v.id;save()}},280)},{passive:true});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function update(r){hide();getSelection().removeAllRanges();showRow(r);save();refreshPanel()}
function apply(color){if(!sel)return;let m={...sel},r=rec(m.id),out=[];for(let x of S.marks){if(x.id!==m.id||x.f!==m.f||x.a>=m.b||x.b<=m.a){out.push(x);continue}if(x.note){out.push({...x,color:color<0?4:color});continue}if(x.a<m.a)out.push({...x,b:m.a,quote:x.quote.slice(0,m.a-x.a)});if(x.b>m.b)out.push({...x,uid:uid(),a:m.b,quote:x.quote.slice(m.b-x.a)})}if(color>=0)out.push({...m,uid:uid(),color,note:''});S.marks=out;update(r)}
all('.sw').forEach((b,i)=>b.onclick=()=>apply(i));by('erase').onclick=()=>apply(-1);by('comment').onclick=()=>{if(sel)memoEdit({...sel})};
function editRow(r){modal('编辑本段 · '+r.title,'<p class="quiet">修改只保存在阅读副本里。原始 PDF 不变。修改已标记的文字后，旧摘录会保留在笔记中。</p><div class="tag"><select id="field"><option value="zh">中文翻译</option><option value="en">英文副本</option><option value="note">关键解读</option></select><div class="space"></div><button id="restore">恢复本栏原文</button></div><textarea id="edit" style="height:36vh"></textarea><div class="tag"><div class="space"></div><button id="cancel">取消</button><button class="mainbtn" id="keep">保存修改</button></div>');let f='zh',a=by('edit'),vals={};for(let t of ['zh','en','note'])vals[t]=val(r,t);a.value=vals[f];by('field').onchange=e=>{vals[f]=a.value;f=e.target.value;a.value=vals[f]};by('restore').onclick=()=>a.value=r[f];by('cancel').onclick=closeD;by('keep').onclick=()=>{vals[f]=a.value;let edits={};for(let k in vals){let t=vals[k],old=val(r,k);if(t!==r[k])edits[k]=t;if(t!==old)for(let m of S.marks.filter(x=>x.id===r.id&&x.f===k&&x.quote)){let i=0;while(i<old.length&&i<t.length&&old[i]===t[i])i++;let pos=m.a;if(m.b>i){let shift=t.length-old.length;pos=t.slice(m.a+shift,m.b+shift)===m.quote?m.a+shift:t.indexOf(m.quote);if(pos!==m.a+shift&&pos!==t.lastIndexOf(m.quote))pos=-1}m.a=pos;m.b=pos<0?-1:pos+m.quote.length}}if(Object.keys(edits).length)S.edits[r.id]=edits;else delete S.edits[r.id];closeD();update(r);toast('已保存修改')}};
function hit(r,extra=''){return '<button class="hit" data-go="'+r.id+'"><small>第 '+r.p+' 页　'+r.id+'</small><b>'+esc(r.title)+'</b>'+esc(extra)+'</button>'}
content.addEventListener('click',e=>{let b=e.target.closest('[data-go]');if(b){let r=rec(b.dataset.go);goto(r.p,r.id)}});
by('search').onclick=()=>{modal('搜索英文、译文与解读','<input type="search" id="query" placeholder="输入标题、原文、翻译或解读中的关键词"><div id="hits"></div>');let q=by('query');q.focus();q.oninput=()=>{let t=q.value.trim().toLowerCase();by('hits').innerHTML=!t?'':D.map(r=>{let s=[r.title,val(r,'zh'),val(r,'en'),val(r,'note')].join(' '),i=s.toLowerCase().indexOf(t);return i<0?'':hit(r,s.slice(Math.max(0,i-25),i+75))}).join('')||'<p>没有找到匹配内容。</p>'}};
by('figlist').onclick=()=>modal('图表与公式',D.filter(r=>r.img).map(r=>hit(r)).join(''));by('book').onclick=()=>modal('随手查术语',Object.entries(gloss).map(([k,v])=>'<div class="hit"><b>'+k+'</b>'+v+'</div>').join(''));
function download(data,type,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
const lex=Object.create(null),refMap={},pad=by('pad'),body=document.body,home=null;
for(let [term,brief] of Object.entries({'abstract':'摘要','introduction':'引言','evaluation':'评估','conclusion':'结论','inference':'推理','architecture':'体系结构','throughput':'吞吐量','latency':'延迟','memory bandwidth':'内存带宽','transformer':'Transformer 模型','dataset':'数据集','attention':'注意力','cache':'缓存','mapping':'映射','workload':'工作负载','performance':'性能','baseline':'基线','related work':'相关工作','methodology':'研究方法','ablation study':'消融实验','limitation':'局限性','experiment':'实验','implementation':'实现','scalability':'可扩展性','optimization':'优化','hardware':'硬件','software':'软件'}))lex[term]={term,brief};
let activeBook=home,tab='memo',lookup='',source=null,editing=null;
function panel(t){tab=t;editing=null;body.classList.remove('closed');if(innerWidth<=1050)body.classList.add('off');refreshPanel();pad.scrollTop=0}
function empty(i,t,s){return '<div class="empty">'+icon(i)+'<b>'+t+'</b>'+s+'</div>'}
function refreshPanel(){
 S.vocab??=[];all('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
 if(editing)return;
 if(tab==='dict'){dictionary();return}
 if(tab==='words'){
 pad.innerHTML='<small>已收藏 '+S.vocab.length+' 个词条</small>'+ (S.vocab.map((v,i)=>'<div class="piece"><button data-word="'+i+'"><b>'+esc(v.word)+'</b></button><p>'+esc(v.meaning)+'</p>'+(rec(v.id)?'<button data-jump="'+v.id+'">回到第 '+rec(v.id).p+' 页 ↗</button>':'')+'<button data-remove="'+i+'">移除</button></div>').join('')||empty('book','还没有收藏的词','选中文字自动显示译文，点「详情」可加入生词本。'));return}
 const memo=tab==='memo',list=S.marks.filter(m=>memo?m.note:m.quote&&m.color!==4).reverse().sort((a,b)=>(rec(b.id)?.p===S.p)-(rec(a.id)?.p===S.p));
 pad.innerHTML=(S.draft&&memo?'<button id="draft" class="on">继续编辑未保存的批注 →</button><br>':'')+'<small>全篇 '+list.length+' 条'+(memo?'批注':'高亮')+'　·　本页优先</small>'+list.map(m=>'<div class="piece"><button data-jump="'+m.id+'">第 '+rec(m.id).p+' 页 · '+esc(rec(m.id).title)+' ↗</button>'+(m.quote?'<blockquote>'+esc(m.quote)+'</blockquote>':'')+(m.a<0?'<small>保留的摘录 · 未定位到原句</small>':'')+'<p>'+esc(m.note)+'</p><button data-change="'+m.uid+'">'+(m.note?'编辑批注':'添加批注')+'</button></div>').join('')+(list.length?'':memo?empty('note','在这里写下你的理解','选中原文或译文，点击「批注」。也可以点段落右上角的「批注」，记录对整段的想法。'):empty('edit','标记值得回看的内容','选中文字，再从浮动工具栏中选择高亮颜色。'))+(memo&&Object.keys(S.edits).length?'<hr><b>修改过的段落</b>'+Object.keys(S.edits).map(id=>'<div><button data-jump="'+id+'">'+esc(rec(id).title)+'</button></div>').join(''):'');
}
pad.onclick=e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.jump){let r=rec(d.jump);goto(r.p,r.id);by(r.id).scrollIntoView()}if(d.change)memoEdit(S.marks.find(m=>m.uid===d.change));if(b.id==='draft')memoEdit(S.draft,true);if(d.word){lookup=S.vocab[d.word].word;source=null;panel('dict')}if(d.remove&&confirm('从生词本中移除这个词条？')){S.vocab.splice(+d.remove,1);save();refreshPanel()}};
function memoEdit(m,resume=false){
 if(!m)return;if(!resume&&S.draft&&!confirm('还有一条批注草稿。要放弃草稿并开始编辑这条批注吗？')){panel('memo');return}
 if(!resume)delete S.draft;
 hide();getSelection().removeAllRanges();panel('memo');editing={...m};let r=rec(m.id);
 pad.innerHTML='<small>第 '+r.p+' 页 · '+esc(r.title)+'</small><h4>'+(m.uid?'编辑批注':'添加批注')+'</h4><blockquote>'+esc(m.quote||'整段批注')+'</blockquote><textarea id="memo" placeholder="写下你的理解或疑问…"></textarea><div class="tag"><button class="mainbtn" id="ok">保存批注</button><button id="cancelNote">取消</button><div class="space"></div>'+(m.uid?'<button id="del">删除标记</button>':'')+'</div>';
 let a=by('memo');a.value=m.note||'';a.oninput=()=>{S.draft={...m,note:a.value};save()};a.focus({preventScroll:true});a.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter')by('ok').click()};
 function finish(){delete S.draft;editing=null;if(by(r.id))showRow(r);save();panel('memo')}
 by('cancelNote').onclick=finish;
 if(m.uid)by('del').onclick=()=>{if(confirm('确认删除这条标记及其批注？')){S.marks=S.marks.filter(x=>x.uid!==m.uid);finish()}};
 by('ok').onclick=()=>{let note=a.value.trim();if(!note)return toast('请填写批注');let x=S.marks.find(x=>x.uid===m.uid);if(x)x.note=note;else S.marks.push({...m,uid:uid(),note});finish();toast('批注已保存')};
}
all('[data-tab]').forEach(b=>b.onclick=()=>panel(b.dataset.tab));by('shut').onclick=()=>body.classList.add('closed');by('notes').onclick=()=>panel('memo');
const norm=s=>s.trim().toLowerCase().replace(/[‐‑–—]/g,'-').replace(/\s+/g,' ').replace(/^[^\w\u4e00-\u9fff]+|[^\w\u4e00-\u9fff]+$/g,'');
for(let [k,v] of Object.entries(gloss))lex[norm(k)]??={term:k,brief:v};
function findTerm(s){let k=norm(s);return lex[k]?.brief?lex[k]:lex[k.replace(/s$/,'')]?.brief?lex[k.replace(/s$/,'')]:null}
const translations=new Map(),pending=new Map();
let delay,dragging=false,autoOnline=true;
try{autoOnline=localStorage.getItem('folio-auto-online')!=='off'}catch{}
const pref=by('autoOnline');pref.checked=autoOnline;
pref.onchange=()=>{autoOnline=pref.checked;try{localStorage.setItem('folio-auto-online',autoOnline?'on':'off')}catch{}hide()};
document.addEventListener('pointerdown',e=>{dragging=!!e.target.closest('#paper');clearTimeout(window.pickTimer)},true);
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,()=>dragging=false,true);
function known(w){return findTerm(w)?.brief||S.vocab?.find(v=>norm(v.word)===norm(w))?.meaning||translations.get(w)||''}
function requestTranslation(w){
 if(pending.has(w))return pending.get(w);
 let lang=/[\u4e00-\u9fff]/.test(w)?'en':'zh-CN';
 let promise=fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+lang+'&dt=t&q='+encodeURIComponent(w),{signal:AbortSignal.timeout(9000),referrerPolicy:'no-referrer',credentials:'omit'}).then(async r=>{if(!r.ok)throw Error();let t=(await r.json())[0].map(a=>a[0]).join('').trim();if(!t)throw Error();if(translations.size>=300)translations.delete(translations.keys().next().value);translations.set(w,t);return t}).finally(()=>pending.delete(w));pending.set(w,promise);return promise
}
function quick(t){
 clearTimeout(delay);let w=t.trim(),m=by('meaning'),local=known(w),current=sel;
 m.textContent=local||'';
 if(local||!/[a-zA-Z\u4e00-\u9fff]/.test(w))return;
 if(w.length>1800){m.textContent='选文过长，请分段划译。';return}
 if(!autoOnline){m.textContent='本地未收录，联网划译已关闭。';return}
 m.textContent='正在翻译…';
 delay=setTimeout(async()=>{
 if(sel!==current||dragging||!autoOnline||getSelection().isCollapsed)return;
 let result;try{result=await requestTranslation(w)}catch{result='暂时无法联网翻译，可在「详情」查看段落译文。'}
 if(sel!==current)return;m.textContent=result;
 let b=by('bubble'),r=getSelection().rangeCount&&getSelection().getRangeAt(0).getBoundingClientRect();if(r)b.style.top=Math.max(5,r.top>b.offsetHeight+105?r.top-b.offsetHeight-7:Math.min(innerHeight-b.offsetHeight-5,r.bottom+9))+'px';
 },280)
}

by('translate').onclick=()=>{if(!sel)return;lookup=sel.quote.trim();source=sel.id;hide();panel('dict')};
by('book').onclick=()=>{lookup='';source=null;panel('dict')};
function dictionary(){
 pad.innerHTML='<input id="wordq" type="search" placeholder="输入单词或短语查译"><div id="result"></div>';let q=by('wordq');q.value=lookup;
 function draw(){let w=lookup=q.value.trim(),o=findTerm(w),box=by('result'),meaning=known(w);
 box.innerHTML=(w?'<h4>'+esc(w)+'</h4><p id="meaningText">'+esc(meaning||'本地词典未收录，可查看下方对应译文或在线翻译。')+'</p><p class="quiet">'+esc(o?.detail||'')+'</p><button class="mainbtn" id="star" '+(!meaning?'hidden':'')+'>加入生词本</button> <button id="online" class="on">在线翻译 ↗</button><p class="quiet">联网划译仅向 Google 翻译发送选中文字。可在左侧目录关闭。</p>'+(rec(source)&&val(rec(source),'zh')?'<div class="piece"><small>所在段落的中文译文</small><p>'+esc(val(rec(source),'zh'))+'</p></div>':''):'<p class="quiet">划词即可查询。内置术语可离线使用。</p>')+'<div id="related"></div>';
 let terms=Object.entries(lex).filter(([k,v])=>!w||k.includes(norm(w))||v.brief.includes(w)).filter(([k])=>!w||k!==norm(w));by('related').innerHTML=terms.map(([k,v])=>'<div class="piece"><button data-term="'+esc(k)+'"><b>'+esc(v.term)+'</b></button><p>'+esc(v.brief)+'</p></div>').join('');
 all('[data-term]').forEach(b=>b.onclick=()=>{q.value=b.dataset.term;source=null;draw();pad.scrollTop=0});
 if(!w)return;let star=by('star'),txt=by('meaningText'),online=by('online');star.onclick=()=>{if(!S.vocab.some(v=>norm(v.word)===norm(w)&&v.meaning===meaning))S.vocab.unshift({word:w,meaning,id:source});save();star.textContent='✓ 已收藏'};
 online.onclick=async()=>{if(w.length>1800)return toast('请选择 1800 字符以内的文字');online.disabled=true;online.textContent='翻译中…';let lang=/[\u4e00-\u9fa5]/.test(w)?'en':'zh-CN';
 try{let t=await requestTranslation(w);meaning=t;txt.textContent=t;star.hidden=false;star.textContent='加入生词本'}
 catch{online.insertAdjacentHTML('afterend','<p><a target="_blank" rel="noopener noreferrer" href="https://translate.google.com/?sl=auto&tl='+lang+'&text='+encodeURIComponent(w)+'">连接失败，在 Google 翻译中打开 ↗</a></p>')}finally{online.disabled=false;online.textContent='在线翻译 ↗'}};if(source&&!meaning&&autoOnline&&w.length<=1800)online.onclick();
 }q.oninput=()=>{source=null;draw()};draw()
}
function view(i){mode=i;body.classList.toggle('zhonly',i===1);body.classList.toggle('enonly',i===2);all('#views button').forEach((b,j)=>b.classList.toggle('on',i===j));by('mode').textContent=['双语','中文','英文'][mode]}
all('#views button').forEach((b,i)=>b.onclick=()=>view(i));by('mode').onclick=()=>view((mode+1)%3);by('theme').onclick=()=>by('theme').classList.toggle('on',body.classList.toggle('warm'));
function merge(v){
 if(v.version!==1||(!Array.isArray(v.marks)&&!Array.isArray(v.notes)))throw Error('无法识别备份');
 if((v.book&&v.book!==activeBook.name))throw Error('请在对应论文中导入');
 let s=structuredClone(S),before=s.marks.length;
 function add(id,f,quote,note,color=0,a=-1,block=''){
 if(!['en','zh','note'].includes(f)||typeof quote!=='string'||typeof note!=='string'||(!quote&&!note))return;
 let page=refMap[block]||1,r=rec(id),candidates=D.filter(x=>x.p===page),field=x=>s.edits[x.id]?.[f]??x[f];
 if(!r&&quote){for(let k of [f,'en','zh','note']){f=k;r=candidates.find(x=>field(x).includes(quote))||D.find(x=>field(x).includes(quote));if(r)break}}
 r||=candidates[0]||D[0];let t=field(r);if(!quote)a=0;else if(!Number.isInteger(a)||a<0||t.slice(a,a+quote.length)!==quote)a=t.indexOf(quote)===t.lastIndexOf(quote)?t.indexOf(quote):-1;
 if(!s.marks.some(x=>x.id===r.id&&x.f===f&&x.a===a&&x.quote===quote&&x.note===note&&(!block||block===x.block)))s.marks.push({block,id:r.id,f,a,b:a<0?-1:a+quote.length,quote,note,uid:uid(),color:[0,1,2,3,4].includes(color)?color:0})}
 for(let [id,o] of Object.entries(v.edits||{}))if(rec(id))for(let [k,t] of Object.entries(o))if(['en','zh','note'].includes(k)&&typeof t==='string'){s.edits[id]??={};if(s.edits[id][k]===undefined)s.edits[id][k]=t;else if(s.edits[id][k]!==t)add(id,k,'','导入的另一版修改\n'+t)}
 for(let m of v.marks||[])add(m.id,m.f,m.quote,m.note,m.color,m.a);
 for(let n of v.notes||[])add(null,'en',String(n.quote||''),String(n.text||''),0,-1,n.blockId);
 for(let [k,h] of Object.entries(v.regions||{})){
 let [f,id]=k.split(':'),temp=document.createElement('template');temp.innerHTML=String(h);for(let m of temp.content.querySelectorAll('mark'))add(null,f==='exp'?'note':f,m.textContent,'',m.className.includes('green')?1:m.className.includes('pink')?2:m.className.includes('blue')?3:0,-1,id)}
 for(let x of v.vocab||[])if(typeof x.word==='string'&&typeof x.meaning==='string'&&!s.vocab.some(y=>x.word===y.word&&x.meaning===y.meaning))s.vocab.push({word:x.word,meaning:x.meaning,id:rec(x.id)?.id});
 s.read=[...new Set([...s.read,...(v.read||[]).filter(n=>Number.isInteger(n)&&n>0&&n<=N)])];
 if(!confirm('将新增 '+(s.marks.length-before)+' 条批注或高亮，并合并生词和已读页。保留现有记录，继续吗？'))return;
 localStorage.setItem(key,JSON.stringify(s));S=s;editing=null;goto(S.p,S.anchor);panel('memo');toast('合并完成')
}

by('export').onclick=()=>{
 modal('保存与导出','<p>当前论文的批注、高亮、生词、修改和进度保存在本浏览器。清理数据、移动文件或换设备前，请为每篇文章单独备份。</p><button id="standalone" class="hit"><b>备份论文与笔记 · Folio</b>包含本篇正文、原页和阅读记录，在文库首页导入此文件即可恢复。</button><button id="md" class="hit"><b>导出读书笔记 · Markdown</b></button><button id="json" class="hit"><b>备份本篇阅读记录 · JSON</b></button><button id="import" class="hit"><b>合并导入 JSON</b>选择本篇阅读记录 JSON，合并批注、高亮和生词。</button><input type="file" accept=".json" hidden id="file"><p id="msg"></p>');
 let name=activeBook.name;
 by('standalone').onclick=()=>download(JSON.stringify({folio:1,paper:activeBook,state:S}),'application/json',name+'.folio.json');
 by('json').onclick=()=>download(JSON.stringify({...S,book:name},null,2),'application/json',name+'-阅读记录.json');
 by('md').onclick=()=>{let s='# '+name+'\n\n';for(let r of D){let m=S.marks.filter(m=>m.id===r.id);if(!m.length&&!S.edits[r.id])continue;s+='## 第 '+r.p+' 页 · '+r.title+'\n\n';for(let x of m)s+=(x.quote?'> '+x.quote+'\n\n':'')+(x.note||'')+'\n\n';for(let k in S.edits[r.id])s+='### '+({zh:'译文',en:'英文副本',note:'解读'})[k]+'\n\n'+val(r,k)+'\n\n'}s+='\n## 生词本\n\n'+S.vocab.map(v=>'- '+v.word+'　'+v.meaning).join('\n');download(s,'text/markdown;charset=utf-8',name+'-读书笔记.md')};
 by('import').onclick=()=>by('file').click();by('file').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{merge(JSON.parse(await f.text()))}catch(err){by('msg').textContent='未导入，'+err.message}e.target.value=''}
};
const bookKey=id=>'folio-paper-v1-'+id;
function storage(op,arg){return new Promise((resolve,reject)=>{let req=indexedDB.open('folio-reader-library',1);req.onupgradeneeded=()=>{for(let t of ['index','books'])req.result.createObjectStore(t,{keyPath:'id'})};req.onerror=()=>reject(req.error);req.onsuccess=()=>{let db=req.result,tx=db.transaction(['index','books'],op==='put'?'readwrite':'readonly'),books=tx.objectStore('books'),index=tx.objectStore('index'),res;if(op==='put'){books.put(arg);index.put({id:arg.id,name:arg.name,n:arg.titles.length,thumb:arg.thumb,kind:arg.kind,created:arg.created})}else res=op==='list'?index.getAll():books.get(arg);tx.oncomplete=()=>{resolve(res?.result);db.close()};tx.onabort=()=>reject(tx.error)}})}
function openBook(book){
 clearTimeout(saveTimer);if(activeBook)save();activeBook=book;({D,images,pages,gloss,titles}=book);N=titles.length;key=bookKey(book.id);S=JSON.parse(localStorage.getItem(key)||'null')||{...init,marks:[],edits:{},read:[],vocab:[]};lookup='';source=null;editing=null;tab='memo';view(0);start()
}
function start(){
 $('.brand b').textContent=document.title=activeBook.name;by('page').innerHTML=titles.map((_,i)=>'<option value="'+(i+1)+'">'+(i+1)+' / '+N+' 页</option>').join('');
 by('figlist').style.display=D.some(r=>r.img)?'':'none';by('fac').hidden=!pages.length;goto(S.p,S.anchor)
}
let pdf;

async function importBook(file,status){
 let b={id:uid(),kind:file.name.split('.').pop().toUpperCase(),created:Date.now(),name:file.name.replace(/\.(pdf|txt|md)$/i,''),titles:[],D:[],images:{},pages:[],gloss:{}};
 function append(p,text){
 let parts=text.trim().split(/\n\s*\n/),chunks=[],t='';for(let part of parts){if(t.length+part.length>800&&t){chunks.push(t);t=''}t+=(t?'\n\n':'')+part;while(t.length>1000){let i=t.lastIndexOf(' ',950);if(i<450)i=950;chunks.push(t.slice(0,i));t=t.slice(i).trim()}}if(t)chunks.push(t);
 b.titles.push('第 '+p+' 页');if(!chunks.length){b.images['scan'+p]=b.pages[p-1];chunks=['此页无可提取文字，请查看原页。']}
 chunks.forEach((s,i)=>b.D.push({id:'P'+(b.D.length+1),p,key:'paper',title:'第 '+p+' 页 · 第 '+(i+1)+' 段',en:s,zh:'',note:'',img:b.images['scan'+p]?'scan'+p:''}))
 }
 if(/\.pdf$/i.test(file.name)){
 if(!pdf){pdf=await import('./vendor/pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.min.mjs',document.baseURI).href}
 let doc=await pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
 try{for(let i=1;i<=doc.numPages;i++){status.textContent='正在读取第 '+i+' / '+doc.numPages+' 页…';let page=await doc.getPage(i),v=page.getViewport({scale:1}),vp=page.getViewport({scale:Math.min(1.8,1650/Math.max(v.width,v.height))}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;b.pages.push(c.toDataURL('image/jpeg',.84));if(i===1){let t=document.createElement('canvas');t.width=110;t.height=110*c.height/c.width;t.getContext('2d').drawImage(c,0,0,t.width,t.height);b.thumb=t.toDataURL('image/jpeg',.7)}
 let text=(await page.getTextContent()).items.map(x=>(x.str||'')+(x.hasEOL?'\n':'')).join('').replace(/-\n(?=[a-z])/g,'').replace(/([.!?])\n/g,'$1\n\n').replace(/([^\n])\n(?!\n)/g,'$1 ');append(i,text);page.cleanup();c.width=0}}finally{await doc.destroy()}
 }else{if(!/\.(md|txt)$/i.test(file.name))throw Error('请选择 PDF、TXT 或 Markdown');let t=(await file.text()).trim();if(!t)throw Error('文件没有正文');let p=1;while(t){let n=t.length>3800?t.lastIndexOf('\n',3800):t.length;if(n<1600)n=3800;append(p++,t.slice(0,n));t=t.slice(n).trim()}}
 await storage('put',b);return b
}
by('guide').onclick=()=>modal('阅读指南','<p>每段先看英文，再看中文与解读。点击「原页」核对版面、公式和图表。原页保留 PDF 版面。</p><p>选中同段文字即可查词、高亮、添加批注。点击标记可编辑。右栏优先显示本页笔记，点击页码回到对应段落。按左右方向键翻页，按 / 搜索。</p><p>文库支持批量导入 PDF、TXT 和 Markdown。新增论文可手动补译，未自动生成全文翻译。扫描页不做文字识别。</p><p>数据只保存在本浏览器。请定期通过「保存与导出」备份。导出的 Folio 备份可在首页恢复。</p>');
document.onkeydown=e=>{if(body.classList.contains('shelving')||dlg.open||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select,input,textarea')||!getSelection().isCollapsed)return;if(e.key==='ArrowRight'&&S.p<N)goto(S.p+1);if(e.key==='ArrowLeft'&&S.p>1)goto(S.p-1);if(e.key==='/'){e.preventDefault();by('search').click()}if(e.key==='Escape')hide()};
history.scrollRestoration='manual';
