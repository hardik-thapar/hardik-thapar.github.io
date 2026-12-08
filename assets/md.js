/* Shared helpers + a small, safe Markdown renderer (used by the site and the admin preview). */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^(https?:|mailto:|#|\/|[\w.\-]+(\/|\.html|\?))/i.test(u)?u:'#';
const ext=u=>/^https?:/i.test(u)?' target="_blank" rel="noopener"':'';

function inline(s){
  s=esc(s);
  s=s.replace(/`([^`]+)`/g,'<code>$1</code>');
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g,(m,alt,u)=>{u=u.replace(/&amp;/g,'&');return `<img src="${esc(safeUrl(u))}" alt="${alt}" loading="lazy">`});
  s=s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  s=s.replace(/~~([^~]+)~~/g,'<del>$1</del>');
  s=s.replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>');
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,t,u)=>{u=u.replace(/&amp;/g,'&');return `<a href="${esc(safeUrl(u))}"${ext(u)}>${t}</a>`});
  return s;
}
function figures(text){
  const re=/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,out=[];let m;
  while(m=re.exec(text))out.push(`<figure><img src="${esc(safeUrl(m[2]))}" alt="${esc(m[1])}" loading="lazy">${m[3]?`<figcaption>${esc(m[3])}</figcaption>`:''}</figure>`);
  return `<div class="figs n${Math.min(out.length,3)}">${out.join('')}</div>`;
}
function md(src){
  const L=String(src||'').replace(/\r/g,'').split('\n');let out=[],i=0;
  const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
  while(i<L.length){
    let l=L[i];
    if(!l.trim()){i++;continue}
    if(/^```/.test(l)){let b=[];i++;while(i<L.length&&!/^```/.test(L[i]))b.push(L[i++]);i++;out.push(`<pre><code>${esc(b.join('\n'))}</code></pre>`);continue}
    let m;
    if(m=l.match(/^(#{1,3})\s+(.*)$/)){const n=Math.max(2,m[1].length);out.push(`<h${n}>${inline(m[2])}</h${n}>`);i++;continue}
    if(/^(-{3,}|\*{3,})\s*$/.test(l)){out.push('<hr>');i++;continue}
    if(/^>/.test(l)){let b=[];while(i<L.length&&/^>/.test(L[i]))b.push(L[i++].replace(/^>\s?/,''));out.push(`<blockquote>${inline(b.join(' '))}</blockquote>`);continue}
    if(/^\|/.test(l)&&/^\|?\s*:?-{2,}/.test(L[i+1]||'')){
      const hd=cells(l);i+=2;let rows=[];while(i<L.length&&/^\|/.test(L[i]))rows.push(cells(L[i++]));
      out.push(`<div class="tw"><table><thead><tr>${hd.map(c=>`<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);continue}
    if(/^\s*[-*]\s+/.test(l)){let b=[];while(i<L.length&&/^\s*[-*]\s+/.test(L[i]))b.push(L[i++].replace(/^\s*[-*]\s+/,''));out.push(`<ul>${b.map(x=>`<li>${inline(x)}</li>`).join('')}</ul>`);continue}
    if(/^\s*\d+\.\s+/.test(l)){let b=[];while(i<L.length&&/^\s*\d+\.\s+/.test(L[i]))b.push(L[i++].replace(/^\s*\d+\.\s+/,''));out.push(`<ol>${b.map(x=>`<li>${inline(x)}</li>`).join('')}</ol>`);continue}
    let b=[];while(i<L.length&&L[i].trim()&&!/^(```|#{1,3}\s|>|\|)/.test(L[i])&&!/^\s*([-*]|\d+\.)\s+/.test(L[i]))b.push(L[i++]);
    const t=b.join('\n');
    out.push(/^(\s*!\[[^\]]*\]\([^)]*\)\s*)+$/.test(t)?figures(t):`<p>${inline(b.join(' '))}</p>`);
  }
  return out.join('\n');
}
