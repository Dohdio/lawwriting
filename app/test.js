// Injected into a temporary copy only, using an isolated browser profile.
(async()=>{
  const check=(condition,message)=>{if(!condition) throw Error(message);};
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const key=(key,extra={})=>input.dispatchEvent(new KeyboardEvent('keydown',{code:key,key,bubbles:true,cancelable:true,...extra}));
  const type=s=>{input.value=s;input.dispatchEvent(new InputEvent('input',{bubbles:true}));};
  const simple=s=>[...s].map(c=>shortcuts[c]||c).join('');
  try {
    for(let i=0;i<100 && !line;i++) await wait(40);
    check(!!line && $('error').hidden,'init');
    check(document.title==='work' && document.querySelector('.brand').textContent==='work','brand');
    const oldKey='transcription:v1:'+docs[0].sha;
    const legacy=JSON.stringify({version:2,id:3,done:{0:true},drafts:{3:'이전 문장'},marks:{1:true}});
    const phase=sessionStorage.getItem('test-reloaded');
    if(!phase) {
      check(localStorage.length===0,'clean profile');
      check(!autoSave.checked,'manual by default');
      type(line.text);key('Enter');type('제2조');$('mark').click();
      check(localStorage.length===0 && sessionStorage.length===0,'no persistent writes');
      localStorage.setItem(oldKey,legacy);
      localStorage.setItem('transcription:v1:options',JSON.stringify({which:1,size:28}));
      $('saveProgress').click();
      check(!localStorage.getItem(progressKey).includes('제2조') && input.value==='제2조','exclude typing from manual save');
      type(line.text);key('Enter');
      sessionStorage.setItem('test-reloaded','manual');
      location.reload();
      return;
    }
    if(phase==='manual') {
      check(doc===docs[0] && line.id===1 && !input.value && !$('ink').textContent && $('bar').value===1 && !autoSave.checked,'manual restore without draft');
      check(!Object.keys(doc.state.marks).length && prefs.size===20,'session options');
      autoSave.click();
      type(line.text);key('Enter');
      selectDoc(1);type(line.text);key('Enter');type('테스트 중');
      check(!localStorage.getItem(progressKey).includes('테스트 중'),'exclude typing from auto save');
      sessionStorage.setItem('test-reloaded','auto');
      location.reload();
      return;
    }
    if(phase==='auto') {
      check(autoSave.checked && doc===docs[1] && line.id===1 && !input.value && !$('ink').textContent && $('bar').value===1,'auto restore without draft');
      check(docs[0].state.done[1] && docs[0].state.id===2,'other document progress');
      $('resetProgress').click();box.querySelector('.resetActions button').click();
      check($('bar').value===1 && !modal.open,'cancel reset');
      $('resetProgress').click();box.querySelector('.confirm').click();
      check(!line.id && !$('bar').value && !storedProgress().records[doc.sha] && docs[0].state.done[1],'reset current only');
      selectDoc(0);go(doc.steps.length-1);type(line.text);key('Enter');
      check(storedProgress().records[doc.sha].done.includes(line.id),'save last step');
      modal.close();
      autoSave.click();
      $('gear').click();
      [...box.querySelectorAll('button')].find(b=>b.textContent==='진도 초기화').click();
      box.querySelector('select').value='all';box.querySelector('.confirm').click();
      check(!localStorage.getItem(progressKey) && !autoSave.checked,'reset all');
      sessionStorage.setItem('test-reloaded','reset');
      location.reload();
      return;
    }
    check(doc===docs[0] && line.id===0 && input.value==='' && !$('ink').textContent,'fresh page');
    check(!$('bar').value && !Object.keys(doc.state.marks).length && prefs.size===20,'fresh settings');
    let steps=0,figures=0,mutations=0,removed=0,deleted=0;
    for(const [i,d] of docs.entries()) {
      selectDoc(i);
      check(doc===d && article && $('law').value===d.family,'document');
      check($('lookback').hidden && !$('lookahead').hidden,'first paragraph neighbors');
      go(1);
      check($('previousText').textContent===d.steps[0].text && $('preview').textContent===d.steps[2].text,'neighbor text');
      check($('lookback').getBoundingClientRect().bottom<=$('passage').getBoundingClientRect().top &&
        $('lookahead').getBoundingClientRect().top>=input.getBoundingClientRect().bottom,'neighbor order');
      check($('toc').querySelectorAll('.item').length===d.articles.length,'contents');
      check(!/\p{Script=Han}/u.test($('toc').textContent),'Hanja in contents');
      check(!$('toc').textContent.includes('삭제') && d.articles.every(a=>a.steps.length),'no deleted articles in index');
      const start=d.lines.findIndex(t=>/^제1조\(/.test(t));
      let last=start;
      for(const [id,s] of d.steps.entries()) {
        check(s.idx>=last && s.id===id,'order');last=s.idx;
        check(!/\d{4}\. *\d+\. *\d+/.test(s.text) && s.text!==']','history '+s.text);
        check(!s.text.includes('삭제'),'deleted provision');
        check(!/\p{Script=Han}|\(\)/u.test(s.text),'Hanja or empty parentheses '+s.text);
        check(compare(s.text,s.text,false).ok,'exact');
        check(compare(s.text,simple(s.text),true).ok,'aliases '+s.text);
        for(const re of [/[0-9]/,/[이가은는을를의에]/,/[가-힣]/,/ /]) {
          const m=s.text.match(re);
          if(!m) continue;
          const changed=s.text.replace(re,m[0]==='9'?'0':m[0]==='은'?'는':m[0]===' '?'':'9');
          check(!compare(s.text,changed,true).ok,'mutation');
          mutations++;
        }
        if(s.figure) figures++;
        steps++;
      }
      for(let j=start;j<d.lines.length;j++) {
        let t=d.lines[j].trim().replace(/\([\u4e00-\u9fff\uf900-\ufaff]+\)/g,'').replace('(立面圖: ','(');
        const parts=d.steps.filter(s=>s.idx===j).map(s=>s.text);
        if(/^제\d+[장절]/.test(t) || !t) continue;
        if(t.startsWith('[') || t===']') {
          check(!parts.length && (t===']' || /\d{4}\./.test(t)),'note '+t);
          removed++;continue;
        }
        if(t.startsWith('부칙')) t=t.replace(/, \d{4}\. \d+\. \d+\./,'');
        else if(/<[^>]*\d{4}\.[^>]*>$/.test(t)) t=t.slice(0,t.lastIndexOf('<')).trimEnd();
        if(t.endsWith(' 삭제')) {
          deleted++;
          if(t.endsWith(') ① 삭제')) {
            t=t.slice(0,t.indexOf(' ① 삭제'));
            check(d.steps.find(s=>s.idx===j+1)?.text.startsWith('②'),'live paragraph after deleted first paragraph');
          } else {
            check(parts.length===0,'deleted item '+t);
            continue;
          }
        }
        check(parts.join('')===t || parts.join(' ')===t,'missing '+d.file+' '+j);
      }
      go(d.steps.length-1);
      check(!$('lookback').hidden && $('lookahead').hidden,'last paragraph neighbors');
      check($('passage').textContent===line.text && $('down').disabled,'last paragraph');
      go(0);
    }
    check(figures===2,'images');
    check(removed===339 && deleted===90 && steps===4961,'step count '+removed+' '+deleted+' '+steps);
    const longest=docs.flatMap(d=>d.steps.map(s=>({d,s}))).sort((x,y)=>y.s.text.length-x.s.text.length)[0];
    selectDoc(docs.indexOf(longest.d));go(longest.s.id+1);
    const more=$('lookback').querySelector('button');
    check(!more.hidden && $('previousText').textContent===longest.s.text,'long preview');
    const collapsed=$('previousText').clientHeight;
    more.click();
    check($('previousText').clientHeight>collapsed,'expand previous');
    more.click();
    check($('previousText').clientHeight===collapsed,'collapse previous');
    prefs.preview=false;refresh();
    check($('lookback').hidden && $('lookahead').hidden,'hide adjacent');
    prefs.preview=true;go(longest.s.id);
    type(line.text.slice(0,-1));
    const r=$('passage').querySelector('.cur').getBoundingClientRect(), area=$('passage').getBoundingClientRect();
    check(r.top>=area.top-1 && r.bottom<=area.bottom+1 && input.scrollTop>0,'long paragraph tracking');
    check(Math.abs($('ink').scrollTop-input.scrollTop)<=1,'colored input scroll');
    type('');go(0);
    selectDoc(0);
    check($('preview').textContent.startsWith('제2조(정의)'),'next without history');
    check($('passage').textContent===doc.lines[line.idx],'display');
    check(!doc.articles.some(a=>a.num==='제38조') && doc.lines.some(s=>s.startsWith('제38조 삭제')),'original retained');
    const checkSpaces=()=>{
      const gaps=$('passage').querySelectorAll('.gap');
      check(gaps.length===line.text.match(/[ \u00a0]/g).length && $('passage').textContent===line.text,'space count');
      check(getComputedStyle(gaps[0],'::before').clipPath!=='none' && !$('ink').querySelector('.gap'),'space marker only in source');
    };
    checkSpaces();
    check(document.title==='work','title');
    type('제2조(');
    for(const el of [$('passage'),$('ink')]) {
      check(el.querySelector('.bad').textContent===(el===$('ink')?'2':'1'),'error character');
      check([...el.querySelectorAll('.good')].map(x=>x.textContent).join('')==='제조(','correct after error');
      check(getComputedStyle(el.querySelector('.good')).color===(el===$('ink')?'rgb(0, 0, 0)':'rgb(33, 97, 208)'),'correct color');
      check(getComputedStyle(el.querySelector('.bad')).color==='rgb(209, 42, 50)','red');
      for(const span of el.querySelectorAll('span')) {
        const css=getComputedStyle(span);
        check(css.backgroundColor==='rgba(0, 0, 0, 0)' && css.boxShadow==='none','no box');
      }
    }
    type(line.text.slice(0,20));checkSpaces();
    check(!document.querySelector('.prose .bad') && $('ink').textContent===input.value,'corrected');
    type(line.text.replace('법은','법이'));key('Enter');
    check(line.id===0 && $('passage').querySelector('.bad') && !doc.state.done[0],'wrong particle');
    type(simple(line.text)); key('Enter');
    check(line.id===1 && doc.state.done[0],'submit');
    check($('previousText').textContent===doc.steps[0].text && $('preview').textContent===doc.steps[2].text,'neighbors after Enter');
    type(line.text.replace(/\d/,'9'));key('Enter');check(line.id===1,'number');
    type(line.text);input.dispatchEvent(new CompositionEvent('compositionstart'));
    key('Enter',{isComposing:true});check(line.id===1,'IME early');
    input.dispatchEvent(new CompositionEvent('compositionend'));await wait(50);
    check(line.id===2,'IME completion');
    type('제2조');$('mark').click();selectDoc(1);selectDoc(0);
    check(line.id===2 && input.value==='제2조' && doc.state.marks[line.a],'draft');
    check(localStorage.getItem(oldKey)===legacy && !localStorage.getItem(progressKey),'old data unused');
    $('mark').click();$('retry').click();
    $('query').value='제3조('; $('query').oninput();$('toc').querySelector('.item').click();
    check(article.num==='제3조','search');
    $('query').value='';$('query').oninput();
    check(article.steps[1].text.startsWith('①'),'split');
    $('down').click();check(line.text.startsWith('①'),'next');
    const before=line.id;type('2'+line.text.slice(1));key('Enter');check(line.id===before,'paragraph number');
    type('1'+line.text.slice(1));key('Enter');check(line.id===before+1,'number alias');
    go(doc.steps.find(s=>doc.lines[s.idx].includes('과(科)한다')).id);
    check($('passage').textContent.includes('해당 조문의 벌금형을 과한다.'),'Korean only');
    $('source').click();check(box.querySelector('.here').textContent===doc.lines[line.idx],'source');modal.close();
    $('gear').click();check(box.textContent.includes(doc.sha),'hash display');modal.close();
    $('focus').click();check(document.body.classList.contains('focus') && $('lookback').offsetHeight && $('lookahead').offsetHeight,'focus');$('focus').click();
    go(doc.steps.length-1);type(line.text);key('Enter');check(modal.open,'end');modal.close();
    go(0);input.value='';onInput();
    check(document.documentElement.scrollWidth<=window.innerWidth,'overflow');
    document.title='PASS docs='+docs.length+' steps='+steps+' mutations='+mutations+' figures='+figures;
  } catch(e) {document.title='FAIL '+e.message+' '+e.stack.split('\n').slice(0,3).join(' ');}
})();
