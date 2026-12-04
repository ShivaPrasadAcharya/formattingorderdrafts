const $=id=>document.getElementById(id),dev=n=>String(n).replace(/\d/g,d=>'०१२३४५६७८९'[d]);
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
let ops=null,FM=null,ORIG='';
const MK=/[\uE001-\uE008\uE100-\uE2FF]/g,pl=s=>s.replace(MK,''),ND=s=>s.replace(/[०-९]/g,d=>'०१२३४५६७८९'.indexOf(d));
const trimF=s=>{let p;do{p=s;s=s.replace(/^([\uE001-\uE008\uE100-\uE2FF]*)\s+/,'$1').replace(/\s+([\uE001-\uE008\uE100-\uE2FF]*)$/,'$1')}while(s!==p);return s};
const COL=[],HL=[],reg=(a,v)=>{let i=a.indexOf(v);if(i<0){if(a.length>=255)return null;i=a.push(v)-1}return i};
const Z0=()=>({b:0,u:0,i:0,c:null,h:null}),OPEN='\uE001\uE002\uE003\uE004\uE005\uE006';
function applyM(st,ch){const k=OPEN.indexOf(ch);if(k>=0){st['bui'[k>>1]]=k%2===0?1:0;return 1}if(ch==='\uE007'){st.c=null;return 1}if(ch==='\uE008'){st.h=null;return 1}const c=ch.charCodeAt(0);if(c>=0xE100&&c<0xE200){st.c=c-0xE100;return 1}if(c>=0xE200&&c<0xE300){st.h=c-0xE200;return 1}return 0}
function sync(em,to){let o='';if(em.b!==to.b)o+=to.b?'\uE001':'\uE002';if(em.u!==to.u)o+=to.u?'\uE003':'\uE004';if(em.i!==to.i)o+=to.i?'\uE005':'\uE006';if(em.c!==to.c)o+=to.c===null?'\uE007':String.fromCharCode(0xE100+to.c);if(em.h!==to.h)o+=to.h===null?'\uE008':String.fromCharCode(0xE200+to.h);Object.assign(em,to);return o}
const HLC={yellow:'FFFF00',green:'00FF00',cyan:'00FFFF',magenta:'FF00FF',blue:'0000FF',red:'FF0000',darkBlue:'000080',darkCyan:'008080',darkGreen:'008000',darkMagenta:'800080',darkRed:'800000',darkYellow:'808000',darkGray:'808080',lightGray:'C0C0C0',black:'000000',white:'FFFFFF'};
const hlHex=t=>t.startsWith('name:')?(HLC[t.slice(5)]||'FFFF00'):t.slice(4),hlOpt=t=>t.startsWith('name:')&&HLC[t.slice(5)]?{highlight:t.slice(5)}:{shading:{type:'clear',fill:hlHex(t),color:'auto'}};
function cut(s,k){const st=Z0();let n=0,i=0;for(;i<s.length&&n<k;i++){if(!applyM(st,s[i]))n++}return trimF(sync(Z0(),st)+s.slice(i))}
function segs(t){const r=[],st=Z0();let cur='';const f=()=>{if(cur)r.push({s:cur,b:st.b,u:st.u,i:st.i,c:st.c===null?'':COL[st.c],h:st.h===null?'':HL[st.h]});cur=''};for(const ch of t){const q={...st};if(applyM(q,ch)){f();Object.assign(st,q)}else cur+=ch}f();return r}
function rtf(s){let out='',i=0,st=Z0(),em=Z0(),stk=[],skip=0,ct=[];
 const mt=s.match(/\{\\colortbl([^}]*)\}/);if(mt){const pt=mt[1].split(';');pt.pop();ct=pt.map(e=>{const m=e.match(/\\red(\d+)\\green(\d+)\\blue(\d+)/);return m?[m[1],m[2],m[3]].map(v=>(+v).toString(16).padStart(2,'0')).join('').toUpperCase():''})}
 const DEST=/^\{\\(\*|fonttbl|colortbl|stylesheet|info|listtable|listoverridetable|rsidtbl|pict|header|footer|themedata|colorschememapping|datastore|latentstyles|xmlnstbl|fldinst)/;
 while(i<s.length){const c=s[i];
  if(c==='{'){stk.push([{...st},skip]);if(DEST.test(s.slice(i,i+30)))skip=1;i++}
  else if(c==='}'){const t=stk.pop();if(t){st=t[0];skip=t[1]}i++}
  else if(c==='\\'){const n=s[i+1];
   if('\\{}'.includes(n)){if(!skip){out+=sync(em,st)+n}i+=2}
   else if(n==="'"){i+=4}
   else{const m=s.slice(i+1).match(/^([a-z]+)(-?\d+)?[ ]?/i);if(!m){i+=2;continue}i+=1+m[0].length;const w=m[1],v=m[2]===undefined?null:+m[2];
    if(w==='par'||w==='line'){if(!skip)out+=sync(em,Z0())+'\n'}else if(w==='tab'){if(!skip)out+=sync(em,st)+' '}
    else if(w==='u'&&v!==null){if(!skip)out+=sync(em,st)+String.fromCharCode(v<0?v+65536:v);if(s[i]==='?')i++}
    else if(w==='b')st.b=v===0?0:1;else if(w==='i')st.i=v===0?0:1;
    else if(w==='ulnone')st.u=0;else if(/^ul/.test(w))st.u=v===0?0:1;
    else if(w==='cf')st.c=ct[v]&&ct[v]!=='000000'?reg(COL,ct[v]):null;
    else if(w==='highlight'||w==='chcbpat')st.h=ct[v]?reg(HL,'hex:'+ct[v]):null;
    else if(w==='plain')st=Z0()}}
  else if(c==='\n'||c==='\r')i++;
  else{if(!skip)out+=sync(em,st)+c;i++}}
 return out}
