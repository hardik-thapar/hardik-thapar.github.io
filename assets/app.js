/* Everything on the site is read from data.json. Nothing else needs editing. */
const link=(l,cls='ulink')=>`<a class="${cls}" href="${esc(safeUrl(l.url))}"${ext(l.url)}>${esc(l.label)}</a>`;
const fmtDate=d=>{const t=new Date(d+'T00:00:00');return isNaN(t)?esc(d):t.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};

async function loadData(){const r=await fetch('data.json',{cache:'no-store'});if(!r.ok)throw new Error('data.json '+r.status);return r.json()}

function header(d,home){
  const h=home?'':'index.html';
  return `<header class="site-header"><a class="brand" href="${home?'#top':'index.html'}">${esc(d.profile.name)}</a>
  <nav class="site-nav" aria-label="Primary"><a class="nav-link" href="${h}#projects">Projects</a><a class="nav-link" href="${h}#experience">Experience</a><a class="nav-link" href="${h}#writing">Writing</a>
  <a class="cv-btn" href="${esc(d.profile.cv)}" target="_blank" rel="noopener">CV</a></nav></header>`;
}
function footer(d){
  const p=d.profile;
  return `<footer class="footer"><div class="wrap footer-in"><span class="brand">${esc(p.name)}</span>
  <a class="ulink" href="mailto:${esc(p.email)}" style="font-size:15px">${esc(p.email)}</a>
  <div class="footer-links"><a class="ulink" href="${esc(p.cv)}" target="_blank" rel="noopener">CV</a>${d.links.map(l=>link(l)).join('')}</div></div></footer>`;
}

/* ---------- GitHub commit count (live, cached, falls back to data.json) ---------- */
async function githubCommits(user){
  const k='gh-commits-'+user;
  try{const c=JSON.parse(localStorage.getItem(k)||'null');if(c&&Date.now()-c.t<6*3600e3)return c.n}catch(e){}
  try{
    const r=await fetch(`https://api.github.com/search/commits?q=author:${encodeURIComponent(user)}&per_page=1`,{headers:{Accept:'application/vnd.github+json'}});
    if(!r.ok)throw 0;const n=(await r.json()).total_count;
    if(Number.isFinite(n)&&n>0){try{localStorage.setItem(k,JSON.stringify({n,t:Date.now()}))}catch(e){}return n}
  }catch(e){}
  return null;
}

