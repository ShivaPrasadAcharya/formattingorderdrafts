'use strict';
const examples = {
  civil: ['आदेश','मुद्दा नम्बर- [मुद्दा नम्बर]','मुद्दा- [विषय]'],
  petition: ['आदेश','निवेदन नम्बर- [निवेदन नम्बर]','विषय- [निवेदनको विषय]'],
  criminal: ['कसूर ठहर आदेश','मुद्दा नम्बर- [मुद्दा नम्बर]','रजिष्ट्रेशन नम्बर- [रजिष्ट्रेशन नम्बर]','दायरी मिति- [मिति]','कसूर ठहर मिति- [मिति]','कसूर ठहर निर्णय नम्बर- [निर्णय नम्बर]','मुद्दा- [विषय]']
};
let rows=[], active=-1, history=[], future=[], generation=0;
const deep=value=>JSON.parse(JSON.stringify(value));
function checkpoint(){history.push(deep(rows));if(history.length>50)history.shift();future=[]}
function restore(from,to){if(!from.length)return;to.push(deep(rows));rows=from.pop();active=Math.min(active,rows.length-1);render()}
function classify(line){
  let raw=trimF(line), plain=pl(raw);
  const row={raw,kind:'body',tab:false,number:false};
  const party=plain.match(/(?:\t+|\s*\.{2,}\s*|\s+)(प्रतिवादी|वादी|विपक्षी|निवेदक|प्रत्यर्थी|पुनरावेदक)(हरू)?$/);
  if(party){row.kind='party';row.role=party[1]+(party[2]||'');row.raw=sliceMarked(raw,0,party.index);return row}
  if(/^([।॥|\s]*श्री[।॥|\s]*|इजलास|विरुद्ध)$/.test(plain)||/अदालत$/.test(plain)||/^माननीय/.test(plain))row.kind='header';
  else if(plain.length<60 && /आदेश$/.test(plain))row.kind='title';
  else if(/^(मुद्दा|विषय|निवेदन|रजि[षस]्ट्र[ेे]शन|दायरी|कसूर ठहर|आदेश मिति|निर्णय नम्बर).{0,20}?\s*[-–—:ः]/.test(plain))row.kind=/^(मुद्दा|विषय)\s*[-–—:ः]/.test(plain)?'subject':'header';
  else if(/^\([^()]+\)$|^(जिल्ला )?न्यायाधीश$/.test(plain))row.kind='signature';
  else if(/^इति\s*संवत/.test(plain))row.kind='date';
  else {const prefix=plain.match(/^\s*(?:[०-९0-9]+(?:\.[०-९0-9]+)*[.)]|\([०-९0-9]+\))\s+/);if(prefix)row.raw=cut(raw,prefix[0].length)}
  return row
}
function sliceMarked(raw,start,end){
  const state=Z0(), emitted=Z0();let pos=0,result='';
  for(let i=0;i<raw.length && pos<end;i++){if(applyM(state,raw[i]))continue;if(pos>=start)result+=sync(emitted,state)+raw[i];pos++}
  return result+sync(emitted,Z0())
}
function replaceText(raw,value){
  const old=pl(raw);let a=0,b=0;
  while(a<old.length&&a<value.length&&old[a]===value[a])a++;
  while(b<old.length-a&&b<value.length-a&&old[old.length-1-b]===value[value.length-1-b])b++;
  return sliceMarked(raw,0,a)+value.slice(a,value.length-b)+sliceMarked(raw,old.length-b,old.length)
}
function loadText(text,name){
  rows=text.split(/\r\n?|\n/).filter(s=>pl(s).trim()).map(classify);
  active=-1;history=[];future=[];ORIG=name;$('filename').textContent=name;$('msg').textContent='';render()
}
function sample(key){
  generation++;
  const petition=key==='petition';
  loadText(['।।श्री।।','काठमाडौं जिल्ला अदालत','इजलास','माननीय न्यायाधीश श्री [नाम]',...examples[key],
    petition?'[निवेदकको नाम]\tनिवेदक':'[वादीको नाम]\tवादी','विरुद्ध',petition?'[विपक्षीको नाम]\tविपक्षी':'[प्रतिवादीको नाम]\tप्रतिवादी',
    'यहाँ आदेशको व्यहोरा लेख्नुहोस्।',...(key==='criminal'?['([न्यायाधीशको नाम])']:[]),'जिल्ला न्यायाधीश','इति संवत् [साल] साल [महिना] महिना [गते] गते रोज [बार] शुभम्'].join('\n'),examples[key][0])
}
function controls(){
  $('undo').disabled=!history.length;$('redo').disabled=!future.length;$('dl').disabled=!rows.length;
}
function select(i){active=i;document.querySelectorAll('.row.selected').forEach(e=>e.classList.remove('selected'));$('out').children[i]?.classList.add('selected');controls()}
function editable(row,i,key){
  const e=document.createElement('span');e.contentEditable='plaintext-only';e.setAttribute('role','textbox');e.setAttribute('aria-label',key==='role'?'पक्षको हैसियत':'अनुच्छेद '+dev(i+1));
  if(key==='role'){e.className='role';e.textContent=row.role}
  else for(const g of segs(row.raw)){const span=document.createElement('span');span.textContent=g.s;if(g.b)span.style.fontWeight='bold';if(g.i)span.style.fontStyle='italic';if(g.u)span.style.textDecoration='underline';if(/^[0-9a-f]{6}$/i.test(g.c))span.style.color='#'+g.c;if(g.h)span.style.backgroundColor='#'+hlHex(g.h);e.append(span)}
  let saved=false;e.onfocus=()=>{saved=false;select(i)};
  e.oninput=()=>{if(!saved){checkpoint();saved=true}const val=e.textContent;if(key==='role')row.role=val;else row.raw=replaceText(row.raw,val);controls()};
  function insertLines(parts){
    const sel=getSelection();if(!sel.rangeCount)return;
    const rg=sel.getRangeAt(0),prefix=rg.cloneRange();prefix.selectNodeContents(e);prefix.setEnd(rg.startContainer,rg.startOffset);
    const start=prefix.toString().length,end=start+rg.toString().length;
    checkpoint();const rest=sliceMarked(row.raw,end,Infinity);row.raw=sliceMarked(row.raw,0,start)+parts[0];
    const added=parts.slice(1).map(raw=>({raw,kind:'body',tab:false,number:false}));added.at(-1).raw+=rest;
    rows.splice(i+1,0,...added);active=i+added.length;render();
    const field=$('out').children[active].querySelector('[contenteditable]');field.focus();
    const walker=document.createTreeWalker(field,NodeFilter.SHOW_TEXT);let n,k=parts.at(-1).length;
    while(n=walker.nextNode()){if(k<=n.length){sel.collapse(n,k);return}k-=n.length}sel.collapse(field,0)
  }
  e.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();if(key==='raw'&&row.kind==='body')insertLines(['','']);else e.blur()}};
  e.onpaste=ev=>{const t=ev.clipboardData.getData('text/plain');if(/[\r\n]/.test(t)){ev.preventDefault();if(key==='raw'&&row.kind==='body')insertLines(t.split(/\r\n?|\n/));else document.execCommand('insertText',false,t.replace(/\s+/g,' '))}};
  return e
}
function colorAt(s,a,b,ci){const mk=c=>c===null?'\uE007':String.fromCharCode(0xE100+c),st=Z0();let o='',n=0,inR=false;
 for(const ch of s){if(!applyM(st,ch)){if(!inR&&n===a){o+=mk(ci);inR=true}if(inR&&n===b){o+=mk(st.c);inR=false}o+=ch;n++;continue}
  const c=ch.charCodeAt(0);if(inR&&(ch==='\uE007'||(c>=0xE100&&c<0xE200)))continue;o+=ch}
 if(inR)o+=mk(st.c);return o}
