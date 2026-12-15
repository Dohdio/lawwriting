'use strict';
const $ = id => document.getElementById(id);
const icons = {
  briefcase:'M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2ZM8 7V5q0-2 2-2h4q2 0 2 2v2M2 12q10 4 20 0M12 13v3',
  close:'M6 6l12 12M18 6L6 18', left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  bookmark:'M6 21V5q0-2 2-2h8q2 0 2 2v16l-6-4z',
  panel:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM9 3v18',
  check:'M5 12l4 4L19 6',
  save:'M5 3h11l5 5v11q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM8 3v6h8V3M7 21v-8h10v8',
  expand:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5',shrink:'M8 4v5H3M21 9h-5V4M16 20v-5h5M3 15h5v5',
  gear:'M10 2h4l.7 2.4 2 .9L19 4l2.3 3.6-1.7 2 .1 2.3 2.1 1.5-1.4 4-2.6-.2-1.6 1.5-.1 2.4-4.1.9-1.2-2.2-2.2-.6-2.2 1.1-3-3.1 1.2-2.3-.6-2.1-2-1.4 1-4 2.6-.1L7 5.6 7.2 4 9 4.3ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 0 1 6.6 0Z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  file:'M6 2h8l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM13 3v5h5M8 12h7M8 16h5',
  keyboard:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15.5h8',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',enter:'M20 5v9H4m5-5-5 5 5 5',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9v.3',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 5 2.2Q12 12.5 12 14m0 3v.1'
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name]); svg.append(path);
  return svg;
}
function node(tag,text='',style='') {
  const el=document.createElement(tag);
  el.className=style; el.textContent=text;
  return el;
}
function action(text,fn,style='outline') {
  const el=node('button',text,style);
  el.onclick=fn; return el;
}
function label(el,s) { el.title=s; el.setAttribute('aria-label',s); }
for(const el of document.querySelectorAll('[data-icon]')) {
  el.prepend(icon(el.dataset.icon));
  if(el.ariaLabel) el.title=el.ariaLabel;
}
const kinds=['법률','시행령','시행규칙'];
const shortcuts={'ㆍ':'.','·':'.','“':'"','”':'"','「':'[','」':']','［':'[','］':']','×':'*','\u00a0':' '};
for(const [i,c] of [...'①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'].entries()) shortcuts[c]=String(i+1);
shortcuts['㉟']='35';
for(const c of 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ') shortcuts[c]=c.normalize('NFKC');
const sha='@@SHA@@';
const input=$('input'), modal=$('modal'), box=$('modalBody'), narrow=matchMedia('(max-width:980px)');
let docs,doc,article,line,bookmarksOnly=false,composing=false,queuedEnter=false,timer;
const prefs={size:20,easy:true,preview:true};
const progressKey='work:progress:v3', autoKey='work:autosave', autoSave=$('autoSave');
let feedbackTimer, tracking=false;
function notifyProgress(message,failure=false) {
  const el=$('feedback');
  clearTimeout(feedbackTimer);
  el.classList.toggle('failure',failure);
  el.hidden=false;
  el.textContent=message;
  feedbackTimer=setTimeout(()=>{el.hidden=true;},failure?5000:2200);
}
function storedProgress() {
  const data=JSON.parse(localStorage.getItem(progressKey));
  return data?.records && typeof data.records==='object' ? data : {records:{}};
}
function restoreProgress() {
  autoSave.checked=false;
  try {
    autoSave.checked=localStorage.getItem(autoKey)==='on';
    const {active,records}=storedProgress();
    for(const d of docs) {
      const record=records[d.sha];
      if(!record || !Array.isArray(record.done)) continue;
      if(Number.isInteger(record.id) && d.steps[record.id]) d.state.id=record.id;
      for(const id of record.done) {
        if(Number.isInteger(id) && d.steps[id]) d.state.done[id]=true;
      }
    }
    return Math.max(0,docs.findIndex(d=>d.sha===active));
  } catch {
    autoSave.checked=false;
    notifyProgress('저장된 진도를 불러올 수 없습니다. 브라우저의 저장 설정을 확인해 주세요.',true);
    return 0;
  }
}
function saveProgress(manual=false) {
  if(!tracking || (!manual && !autoSave.checked)) return;
  try {
    // Only persist document and paragraph identifiers. Never serialize typed text.
    const records={};
    for(const d of docs) {
      const done=Object.keys(d.state.done).map(Number);
      if(d===doc || d.state.id || done.length) records[d.sha]={id:d.state.id,done};
    }
    localStorage.setItem(progressKey,JSON.stringify({active:doc.sha,records}));
    if(manual) notifyProgress('완료한 문단과 현재 위치를 저장했습니다.');
    return true;
  } catch {
    notifyProgress('진도를 저장하지 못했습니다. 브라우저의 저장 설정을 확인해 주세요.',true);
    return false;
  }
}
autoSave.onchange=()=>{
  try {
    localStorage.setItem(autoKey,autoSave.checked?'on':'off');
    if(autoSave.checked) {
      if(saveProgress()) notifyProgress('자동 저장을 켰습니다.');
    } else notifyProgress('자동 저장을 껐습니다. 기존 진도는 유지됩니다.');
  } catch {
    autoSave.checked=false;
    notifyProgress('이 브라우저에서 자동 저장 설정을 저장할 수 없습니다.',true);
  }
  input.focus({preventScroll:true});
};
$('saveProgress').onclick=()=>{saveProgress(true);input.focus({preventScroll:true});};
function resetProgress(all) {
  try {
    if(all) localStorage.removeItem(progressKey);
    else {
      const data=storedProgress();
      delete data.records[doc.sha];
      if(data.active===doc.sha) data.active=Object.keys(data.records)[0];
      if(Object.keys(data.records).length) localStorage.setItem(progressKey,JSON.stringify(data));
      else localStorage.removeItem(progressKey);
    }
  } catch {
    modal.close();
    notifyProgress('저장된 진도를 초기화하지 못했습니다.',true);
    return;
  }
  for(const d of all?docs:[doc]) {
    d.state={id:0,done:{},marks:d.state.marks,drafts:{}};
  }
  modal.close();
  tracking=false;
  selectDoc(all?0:docs.indexOf(doc));
  tracking=true;
  document.body.classList.remove('open');
  window.scrollTo(0,0);
  notifyProgress((all?'전체 문서':'현재 문서')+'의 진도를 초기화했습니다.');
}
function confirmReset() {
  openModal('진도 초기화');
  const scope=node('select');
  scope.setAttribute('aria-label','초기화할 범위');
  scope.append(new Option('현재 문서 · '+doc.lines[1],'current'),new Option('전체 문서 18개','all'));
  const row=node('div','','row resetActions');
  row.append(action('취소',()=>modal.close()),action('초기화',()=>resetProgress(scope.value==='all'),'outline confirm'));
  box.append(scope,node('p','선택한 문서의 완료 기록과 이어 쓸 위치, 입력 중인 내용이 지워집니다. 이 작업은 되돌릴 수 없습니다.'),row);
  scope.focus();
}
$('resetProgress').onclick=confirmReset;
async function hash(bytes) {
  const result=await crypto.subtle.digest('SHA-256',bytes);
  return [...new Uint8Array(result)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
// Filter only the editorial formats used in these HWP files. Keep the original view intact.
function practiceText(raw,previous='') {
  const t=raw.trim();
  if(/^\[(?:전문개정|본조신설|제목개정) \d{4}\. \d+\. \d+\.\]$/.test(t)) return '';
  if(/^\[(?:종전 )?제.+이동 <\d{4}\. \d+\. \d+\.>\]?$/.test(t)) return '';
  // One relocation note has its closing bracket in a separate HWP paragraph.
  if(t===']' && /^\s*\[제.+이동 <\d{4}\. \d+\. \d+\.>$/.test(previous)) return '';
  if(t.startsWith('부칙')) return t.replace(/(<제\d+호), \d{4}\. \d+\. \d+\.>/,'$1>');
  return t.replace(/\s*<(?:(?:개정|신설) )?\d{4}\. \d+\. \d+\.(?:, \d{4}\. \d+\. \d+\.)*>$/,'');
}
function indexDocument(d) {
  Object.freeze(d.lines); Object.freeze(d.figures);
  d.articles=[]; d.steps=[];
  let group='본문', chapter='', current;
  for(const [idx,raw] of d.lines.entries()) {
    const t=practiceText(raw,d.lines[idx-1]);
    if(!t) {
      if(d.figures[idx]) d.steps.at(-1).figure=d.figures[idx];
      continue;
    }
    // Omit only standalone deletion notices. Never renumber the remaining provisions.
    if(/^제\d+조(?:의\d+)?\s+삭제$/.test(t)) continue;
    if(/^제\d+장/.test(t)) {chapter=group=t.split(' <')[0]; continue;}
    if(/^제\d+절/.test(t)) {
      group=[chapter.split(' ')[0],t.split(' <')[0]].filter(Boolean).join(' · ');
      continue;
    }
    const isEnd=t.startsWith('부칙');
    const match=t.match(/^(제\d+조(?:의\d+)?)/);
    if(isEnd || (group!=='부칙' && match)) {
      if(isEnd) group='부칙';
      const num=isEnd?'부칙':match[1];
      let title=num;
      if(!isEnd && t[num.length]==='(') {
        let depth=0;
        for(let k=num.length;k<t.length;k++) {
          if(t[k]==='(') depth++;
          if(t[k]===')' && --depth===0) {title=t.slice(0,k+1);break;}
        }
      } else if(!isEnd) title=t.split(' <')[0];
      const desc=isEnd?t.slice(2).trim():title.slice(num.length).replace(/^\(|\)$/g,'').trim();
      current={group,num,title,desc,at:d.articles.length,steps:[],start:idx};
      d.articles.push(current);
    }
    if(!current) continue;
    const split=t.indexOf('①');
    const pieces=split>0 && match ? [t.slice(0,split).trimEnd(),t.slice(split)] : [t];
    for(const text of pieces) {
      if(/^(?:[①-⑳]|(?:\d+(?:의\d+)?|[가-힣])\.)\s+삭제$/.test(text)) continue;
      const step={text,idx,id:d.steps.length,a:current.at,pos:current.steps.length};
      current.steps.push(step); d.steps.push(step);
    }
  }
  d.state={id:0,done:{},marks:{},drafts:{}};
}
function selectDoc(which) {
  doc=docs[which];
  $('law').value=doc.family; $('law').title=doc.family;
  [...$('tabs').children].forEach((b,i)=>{
    b.classList.toggle('active',i===doc.kind);
    b.setAttribute('aria-pressed',String(i===doc.kind));
    b.onclick=()=>selectDoc(docs.findIndex(d=>d.family===doc.family && d.kind===i));
  });
  $('query').value=''; bookmarksOnly=false;
  go(doc.state.id,false,narrow.matches && document.body.classList.contains('open'));
}
function renderToc(scroll) {
  const q=$('query').value.trim().toLowerCase().replace(/\s/g,'');
  const nav=$('toc'), old=nav.scrollTop;
  nav.replaceChildren();
  let group='',list,n=0;
  $('onlyMarks').setAttribute('aria-pressed',bookmarksOnly);
  $('tocTitle').textContent=bookmarksOnly?'책갈피':'조문 목차';
  for(const a of doc.articles) {
    const marked=doc.state.marks[a.at];
    if(bookmarksOnly && !marked) continue;
    const hits=q?a.steps.filter(s=>s.text.toLowerCase().replace(/\s/g,'').includes(q)):[];
    if(q && !hits.length) continue;
    if(group!==a.group) {
      group=a.group;
      const content=node('div');
      const head=action('',()=>{
        content.hidden=!content.hidden;
        head.firstChild.replaceWith(icon(content.hidden?'right':'down'));
        head.setAttribute('aria-expanded',!content.hidden);
      },'group row');
      head.setAttribute('aria-expanded','true');
      head.append(icon('down'),node('span',group)); head.title=group;
      list=content;
      nav.append(head,list);
    }
    n++;
    const btn=action('',()=>go((hits[0] || a.steps[0]).id),'item row');
    btn.title=a.title+(q?'\n'+hits[0].text:'');
    btn.append(node('small',a.num),node('span',a.desc));
    if(a===article) {
      btn.classList.add('selected');btn.setAttribute('aria-current','true');
    }
    if(marked) btn.append(icon('bookmark'));
    else if(a.steps.every(s=>doc.state.done[s.id])) btn.append(icon('check'));
    list.append(btn);
  }
  $('total').textContent=n;
  if(!n) nav.append(node('p',q?'검색 결과가 없습니다.':'표시한 책갈피가 없습니다.','notice'));
  nav.scrollTop=old;
  if(scroll) {
    const b=nav.querySelector('.selected');
    if(b && (b.offsetTop-nav.offsetTop<old || b.offsetTop-nav.offsetTop+b.offsetHeight>old+nav.clientHeight))
      nav.scrollTop=b.offsetTop-nav.offsetTop-70;
  }
}
function progress() {
  const done=Object.keys(doc.state.done).length, total=doc.steps.length;
  $('bar').max=total; $('bar').value=done;
  $('percent').textContent=Math.floor(100*done/total)+'%';
  $('done').textContent=done+' / '+total+' 문단 완료';
}
function showFigure(data,parent) {
  if(!data) return;
  const img=node('img');img.src='data:image/gif;base64,'+data;
  img.alt='원본 문서의 계산식';parent.append(img);
}
function go(id,focus=true,keepOpen=false) {
  if(!doc.steps[id]) return;
  composing=false;queuedEnter=false;clearTimeout(timer);
  line=doc.steps[id];article=doc.articles[line.a];doc.state.id=id;
  if(!keepOpen) document.body.classList.remove('open');
  $('crumb').replaceChildren(node('span',doc.family),icon('right'),node('span',kinds[doc.kind]),icon('right'),node('span',article.group));
  $('title').textContent=article.title;
  $('mark').setAttribute('aria-pressed',!!doc.state.marks[line.a]);
  label($('mark'),doc.state.marks[line.a]?'책갈피 해제':'책갈피 추가');
  $('prev').disabled=!line.a;
  $('next').disabled=line.a===doc.articles.length-1;
  $('up').disabled=id===0;
  $('down').disabled=id===doc.steps.length-1;
  $('place').replaceChildren(node('b',String(line.pos+1)),' / '+article.steps.length+' 문단');
  $('figure').replaceChildren(); showFigure(line.figure,$('figure'));
  input.value=doc.state.drafts[id]||'';
  $('passage').scrollTop=0;
  refresh(); progress(); renderToc(true);
  saveProgress();
  if(focus){window.scrollTo(0,0);input.focus({preventScroll:true});}
}
const neighbors=[$('lookback'),$('lookahead')];
function expandContext(panel,expanded) {
  const toggle=panel.querySelector('button');
  panel.classList.toggle('expanded',expanded);
  toggle.setAttribute('aria-expanded',expanded);
  label(toggle,panel.querySelector('.contextLabel').textContent+(expanded?' 접기':' 펼치기'));
}
for(const panel of neighbors) {
  panel.querySelector('button').onclick=()=>expandContext(panel,!panel.classList.contains('expanded'));
}
function fitContext() {
  for(const panel of neighbors) {
    if(panel.hidden || panel.classList.contains('expanded')) continue;
    const text=panel.querySelector('.contextText');
    panel.querySelector('button').hidden=text.scrollHeight<=text.clientHeight+1;
  }
}
function refresh() {
  document.documentElement.style.setProperty('--size',prefs.size+'px');
  const next=doc.steps[line.id+1];
  const adjacent=[doc.steps[line.id-1],next];
  neighbors.forEach((panel,i)=>{
    panel.querySelector('.contextText').textContent=adjacent[i]?.text||'';
    panel.hidden=!prefs.preview || !adjacent[i];
    expandContext(panel,false);
  });
  fitContext();
  $('enterText').textContent=!next?'문서 확인':next.a!==line.a?'다음 조문':'다음 문단';
  update();
}
// Keep native textarea editing and Korean IME while painting the same text behind it.
function syncInk() {
  const ink=$('ink');
  ink.style.width=input.clientWidth+'px';
  ink.scrollTop=input.scrollTop;
}
input.addEventListener('scroll',syncInk);
function resize(showError=false) {
  const y=input.scrollTop;
  input.style.height='auto';input.style.height=input.scrollHeight+'px';
  input.scrollTop=input.selectionEnd===input.value.length?input.scrollHeight:y;
  const passage=$('passage');
  syncInk();
  const current=showError && passage.querySelector('.bad') || passage.querySelector('.cur');
  if(!current) passage.scrollTop=passage.scrollHeight;
  else if(passage.scrollHeight>passage.clientHeight) {
    const rect=current.getBoundingClientRect(),area=passage.getBoundingClientRect();
    if(rect.top<area.top || rect.bottom>area.bottom)
      passage.scrollTop+=rect.top+rect.height/2-area.top-area.height/2;
  }
}
// Match literal characters first. Only the expected symbol may accept its listed alias.
function compare(text,value,easy) {
  let i=0,j=0;
  while(i<text.length && j<value.length) {
    if(text[i]===value[j]) {i++;j++;continue;}
    const alt=(easy || text[i]==='\u00a0') && shortcuts[text[i]];
    if(alt && value.startsWith(alt,j)) {i++;j+=alt.length;continue;}
    if(alt && alt.startsWith(value.slice(j))) return {i,j,partial:true};
    break;
  }
  return {i,j,ok:i===text.length && j===value.length,wrong:j<value.length};
}
// Wrap each real space once. CSS draws the marker without inserting any text.
function passageRun(value,style='') {
  const run=node('span','',style);
  for(const part of value.split(/([ \u00a0])/)) {
    if(part) run.append(part===' ' || part==='\u00a0' ? node('span',part,'gap') : part);
  }
  return run;
}
function paintTyping(text,value) {
  const passage=$('passage'), ink=$('ink');
  passage.replaceChildren(); ink.replaceChildren();
  let a=0,b=0;
  while(b<value.length && a<text.length) {
    const part=compare(text.slice(a),value.slice(b),prefs.easy);
    if(part.i) {
      passage.append(passageRun(text.slice(a,a+part.i),'good'));
      ink.append(node('span',value.slice(b,b+part.j),'good'));
      a+=part.i; b+=part.j;
    }
    if(!part.wrong || a===text.length) break;
    // A composing syllable may still change. Keep earlier errors visible.
    const color=composing && b===input.selectionEnd-1?'':'bad';
    passage.append(passageRun(text[a++],color));
    ink.append(node('span',value[b++],color));
  }
  if(a<text.length) passage.append(passageRun(text[a],'cur'),passageRun(text.slice(a+1)));
  if(b<value.length) ink.append(node('span',value.slice(b),a===text.length?'bad':''));
  return a;
}
function update(requested=false) {
  const t=line.text,v=input.value;
  const {i,j,ok,wrong}=compare(t,v,prefs.easy);
  const bad=wrong && !composing;
  const entered=paintTyping(t,v);
  $('count').textContent=entered+' / '+t.length+'자';
  $('status').className=bad?'wrong':'';
  $('status').textContent=ok?'원문과 일치':bad?(i<t.length?(i+1)+'번째 글자 확인':'끝에 글자가 더 있습니다'):
    requested?'남은 원문을 입력해 주세요.':'';
  if(requested && bad) input.setSelectionRange(j,j+1);
  const hints=$('hints');
  const symbols=[...new Set([...t].filter(c=>shortcuts[c] && c!=='\u00a0'))];
  const hanja=t.slice(i).match(/^[\u3400-\u9fff\uf900-\ufaff]+/);
  const hintKey=JSON.stringify([prefs.easy,symbols,hanja?.[0]]);
  if(hints.dataset.key!==hintKey) {
    hints.dataset.key=hintKey; hints.replaceChildren();
    if(hanja) {
      const b=action(hanja[0]+' 입력 (F2)',()=>insert(hanja[0]),'');
      hints.append(b);
    } else if(symbols.length) {
      hints.append(node('span','기호 입력'));
      for(const c of symbols) {
        const btn=action(prefs.easy?c+' → '+shortcuts[c]:c,()=>insert(c),'');
        btn.title='원문 기호 '+c+' 입력';hints.append(btn);
      }
    }
  }
  resize(requested && bad);
}
function onInput() {
  if(input.value) doc.state.drafts[line.id]=input.value;
  else delete doc.state.drafts[line.id];
  update();
}
function insert(value) {
  input.focus();
  input.setRangeText(value,input.selectionStart,input.selectionEnd,'end');
  onInput();
}
function submit() {
  if(composing) return;
  input.focus({preventScroll:true});
  if(!compare(line.text,input.value,prefs.easy).ok) {
    update(true);
    const cur=$('passage').querySelector('.bad,.cur');
    if(cur && cur.getBoundingClientRect().top<0) cur.scrollIntoView({block:'center'});
    return;
  }
  doc.state.done[line.id]=true; delete doc.state.drafts[line.id];
  if(doc.steps[line.id+1]) return go(line.id+1);
  progress();renderToc(false);input.value='';update();
  saveProgress();
  const missing=doc.steps.find(s=>!doc.state.done[s.id]);
  openModal(missing?'마지막 문단 완료':'문서 필사 완료');
  box.append(node('p',doc.lines[1]),node('p',$('done').textContent),
    action(missing?'미완료 문단으로 이동':'처음부터 다시 읽기',()=>{modal.close();go(missing?.id??0);}));
}
input.oninput=onInput;
input.addEventListener('compositionstart',()=>{composing=true;});
input.addEventListener('compositionend',()=>{
  composing=false;
  if(queuedEnter) {
    queuedEnter=false;
    timer=setTimeout(submit,0);
  } else setTimeout(()=>update(),0);
});
input.onkeydown=e=>{
  if(e.key==='Enter' || e.code==='Enter' || e.code==='NumpadEnter') {
    if(e.repeat) {e.preventDefault();return;}
    if(e.isComposing || composing) {queuedEnter=true;return;}
    clearTimeout(timer);e.preventDefault();submit();
  }
  if(e.key==='F2' && !composing) {
    e.preventDefault();
    const {i}=compare(line.text,input.value,prefs.easy);
    const h=line.text.slice(i).match(/^[\u3400-\u9fff\uf900-\ufaff]+/);
    if(h) insert(h[0]);
  }
};
input.onbeforeinput=e=>{
  if(['insertParagraph','insertLineBreak'].includes(e.inputType)) {
    e.preventDefault();
    if(!composing) {clearTimeout(timer);submit();}
  }
};
$('enter').onclick=submit;
$('retry').onclick=()=>{input.value='';onInput();input.focus();};
$('prev').onclick=()=>go(doc.articles[line.a-1].steps[0].id);
$('next').onclick=()=>go(doc.articles[line.a+1].steps[0].id);
$('up').onclick=()=>go(line.id-1);
$('down').onclick=()=>go(line.id+1);
$('mark').onclick=()=>{
  const marks=doc.state.marks;
  if(marks[line.a]) delete marks[line.a]; else marks[line.a]=true;
  $('mark').setAttribute('aria-pressed',!!marks[line.a]);
  label($('mark'),marks[line.a]?'책갈피 해제':'책갈피 추가');
  renderToc(false);
};
$('onlyMarks').onclick=()=>{bookmarksOnly=!bookmarksOnly;renderToc(false);};
$('query').oninput=()=>renderToc(false);
$('query').onkeydown=e=>{
  if(e.key==='Enter' && !e.isComposing) $('toc').querySelector('.item')?.click();
};
$('law').onchange=()=>selectDoc(docs.findIndex(d=>d.family===$('law').value && d.kind===doc.kind));
$('toggleSide').onclick=()=>{
  document.body.classList.toggle(narrow.matches?'open':'closed');
  resize();fitContext();renderToc(true);
};
$('scrim').onclick=$('closeSide').onclick=()=>document.body.classList.remove('open');
$('focus').onclick=()=>{
  document.body.classList.remove('open');
  const on=document.body.classList.toggle('focus');
  $('focus').replaceChildren(icon(on?'shrink':'expand'),node('span',on?'집중 모드 종료':'집중 모드'));
  resize(); fitContext(); input.focus({preventScroll:true});
};
window.onresize=()=>{if(line) {resize();fitContext();}};
document.addEventListener('keydown',e=>{
  if(!line || modal.open || e.isComposing) return;
  if((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.code==='KeyS') {
    e.preventDefault();saveProgress(true);return;
  }
  if(e.key==='Escape') {
    if(document.body.classList.contains('focus')) $('focus').click();
    else document.body.classList.remove('open');
  }
  if(e.altKey || e.ctrlKey || e.metaKey) return;
  if(e.key==='F4') {e.preventDefault();$('focus').click();}
  if(e.key==='/' && e.target!==input && e.target!==$('query')) {
    e.preventDefault();
    if(document.body.classList.contains('focus')) $('focus').click();
    document.body.classList.remove('closed');
    if(narrow.matches) document.body.classList.add('open');
    resize();fitContext();$('query').focus();
  }
});
function openModal(title,wide=false) {
  $('modalTitle').textContent=title;
  modal.classList.toggle('wide',wide); box.replaceChildren();
  if(!modal.open) modal.showModal();
  box.scrollTop=0;
}
$('dismiss').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close();};
modal.onclose=()=>input.focus({preventScroll:true});
$('place').onclick=()=>{
  openModal(article.title+' · 문단 선택',true);
  for(const s of article.steps) {
    const btn=action((s.pos+1)+'.  '+s.text,()=>{modal.close();go(s.id);},'pick'+(s===line?' selected':''));
    btn.title=s.text;box.append(btn);
  }
  box.querySelector('.selected')?.scrollIntoView({block:'nearest'});
};
$('source').onclick=()=>{
  openModal('원문 보기',true);
  box.append(node('strong',doc.lines[1]),node('small',doc.lines[2]));
  const jump=action('현재 문단으로 이동',()=>box.querySelector('.here')?.scrollIntoView({block:'center'}));
  const start=action('맨 위로',()=>{box.scrollTop=0;});
  const controls=node('div','','row');
  controls.append(jump,start);box.append(controls);
  for(const [idx,raw] of doc.lines.entries()) {
    const p=node('p',raw,'original'+(idx===line.idx?' here':''));
    box.append(p);showFigure(doc.figures[idx],box);
  }
  jump.click();
};
$('guide').onclick=()=>{
  openModal('입력 도움말');
  for(const [heading,message] of [
    ['문단 이동','입력이 원문과 일치할 때 Enter를 누르면 다음 문단이 열립니다. 맞은 글자는 원문에서 파란색, 입력칸에서 검정색으로 표시됩니다. 오타는 빨간색으로 표시됩니다. 화살표로 이동한 문단은 자동으로 완료되지 않습니다.'],
    ['진도 저장','저장 버튼이나 Ctrl+S로 완료한 문단과 현재 위치를 저장합니다. 자동 저장을 켜면 문단을 완료하거나 이동할 때마다 저장합니다. 다시 열면 저장한 문단에서 빈 입력칸으로 시작합니다.'],
    ['기호와 한자','간편 입력을 켜면 ①은 1, ⑪은 11, ㆍ와 ·는 마침표(.), 「 」는 [ ], “ ”는 영문 큰따옴표("), ×는 *, Ⅲ은 III로 입력해도 됩니다. 아래 기호 버튼을 누르면 원문 기호가 입력됩니다. 한자 차례에는 F2 또는 한자 버튼으로 원문 한자를 넣을 수 있습니다.'],
    ['원문과 공백','개정 이력과 해당 날짜는 필사에서 제외합니다. 원문 보기에서 모든 표기를 확인할 수 있습니다. 문단 양끝의 여백은 입력하지 않고 문장 안의 띄어쓰기는 그대로 입력합니다. 부칙의 줄 바꿈 방지 공백은 일반 공백으로 입력할 수 있습니다.'],
    ['단축키','F4로 집중 모드를 전환하고 Esc로 닫습니다. 입력칸 밖에서 / 키를 누르면 조문을 검색합니다.']
  ]) box.append(node('strong',heading),node('p',message));
};
function settings() {
  openModal('설정');
  const size=node('div','글자 크기','setting row'), ctrls=node('div','','row'), number=node('span',prefs.size+'px');
  function change(amount) {
    prefs.size=Math.max(16,Math.min(28,prefs.size+amount));
    number.textContent=prefs.size+'px';refresh();
  }
  ctrls.append(action('−',()=>change(-1)),number,action('+',()=>change(1)));
  size.append(ctrls);box.append(size);
  for(const [key,title] of [['easy','기호 간편 입력'],['preview','이전·다음 문단 표시']]) {
    const lab=node('label',title,'setting row'), check=node('input');
    check.type='checkbox';check.checked=prefs[key];
    check.onchange=()=>{prefs[key]=check.checked;refresh();};
    lab.append(check);box.append(lab);
  }
  box.append(node('h3','필사 진도'),
    node('p','이 브라우저에 완료한 문단과 현재 위치를 저장합니다. 다시 열면 입력칸은 비어 있습니다. 자동 저장을 꺼도 마지막으로 저장한 진도는 유지됩니다.'),
    action('진도 초기화',confirmReset),
    node('h3','원본 파일'),node('small',doc.file),node('small','SHA-256  '+doc.sha),
    node('p','내장된 문서 데이터는 열 때마다 무결성을 확인합니다. 아래에서 가지고 있는 HWP 파일과 제작 당시의 파일이 같은지도 확인할 수 있습니다.'));
  const picker=node('input');picker.type='file';picker.multiple=true;picker.accept='.hwp';picker.hidden=true;
  const result=node('div');result.setAttribute('role','status');
  picker.onchange=async()=>{
    result.replaceChildren();
    const matches=new Set();
    for(const file of picker.files) {
      const found=docs.find(d=>d.file===file.name);
      const good=found && found.sha===await hash(await file.arrayBuffer());
      if(good) matches.add(found.file);
      result.append(node('small',(good?'일치 · ':'불일치 또는 이름 다름 · ')+file.name));
    }
    result.prepend(node('p','원본 18개 중 '+matches.size+'개 일치'));
  };
  box.append(picker,action('HWP 파일 대조',()=>picker.click()),result);
}
$('gear').onclick=settings;
async function init() {
  const raw=$('data').textContent;
  if(await hash(new TextEncoder().encode(raw))!==sha) throw Error('무결성 검사 실패');
  docs=JSON.parse(raw);
  for(const d of docs) {
    indexDocument(d);
    if(!d.kind) $('law').append(new Option(d.family,d.family));
  }
  $('app').hidden=false;
  selectDoc(restoreProgress());
  tracking=true;
  $('error').hidden=true;
  resize();input.focus({preventScroll:true});
}
init().catch(e=>{
  console.error(e);$('app').hidden=true;
  $('error').textContent='원문 데이터를 확인할 수 없어 필사를 중단했습니다. 원본 HTML 파일을 Chrome 또는 Edge에서 다시 열어 주세요.';
});