function htmlM(s){const E={nbsp:' ',amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
 s=s.replace(/<(strong|b)(\s[^>]*)?>/gi,'\uE001').replace(/<\/(strong|b)>/gi,'\uE002').replace(/<u(\s[^>]*)?>/gi,'\uE003').replace(/<\/u>/gi,'\uE004').replace(/<(em|i)(\s[^>]*)?>/gi,'\uE005').replace(/<\/(em|i)>/gi,'\uE006')
  .replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr|\/td|\/th)[^>]*>/gi,'\n').replace(/<(style|script)[^]*?<\/\1>/gi,'').replace(/<[^>]+>/g,'')
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(_,e)=>e[0]==='#'?String.fromCodePoint(e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):+e.slice(1)):E[e.toLowerCase()]??'');
 const st=[0,0,0],em=[0,0,0],M=['\uE001\uE002','\uE003\uE004','\uE005\uE006'];let o='';
 for(const ch of s){const k='\uE001\uE002\uE003\uE004\uE005\uE006'.indexOf(ch);
  if(k>=0)st[k>>1]=k%2===0?1:0;
  else if(ch==='\n'){for(let j=0;j<3;j++)if(em[j]){o+=M[j][1];em[j]=0}o+=ch}
  else{for(let j=0;j<3;j++)if(em[j]!==st[j]){o+=M[j][st[j]?0:1];em[j]=st[j]}o+=ch}}
 return o}