/* ---------- home ---------- */
function renderHome(d){
  const p=d.profile;
  const stats=d.stats.map((s,i)=>`<div class="stat"><div class="stat-value" ${s.source==='github-commits'?'id="gh-commits"':''}>${esc(s.value)}</div><div class="stat-label">${esc(s.label)}</div><div class="stat-note">${esc(s.note||'')}</div></div>`).join('');
  const projects=d.projects.map(x=>`<article class="row fade"><div><h3 class="row-name">${esc(x.name)}</h3><div class="row-meta">${esc(x.year)}</div></div>
    <div><p class="row-desc">${esc(x.description)}</p>${x.result?`<p class="result">${esc(x.result)}</p>`:''}
    ${(x.tags||[]).length?`<div class="tags">${x.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>`:''}
    ${(x.links||[]).length?`<div class="row-links">${x.links.map(l=>link(l)).join('')}</div>`:''}</div></article>`).join('');
  const exp=d.experience.map(x=>`<article class="row fade"><div><h3 class="row-name" style="font-size:26px;line-height:30px">${esc(x.org.replace(/\s*\(.*?\)\s*/,' ').split(',')[0])}</h3><div class="row-meta">${esc(x.period)}${x.location?' · '+esc(x.location):''}</div></div>
    <div><p class="row-desc" style="color:var(--ink);font-weight:500;margin-bottom:12px">${esc(x.role)}</p><ul class="bullets">${(x.summary||[]).map(b=>`<li>${esc(b)}</li>`).join('')}</ul></div></article>`).join('');
  const posts=[...d.writing].sort((a,b)=>b.date.localeCompare(a.date));
  const LIM=+(p.writing_limit||3);
  const postRow=w=>{const o=!!w.url,href=o?esc(safeUrl(w.url)):`post.html?slug=${encodeURIComponent(w.slug)}`;
    return `<a class="post-row fade" href="${href}"${o?' target="_blank" rel="noopener"':''}><div class="row-meta" style="margin-top:8px">${fmtDate(w.date)}${o&&w.source?' · '+esc(w.source):''}</div>
    <div><h3 class="post-title">${esc(w.title)}</h3><p class="post-sum">${esc(w.summary||'')}</p></div></a>`};
  const writing=posts.length?posts.slice(0,LIM).map(postRow).join('')+(posts.length>LIM?`<div id="more-writing" hidden>${posts.slice(LIM).map(postRow).join('')}</div><button type="button" class="more-btn" id="more-btn" aria-expanded="false">View all writing (${posts.length-LIM} more)</button>`:''):`<p class="empty">Nothing here yet.</p>`;
  const rec=`<table class="tbl fade"><thead><tr><th>Placement</th><th>Event</th><th class="hd-d">Details</th></tr></thead><tbody>${d.recognition.map(r=>`<tr><td>${esc(r.placement)}</td><td class="ev">${esc(r.event)}</td><td class="dt">${esc(r.detail||'')}</td></tr>`).join('')}</tbody></table>
    <div class="programs fade">${d.programs.map(x=>`<div class="program">${esc(x.name)}${x.year?`<span>${esc(x.year)}</span>`:''}</div>`).join('')}</div>`;
  const skills=d.skills.map(s=>`<div class="skill-row fade"><div class="skill-g">${esc(s.group)}</div><div class="skill-i">${s.items.map(i=>`<span>${esc(i)}</span>`).join('')}</div></div>`).join('');
  document.title=`${p.name} — ${p.role}`;
  document.getElementById('app').innerHTML=`${header(d,true)}<main id="top" class="wrap hero">
    <div class="name-clip"><h1 class="hero-name">${esc(p.name)}</h1></div>
    <div class="hero-row"><div><p class="hero-role">${esc(p.role)}</p><p class="hero-focus">${esc(p.focus)}</p><p class="hero-edu">${esc(p.education)}<br>${esc(p.location)}</p></div>
      <div><p class="hero-bio">${esc(p.bio)}</p><p class="hero-avail">${esc(p.availability)} <a href="mailto:${esc(p.email)}">${esc(p.email)}</a></p>
      <div class="hero-links">${d.links.map(l=>link(l)).join('')}<a class="ulink" href="${esc(p.cv)}" target="_blank" rel="noopener">CV</a></div></div></div>
    <div class="stats">${stats}</div>
    <section id="projects" class="section"><div class="section-head"><h2 class="section-title">Projects</h2></div>${projects}</section>
    <section id="experience" class="section"><div class="section-head"><h2 class="section-title">Experience</h2></div>${exp}</section>
    <section id="writing" class="section"><div class="section-head"><h2 class="section-title">Writing</h2></div>${writing}</section>
    <section id="recognition" class="section"><div class="section-head"><h2 class="section-title">Hackathons &amp; recognition</h2></div>${rec}</section>
    <section id="skills" class="section"><div class="section-head"><h2 class="section-title">Skills</h2></div>${skills}</section>
  </main>${footer(d)}`;
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.fade').forEach(el=>io.observe(el));
  const mb=document.getElementById('more-btn');
  if(mb)mb.onclick=()=>{const m=document.getElementById('more-writing'),open=m.hidden;m.hidden=!open;
    if(open)m.querySelectorAll('.fade').forEach(el=>el.classList.add('in'));
    mb.textContent=open?'Show fewer':`View all writing (${m.children.length} more)`;mb.setAttribute('aria-expanded',open)};
  const gs=d.stats.find(s=>s.source==='github-commits');
  if(gs)githubCommits(p.github).then(n=>{if(n)document.getElementById('gh-commits').textContent=n.toLocaleString('en-US')});
}

/* ---------- post ---------- */
async function renderPost(d){
  const slug=new URLSearchParams(location.search).get('slug');
  const posts=[...d.writing].filter(w=>!w.url).sort((a,b)=>b.date.localeCompare(a.date));
  const ex=d.writing.find(w=>w.slug===slug&&w.url);if(ex){location.replace(ex.url);return}
  const idx=posts.findIndex(w=>w.slug===slug),w=posts[idx];
  let body='';
  if(w){body=w.body||'';if(!body&&w.file){const r=await fetch(w.file,{cache:'no-store'});body=r.ok?await r.text():'*This post could not be loaded.*'}}
  const words=body.split(/\s+/).filter(Boolean).length,mins=Math.max(1,Math.round(words/200));
  let main;
  if(!w){document.title='Not found — '+d.profile.name;main=`<div class="article"><a class="back" href="index.html#writing">Writing</a><h1>Post not found</h1></div>`}
  else{
    document.title=`${w.title} — ${d.profile.name}`;
    const nx=posts[idx-1],pv=posts[idx+1];
    main=`<article class="article"><a class="back" href="index.html#writing">Writing</a><h1>${esc(w.title)}</h1>
    <div class="article-meta">${fmtDate(w.date)} · ${mins} min read${(w.tags||[]).length?' · '+w.tags.map(esc).join(', '):''}</div>
    <div class="prose">${md(body)}</div>
    <div class="pager"><div>${pv?`<a href="post.html?slug=${encodeURIComponent(pv.slug)}"><small>Older</small>${esc(pv.title)}</a>`:''}</div><div style="text-align:right">${nx?`<a href="post.html?slug=${encodeURIComponent(nx.slug)}"><small>Newer</small>${esc(nx.title)}</a>`:''}</div></div></article>`;
  }
  document.getElementById('app').innerHTML=header(d,false)+main+footer(d);
}

(async()=>{
  const app=document.getElementById('app');
  try{const d=await loadData();document.body.dataset.page==='post'?await renderPost(d):renderHome(d)}
  catch(e){app.innerHTML=`<div class="article"><h1>Couldn't load the site data</h1><p class="prose" style="border:0">Open this site through a web server (for example <code>python3 serve.py</code>), not by double-clicking the file.</p></div>`;console.error(e)}
})();