function selectionOffsets(field){
  const sel=getSelection();
  if(!sel.rangeCount)return null;
  const rg=sel.getRangeAt(0);
  if(!field.contains(rg.startContainer)||!field.contains(rg.endContainer))return null;
  const prefix=rg.cloneRange();
  prefix.selectNodeContents(field);
  prefix.setEnd(rg.startContainer,rg.startOffset);
  const start=prefix.toString().length;
  return {start,end:start+rg.toString().length}
}
function paragraphTools(el,row,i){
  const field=el.querySelector('[contenteditable]');
  const bar=document.createElement('span');
  bar.className='ctl';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','अनुच्छेद सम्पादन');
  function button(icon,label,action,disabled=false){
    const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label);
    b.textContent=icon;b.disabled=disabled;
    b.onmousedown=e=>e.preventDefault();
    b.onclick=e=>{e.stopPropagation();select(i);$('msg').textContent='';action()};
    bar.append(b);return b
  }
  function change(fn){checkpoint();fn();render()}
  const level=row.level||0;
  if(row.number&&level>0)button('◀','नम्बर एक तह माथि',()=>change(()=>row.level=level-1));
  if(level<5)button('▶','नम्बर एक तह तल',()=>change(()=>{row.level=row.number?level+1:0;row.number=true}));
  button('#','नम्बर थप्नुहोस् वा हटाउनुहोस्',()=>change(()=>{row.number=!row.number;row.level=0})).setAttribute('aria-pressed',String(row.number));
  if(row.kind==='body'&&rows[i-1]?.kind==='body')button('⇡','अघिल्लो अनुच्छेदसँग जोड्नुहोस्',()=>change(()=>{
    rows[i-1].raw+=' '+row.raw;rows.splice(i,1);active=i-1
  }));
  if(row.kind==='body')button('✂','कर्सर भएको ठाउँमा अनुच्छेद छुट्याउनुहोस्',()=>{
    const at=selectionOffsets(field)?.start;
    if(!(at>0&&at<pl(row.raw).length)){$('msg').textContent='पहिले अनुच्छेदभित्र छुट्याउने ठाउँमा कर्सर राख्नुहोस्।';return}
    change(()=>{const next={...row,raw:sliceMarked(row.raw,at,Infinity)};row.raw=sliceMarked(row.raw,0,at);rows.splice(i+1,0,next);active=i+1})
  });
  for(const [label,color] of [['छानिएको पाठ रातो बनाउनुहोस्','FF0000'],['छानिएको पाठ कालो बनाउनुहोस्','000000']]){
    const b=button('',label,()=>{
      const at=selectionOffsets(field);
      if(!at||at.start===at.end){$('msg').textContent='यस अनुच्छेदमा रङ बदल्ने पाठ छान्नुहोस्।';return}
      change(()=>row.raw=colorAt(row.raw,at.start,at.end,reg(COL,color)))
    });
    const sw=document.createElement('span');sw.className='sw '+(color==='FF0000'?'r':'k');b.append(sw)
  }
  button('⇥','पहिलो पङ्क्तिमा ट्याब थप्नुहोस्',()=>change(()=>row.tab=true),row.tab);
  button('⇤','पहिलो पङ्क्तिको ट्याब हटाउनुहोस्',()=>change(()=>row.tab=false),!row.tab);
  button('✎','अनुच्छेदको पाठ सम्पादन गर्नुहोस्',()=>{field.focus();getSelection().selectAllChildren(field)});
  return bar
}

