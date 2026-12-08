/* Admin: edits data.json (and writing/*.md) through serve.py. Local only. */
const SCHEMA={
  profile:{title:'Profile',single:true,fields:[['name','Name'],['role','Role'],['focus','Focus line'],['education','Education'],['location','Location'],['bio','Headline','area'],['availability','Availability'],['email','Email'],['cv','CV path or URL'],['github','GitHub username (for commit count)']]},
  stats:{title:'Stats',label:i=>i.label,sub:i=>i.value,fields:[['label','Label'],['value','Value'],['note','Note'],['source','Source','text','Type github-commits to show your live GitHub commit count (the Value is then ignored). Leave empty to show the Value as typed.']]},
  projects:{title:'Projects',label:i=>i.name,sub:i=>i.year,fields:[['name','Name'],['year','Year'],['description','Description','area'],['result','Result (optional)','area'],['tags','Tags','list','Comma separated'],['links','Links','pairs','One per line:  Label | URL']]},
  experience:{title:'Experience',label:i=>i.role,sub:i=>i.org+' · '+i.period,fields:[['role','Role'],['org','Organisation'],['period','Period (e.g. Mar 2026 – May 2026)'],['location','Location (optional)'],['summary','What you did','lines','One bullet per line']]},
  writing:{title:'Writing',label:i=>i.title,sub:i=>i.date,fields:[['title','Title'],['date','Date','date'],['summary','Summary (shown in the list)','area'],['tags','Tags','list','Comma separated'],['body','Post','body'],['slug','URL slug (auto from title if empty)'],['url','External link (optional)','text','Medium, Zenodo, LinkedIn… If set, the list links there and no page is made, so leave the post body empty.'],['source','Source label (optional)','text','e.g. Medium']]},
  recognition:{title:'Recognition',label:i=>i.event,sub:i=>i.placement,fields:[['placement','Placement'],['event','Event'],['detail','Details (optional)']]},
  programs:{title:'Programs',label:i=>i.name,sub:i=>i.year,fields:[['name','Name'],['year','Year (optional)']]},
  skills:{title:'Skills',label:i=>i.group,sub:i=>i.items.join(', '),fields:[['group','Group'],['items','Items','list','Comma separated']]},
  links:{title:'Links',label:i=>i.label,sub:i=>i.url,fields:[['label','Label'],['url','URL']]}
};
let data,tab='projects',editing=null,dirty=false,files={},toDelete=[];
const $=s=>document.querySelector(s);
const e=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slugify=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function toast(t,err){const m=$('#msg');m.textContent=t;m.className=err?'err':'';m.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>m.style.display='none',err?6000:2500)}
let tmr;function setDirty(v){dirty=v;$('#dirty').textContent=v?'Saving…':'';if(v){clearTimeout(tmr);tmr=setTimeout(save,500)}}
function val(f,item){const v=item?.[f[0]];if(f[2]==='list')return(v||[]).join(', ');if(f[2]==='lines')return(v||[]).join('\n');if(f[2]==='pairs')return(v||[]).map(l=>l.label+' | '+l.url).join('\n');return v??''}
async function postBody(item){if(item.body)return item.body;if(item.file){const r=await fetch(item.file,{cache:'no-store'});if(r.ok)return r.text()}return''}

function editor(n,v){
  const B=[['b','Bold','B'],['i','Italic','I'],['s','Strike','S'],['h2','Heading','H2'],['h3','Subheading','H3'],['ul','Bullet list','List'],['ol','Numbered','1.'],['q','Quote','Quote'],['code','Code','Code'],['a','Link','Link'],['img','Image','Image'],['hr','Divider','—']];
  return `<div class="ed"><div class="tb">${B.map(b=>`<button type="button" class="tbtn" data-t="${b[0]}" title="${b[1]}">${b[2]}</button>`).join('')}<input type="file" id="imgfile" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden></div>
  <div class="split"><textarea name="${n}" id="body" spellcheck="true" placeholder="Write here. Select text and use the buttons above, or drop and paste images in.">${e(v)}</textarea><div class="prose pv" id="pv"></div></div>
  <span class="hint">Put two or three images on consecutive lines to show them side by side. Add a caption with ![alt](path "caption").</span></div>`}