async function docxM(ab){const z=await JSZip.loadAsync(ab),x=await z.file('word/document.xml').async('string'),d=new DOMParser().parseFromString(x,'application/xml'),W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const g=(e,n)=>e.getElementsByTagNameNS(W,n)[0],va=e=>e?(e.getAttributeNS(W,'val')||e.getAttribute('w:val')||''):null,on=e=>e&&!/^(0|false|off|none)$/i.test(va(e)||'1');
 let out='';const em=Z0();
 for(const p of Array.from(d.getElementsByTagNameNS(W,'p'))){
  for(const r of Array.from(p.getElementsByTagNameNS(W,'r'))){const pr=Array.from(r.childNodes).find(n=>n.localName==='rPr'),st=Z0();
   if(pr){st.b=on(g(pr,'b'))?1:0;st.u=on(g(pr,'u'))?1:0;st.i=on(g(pr,'i'))?1:0;
    const c=va(g(pr,'color'));if(c&&c!=='auto'&&!/^0+$/.test(c))st.c=reg(COL,c.toUpperCase());
    const hl=va(g(pr,'highlight')),sh=g(pr,'shd'),fl=sh&&(sh.getAttributeNS(W,'fill')||sh.getAttribute('w:fill'));
    if(hl&&hl!=='none')st.h=reg(HL,'name:'+hl);else if(fl&&fl!=='auto'&&!/^f{6}$/i.test(fl))st.h=reg(HL,'hex:'+fl.toUpperCase())}
   for(const n of Array.from(r.childNodes)){const t=n.localName==='t'?n.textContent:n.localName==='tab'?'\t':(n.localName==='br'||n.localName==='cr')?'\n':n.localName==='noBreakHyphen'?'-':'';
    for(const ch of t)out+=ch==='\n'?sync(em,Z0())+'\n':sync(em,st)+ch}}
  out+=sync(em,Z0())+'\n'}
 return out}
function oleDoc(ab){const s=new TextDecoder('utf-16le').decode(ab),ok=/[\u0900-\u097F]/,bad=/[^\x20-\x7e\u00a0-\u00ff\u0900-\u097f\u200b-\u200f\u2010-\u201f\u2022\u00d7]/g;
 const ls=s.split(/[\r\x07\x0b]+/).map(l=>({o:l.trim(),c:l.replace(bad,'').trim()})).filter(l=>l.c.length>1&&l.c.length/l.o.length>.9);
 const a=ls.findIndex(l=>ok.test(l.c));let b=ls.findIndex(l=>/^फैसला प्रमाणीकरण/.test(l.c));if(b<0)b=ls.map(l=>ok.test(l.c)).lastIndexOf(true);return a<0?'':ls.slice(a,b+1).map(l=>l.c).join('\n')}
async function readAny(f){const ab=await f.arrayBuffer(),u=new Uint8Array(ab),h=String.fromCharCode(...u.slice(0,8)),x=f.name.split('.').pop().toLowerCase();
 if(h.startsWith('PK')){if(window.JSZip)try{return await docxM(ab)}catch(e){}}
 if(h.startsWith('PK'))throw Error('यो Word फाइल पढ्न सकिएन।');
 if(u[0]===0xD0&&u[1]===0xCF){const t=oleDoc(ab);if(!t)throw new Error('Could not read this .doc. Please save it as .docx and upload again.');return t}
 let t=u[0]===0xFF&&u[1]===0xFE?new TextDecoder('utf-16le').decode(ab):new TextDecoder('utf-8').decode(ab);
 if(h.startsWith('{\\rtf'))return rtf(t);if(/^\s*<(!doctype|html)/i.test(t))return htmlM(t);return t}
let RECENT=[];
const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('formattingorderdrafts-recent',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const idbAll=async()=>{const d=await idb();return new Promise(res=>{const q=d.transaction('files').objectStore('files').getAll();q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])})};
async function idbSave(f){const d=await idb(),all=await idbAll(),tx=d.transaction('files','readwrite'),s=tx.objectStore('files'),same=x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified;
 all.filter(same).forEach(x=>s.delete(x.id));s.add({name:f.name,size:f.size,lastModified:f.lastModified,blob:f,t:Date.now()});
 all.filter(x=>!same(x)).sort((a,b)=>b.t-a.t).slice(4).forEach(x=>s.delete(x.id));await new Promise(r=>{tx.oncomplete=r;tx.onerror=r})}
function showRecent(){const r=$('rec');r.replaceChildren();const o0=document.createElement('option');o0.value='';o0.textContent=RECENT.length?'Recent files ('+RECENT.length+')':'Recent files (none)';r.appendChild(o0);
 RECENT.forEach((f,i)=>{const o=document.createElement('option');o.value=i;o.textContent=f.name;r.appendChild(o)});r.value=''}