function render(){
  const out=$('out');out.replaceChildren();out.style.fontFamily='"'+$('font').value+'","Nirmala UI",sans-serif';out.style.fontSize=$('size').value+'pt';
  const counts=Array(6).fill(0);
  rows.forEach((row,i)=>{
    const el=document.createElement('div');el.className='row '+row.kind+' '+({header:'c b',subject:'c b u',title:'c b u',body:'j',signature:'r'}[row.kind]||'');
    if(row.kind==='signature'&&rows[i-1]?.kind==='signature')el.style.marginTop=0;
    if(i===active)el.classList.add('selected');el.onclick=()=>select(i);
    if(row.number){const n=document.createElement('span');const level=row.level||0;
      for(let parent=0;parent<level;parent++)if(!counts[parent])counts[parent]=1;
      counts[level]++;counts.fill(0,level+1);
      n.textContent=counts.slice(0,level+1).map(dev).join('.')+(level?' ':'. ');
      if(level)el.style.marginLeft=(level*0.5)+'cm';el.append(n)}
    if(row.tab){const spacer=document.createElement('span');spacer.style.cssText='display:inline-block;width:1.27cm;flex:none';el.append(spacer)}
    el.append(editable(row,i,'raw'));if(row.kind==='party'){const dots=document.createElement('span');dots.className='leader';el.append(dots,editable(row,i,'role'))}
    el.append(paragraphTools(el,row,i));out.append(el)
  });
  if(!rows.length)out.textContent='पूर्वावलोकन हेर्न मस्यौदा वा नमुना छान्नुहोस्।';controls()
}
$('undo').onclick=()=>restore(history,future);$('redo').onclick=()=>restore(future,history);
document.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>sample(b.dataset.template));
for(const id of ['font','size','nfont'])$(id).onchange=render;
async function loadFile(file){
  const token=++generation;
  try{const t=await readAny(file);if(token!==generation)return;loadText(t,file.name);RECENT=[file,...RECENT.filter(f=>f.name!==file.name)].slice(0,5);showRecent();await idbSave(file).catch(()=>{})}
  catch(e){if(token===generation)$('msg').textContent=e.message}
}
$('f').onchange=e=>{if(e.target.files[0])loadFile(e.target.files[0]);e.target.value=''};
$('rec').onchange=e=>{if(e.target.value!=='')loadFile(RECENT[Number(e.target.value)]);e.target.value=''};
idbAll().then(a=>{if(RECENT.length)return;RECENT=a.sort((x,y)=>y.t-x.t).slice(0,5).map(x=>new File([x.blob],x.name,{lastModified:x.lastModified}));showRecent()}).catch(()=>{});
for(const ev of ['dragover','drop','dragleave'])$('drop').addEventListener(ev,e=>{e.preventDefault();$('drop').classList.toggle('on',ev==='dragover');if(ev==='drop'&&e.dataTransfer.files[0])loadFile(e.dataTransfer.files[0])});
const xml=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main', rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
function wordRun(segment,bold,underline){
  const font=xml($('font').value),size=Number($('size').value)*2;
  const props='<w:rFonts w:ascii="'+font+'" w:hAnsi="'+font+'" w:cs="'+font+'"/>'+
    (bold||segment.b?'<w:b/><w:bCs/>':'')+(segment.i?'<w:i/><w:iCs/>':'')+
    (/^[0-9A-F]{6}$/i.test(segment.c)?'<w:color w:val="'+segment.c+'"/>':'')+
    '<w:sz w:val="'+size+'"/><w:szCs w:val="'+size+'"/>'+(underline||segment.u?'<w:u w:val="single"/>':'')+
    (segment.h?'<w:shd w:val="clear" w:fill="'+xml(hlHex(segment.h))+'"/>':'');
  const text=segment.s.split('\t').map(t=>'<w:t xml:space="preserve">'+xml(t)+'</w:t>').join('<w:tab/>');
  return '<w:r><w:rPr>'+props+'</w:rPr>'+text+'</w:r>'
}
function wordParagraph(row,i){
  const k=row.kind,center=['title','header','subject'].includes(k);
  const alignment=center?'center':k==='signature'?'right':k==='body'?'both':'left';
  const numbered=row.number?'<w:numPr><w:ilvl w:val="'+(row.level||0)+'"/><w:numId w:val="1"/></w:numPr>':'';
  const tabs=(row.tab?'<w:tab w:val="left" w:pos="720"/>':'')+(k==='party'?'<w:tab w:val="right" w:leader="dot" w:pos="9240"/>':'');
  const before=k==='signature' && rows[i-1]?.kind!=='signature'?280:0;
  const props=numbered+(tabs?'<w:tabs>'+tabs+'</w:tabs>':'')+'<w:spacing w:before="'+before+'" w:after="0" w:line="276" w:lineRule="auto"/><w:jc w:val="'+alignment+'"/>';
  let runs=row.tab?'<w:r><w:tab/></w:r>':'';
  runs+=segs(row.raw).map(g=>wordRun(g,center,k==='subject'||k==='title')).join('');
  if(k==='party')runs+='<w:r><w:tab/></w:r>'+wordRun({s:row.role});
  return '<w:p><w:pPr>'+props+'</w:pPr>'+runs+'</w:p>'
}
async function buildOrder(){
  const zip=new JSZip(),hasNumbers=rows.some(r=>r.number);
  const types='application/vnd.openxmlformats-officedocument.wordprocessingml.';
  zip.file('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="'+types+'document.main+xml"/>'+(hasNumbers?'<Override PartName="/word/numbering.xml" ContentType="'+types+'numbering+xml"/>':'')+'</Types>');
  const relationships=(kind,target)=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+kind+'" Target="'+target+'"/></Relationships>';
  zip.file('_rels/.rels',relationships('officeDocument','word/document.xml'));
  zip.file('word/document.xml','<w:document xmlns:w="'+W+'"><w:body>'+rows.map(wordParagraph).join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:left="1531" w:right="1134" w:bottom="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>');
  if(hasNumbers){
    const font=xml($('nfont').value);
    zip.file('word/_rels/document.xml.rels',relationships('numbering','numbering.xml'));
    zip.file('word/numbering.xml','<w:numbering xmlns:w="'+W+'"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="multilevel"/>'+Array.from({length:6},(_,level)=>{
      const pattern=Array.from({length:level+1},(_,i)=>'%'+(i+1)).join('.')+(level?'':'.');
      return '<w:lvl w:ilvl="'+level+'"><w:start w:val="1"/><w:numFmt w:val="hindiNumbers"/><w:suff w:val="space"/><w:lvlText w:val="'+pattern+'"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="'+(level*283)+'"/></w:pPr><w:rPr><w:rFonts w:ascii="'+font+'" w:hAnsi="'+font+'" w:cs="'+font+'"/></w:rPr></w:lvl>'
    }).join('')+'</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>')
  }
  return zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
$('dl').onclick=async()=>{try{const name=(ORIG||'आदेश').replace(/\.(docx?|rtf|txt)$/i,'')+'.docx',blob=await buildOrder(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}catch(e){$('msg').textContent=e.message}};
render();