function wireEditor(){
  const ta=$('#body');if(!ta)return;const pv=$('#pv');
  const draw=()=>{pv.innerHTML=md(ta.value)||'<p style="color:var(--soft)">Preview appears here.</p>'};draw();ta.addEventListener('input',draw);
  const sel=()=>[ta.selectionStart,ta.selectionEnd,ta.value.slice(ta.selectionStart,ta.selectionEnd)];
  const put=(a,b,txt,s1,s2)=>{ta.focus();ta.setRangeText(txt,a,b,'end');if(s1!=null)ta.setSelectionRange(s1,s2);ta.dispatchEvent(new Event('input'))};
  const wrap=(l,r,ph)=>{const [a,b,t]=sel(),x=t||ph;put(a,b,l+x+r,a+l.length,a+l.length+x.length)};
  const lines=(fn)=>{let [a,b]=sel();const s=ta.value.lastIndexOf('\n',a-1)+1;let en=ta.value.indexOf('\n',b);if(en<0)en=ta.value.length;const blk=ta.value.slice(s,en).split('\n').map(fn).join('\n');ta.focus();ta.setRangeText(blk,s,en,'select');ta.dispatchEvent(new Event('input'))};
  async function upload(file){
    toast('Uploading '+file.name+'…');
    const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(file)});
    const r=await fetch('/api/upload',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:file.name||('pasted-'+Date.now()+'.png'),data})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||r.status);return j.path}
  async function addImages(files){
    for(const f of files){try{const p=await upload(f);const [a,b]=sel();const alt=f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ');
      const pre=b>0&&ta.value[b-1]!=='\n'?'\n\n':'';put(b,b,pre+`![${alt}](${p})\n`);toast('Image added')}catch(err){toast('Upload failed: '+err.message+'. Run the site with  python3 serve.py',1)}}}
  const act={
    b:()=>wrap('**','**','bold text'),i:()=>wrap('*','*','italic text'),s:()=>wrap('~~','~~','struck text'),code:()=>wrap('`','`','code'),
    h2:()=>lines(x=>'## '+x.replace(/^#+\s*/,'')),h3:()=>lines(x=>'### '+x.replace(/^#+\s*/,'')),
    ul:()=>lines(x=>'- '+x.replace(/^[-*]\s+/,'')),ol:()=>{let n=0;lines(x=>(++n)+'. '+x.replace(/^\d+\.\s+/,''))},q:()=>lines(x=>'> '+x.replace(/^>\s?/,'')),
    hr:()=>{const [a,b]=sel();put(a,b,'\n\n---\n\n')},
    a:()=>{const [a,b,t]=sel();const u=prompt('Link address (https://…)','https://');if(!u)return;const x=t||prompt('Link text','')||u;put(a,b,`[${x}](${u})`)},
    img:()=>$('#imgfile').click()};
  document.querySelectorAll('.tbtn').forEach(b=>b.onclick=()=>act[b.dataset.t]());
  $('#imgfile').onchange=ev=>{addImages([...ev.target.files]);ev.target.value=''};
  ta.addEventListener('paste',ev=>{const fs=[...(ev.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));if(fs.length){ev.preventDefault();addImages(fs)}});
  ta.addEventListener('dragover',ev=>ev.preventDefault());
  ta.addEventListener('drop',ev=>{const fs=[...(ev.dataTransfer?.files||[])].filter(f=>f.type.startsWith('image/'));if(fs.length){ev.preventDefault();addImages(fs)}});
  ta.addEventListener('keydown',ev=>{if((ev.metaKey||ev.ctrlKey)&&ev.key==='b'){ev.preventDefault();act.b()}if((ev.metaKey||ev.ctrlKey)&&ev.key==='i'){ev.preventDefault();act.i()}if((ev.metaKey||ev.ctrlKey)&&ev.key==='k'){ev.preventDefault();act.a()}});
}
function tabs(){$('#tabs').innerHTML=Object.entries(SCHEMA).map(([k,s])=>`<button data-k="${k}" class="${k===tab?'on':''}">${s.title}</button>`).join('');
  $('#tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.k;editing=null;render()})}

async function render(){
  tabs();const s=SCHEMA[tab];
  if(s.single)return form(data[tab],-1);
  if(editing!==null)return form(editing===-1?{}:data[tab][editing],editing);
  const items=data[tab]||[];
  $('#main').innerHTML=`<div class="bar"><h2 class="section-title" style="font-size:34px">${s.title}</h2><button class="btn pri" id="add">Add new</button></div>`+
   (items.length?items.map((it,i)=>`<div class="item"><div><b>${e(s.label(it))}</b><small>${e(s.sub(it)||'')}</small></div><div class="acts">
    <button class="btn sm" data-a="up" data-i="${i}">Up</button><button class="btn sm" data-a="down" data-i="${i}">Down</button>
    <button class="btn sm" data-a="edit" data-i="${i}">Edit</button><button class="btn sm dng" data-a="del" data-i="${i}">Delete</button></div></div>`).join(''):'<p class="empty">Nothing yet.</p>');
  $('#add').onclick=()=>{editing=-1;render()};
  $('#main').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i,a=b.dataset.a,arr=data[tab];
    if(a==='edit'){editing=i;return render()}
    if(a==='del'){if(!confirm('Delete "'+s.label(arr[i])+'"?'))return;const [x]=arr.splice(i,1);if(tab==='writing'&&x.file)toDelete.push(x.file);setDirty(true)}
    if(a==='up'&&i>0){[arr[i-1],arr[i]]=[arr[i],arr[i-1]];setDirty(true)}
    if(a==='down'&&i<arr.length-1){[arr[i+1],arr[i]]=[arr[i],arr[i+1]];setDirty(true)}
    render()});
}

async function form(item,idx){
  const s=SCHEMA[tab];let body='';if(tab==='writing'&&idx>=0)body=await postBody(item);
  const today=new Date().toISOString().slice(0,10);
  $('#main').innerHTML=`<div class="bar"><h2 class="section-title" style="font-size:34px">${idx===-1&&!s.single?'New':'Edit'} · ${s.title}</h2></div>
  <form class="f" id="f">${s.fields.map(f=>{const n=f[0],t=f[2]||'text',v=n==='body'?body:(n==='date'&&!item.date?today:val(f,item));
    const hint=f[3]?`<span class="hint">${f[3]}</span>`:'';
    const inp=t==='area'||t==='lines'||t==='pairs'?`<textarea name="${n}">${e(v)}</textarea>`:t==='body'?editor(n,v):t==='date'?`<input type="date" name="${n}" value="${e(v)}">`:`<input name="${n}" value="${e(v)}">`;
    return`<label>${f[1]}${inp}${hint}</label>`}).join('')}
  <div class="acts"><button class="btn pri" type="submit">${s.single?'Apply':'Done'}</button>${s.single?'':'<button class="btn" type="button" id="cancel">Cancel</button>'}</div></form>
  <p class="hint">Changes are saved automatically. Use <b>Publish</b> to put them on the live site.</p>`;
  wireEditor();
  if($('#cancel'))$('#cancel').onclick=()=>{editing=null;render()};
  $('#f').onsubmit=ev=>{ev.preventDefault();const fd=new FormData(ev.target),o={...item};
    for(const f of s.fields){let v=fd.get(f[0]);const t=f[2];
      if(t==='list')v=v.split(',').map(x=>x.trim()).filter(Boolean);
      else if(t==='lines')v=v.split('\n').map(x=>x.trim()).filter(Boolean);
      else if(t==='pairs')v=v.split('\n').map(x=>x.trim()).filter(Boolean).map(l=>{const [a,...b]=l.split('|');return{label:a.trim(),url:b.join('|').trim()}});
      else if(t!=='body')v=v.trim();
      if(f[0]!=='body')o[f[0]]=v;}
    if(tab==='writing'){
      o.slug=slugify(o.slug||o.title);if(!o.slug){toast('Title is required',1);return}
      const clash=data.writing.some((w,i)=>w.slug===o.slug&&i!==idx);if(clash){toast('Another post already uses that slug',1);return}
      if(o.url){if(item.file)toDelete.push(item.file);delete o.file;delete o.body}
      else{const path=`writing/${o.slug}.md`;files[path]=fd.get('body');
        if(item.file&&item.file!==path)toDelete.push(item.file);
        o.file=path;delete o.body}
    }
    for(const k of Object.keys(o))if(o[k]===''&&!['value','note'].includes(k))delete o[k];
    if(s.single)data[tab]=o;else if(idx===-1)data[tab].push(o);else data[tab][idx]=o;
    setDirty(true);editing=null;render();toast('Updated. Remember to Save changes.')};
}

async function save(){
  try{const r=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data,files,delete:toDelete})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||r.status);
    files={};toDelete=[];setDirty(false);toast('Saved. Refresh the site to see it.')}
  catch(err){toast('Could not save: '+err.message+'. Run the site with  python3 serve.py',1)}
}
window.addEventListener('beforeunload',ev=>{if(dirty){ev.preventDefault();ev.returnValue=''}});
async function publish(){
  if(dirty){clearTimeout(tmr);await save()}
  if(!confirm('Publish the current content to the live site?'))return;
  try{const r=await fetch('/api/publish',{method:'POST'});const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||r.status);toast(j.message||'Published')}
  catch(err){toast('Could not publish: '+err.message,1)}
}
(async()=>{$('#save').onclick=save;$('#publish').onclick=publish;data=await (await fetch('data.json',{cache:'no-store'})).json();render()})();
