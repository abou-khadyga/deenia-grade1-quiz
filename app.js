/* امتحانات التربية الدينية الإسلامية — الصف الأول الابتدائي — الترم الأول */
const EXAMS = window.EXAMS || [];
const EXAM_MINUTES = 45;
const SEC_NAMES = ['العقيدة','القرآن والتفسير','العبادات','السير والشخصيات','القيم والأخلاق'];
const BOARD_KEY = 'dq1-board-v1';

/* ===== أدوات ===== */
const $ = (s,r)=>(r||document).querySelector(s);
const app = ()=>document.getElementById('app');
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function norm(s){
  s = String(s==null?'':s);
  s = s.replace(/[\u064B-\u0652\u0670\u0640]/g,'');
  s = s.replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
  s = s.replace(/[^\w\u0621-\u064A\s]/g,' ');
  return s.replace(/\s+/g,' ').trim();
}
function arNum(x){
  const s = String(x);
  const map = {'0':'٠','1':'١','2':'٢','3':'٣','4':'٤','5':'٥','6':'٦','7':'٧','8':'٨','9':'٩','.':'٫'};
  return s.replace(/[0-9.]/g, c=>map[c]);
}
function matchText(typed, key){
  const t = norm(typed);
  if(!t) return false;
  const cands = [key];
  const m = String(key).match(/\(([^)]*)\)/);
  if(m){ cands.push(String(key).replace(/\([^)]*\)/g,'').trim()); cands.push(m[1].trim()); }
  return cands.some(c=>{
    const n = norm(c);
    if(!n) return false;
    if(n===t) return true;
    if(n.replace(/\s+/g,'')===t.replace(/\s+/g,'')) return true;
    if(n.length>=3 && (t.indexOf(n)>-1 || n.indexOf(t)>-1)) return true;
    return false;
  });
}

/* ===== الحالة ===== */
const S = {name:'', ex:null, ans:{}, idx:0, view:'start', deadline:0, res:null, timer:null};
const itemsOf = ex => ex.items;
const totalOf = ex => Math.round(ex.items.reduce((a,i)=>a+i.marks,0)*100)/100;

function isRight(it, val){
  if(val==null || val==='') return false;
  if(it.type==='tf') return String(val)===it.correct;
  if(it.type==='mcq') return Number(val)===Number(it.correct);
  if(it.type==='pick'){
    if(!Array.isArray(val) || val.length!==it.fields.length) return false;
    return it.fields.every((f,i)=> norm(val[i])===norm(f.correct));
  }
  if(it.type==='text'){
    if(!Array.isArray(val) || val.length!==it.fields.length) return false;
    return it.fields.every((f,i)=> matchText(val[i], f.key));
  }
  return false;
}
const isWritten = it => it.type==='pick' || it.type==='text';

function gradeExam(ex, ans){
  const bySec = SEC_NAMES.map(()=>({got:0, full:0}));
  let total = 0;
  const detail = [];
  ex.items.forEach(it=>{
    const val = ans[it.no];
    const ok = isRight(it, val);
    const got = ok ? it.marks : 0;
    total += got;
    bySec[it.sec].got += got;
    bySec[it.sec].full += it.marks;
    detail.push({no:it.no, ok, got, marks:it.marks, val:val==null?'':val, type:it.type, written:isWritten(it)});
  });
  bySec.forEach(b=>{ b.got=Math.round(b.got*100)/100; b.full=Math.round(b.full*100)/100; });
  return {total:Math.round(total*100)/100, full:totalOf(ex), bySec, detail};
}

function toast(m){
  const t = document.getElementById('toast'); if(!t) return;
  t.textContent = m; t.classList.add('on'); clearTimeout(t._h);
  t._h = setTimeout(()=>t.classList.remove('on'), 1900);
}

/* ===== شاشة البداية ===== */
function startScreen(){
  stopTimer();
  S.view='start'; S.ex=null; S.ans={}; S.idx=0; S.res=null;
  app().innerHTML = `
  <div class="card">
    <h2>أهلًا بك في امتحانات التربية الدينية الإسلامية</h2>
    <p class="sub">اكتب اسمك، اختر الامتحان، وابدأ. مدة الامتحان ٤٥ دقيقة، وكل امتحان ٣٠ درجة.</p>
    <label class="lbl">اسم الطالب</label>
    <input id="nm" type="text" placeholder="اكتب اسمك هنا" value="${esc(S.name)}" autocomplete="off" style="margin-top:6px">
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
      <button class="btn ghost sm" id="boardBtn">🏅 لوحة الشرف</button>
    </div>
  </div>
  <div class="card">
    <h3>اختر الامتحان</h3>
    <p class="sub">${EXAMS.length} امتحانات — مراجعة كاملة على منهج الترم الأول.</p>
    <div class="grid">
      ${EXAMS.map(e=>`
        <div class="exam" data-id="${e.id}">
          <div class="n">${esc(e.title)}</div>
          <div class="u">نصف العام</div>
          <div class="m">٣٠ درجة · ${arNum(e.items.length)} سؤالًا</div>
        </div>`).join('')}
    </div>
    <div style="display:flex;justify-content:flex-end;margin-top:16px">
      <button class="btn" id="go" disabled>ابدأ الامتحان</button>
    </div>
  </div>`;
  const nm = $('#nm');
  nm.addEventListener('input', ()=>{ S.name = nm.value; });
  nm.addEventListener('keydown', e=>{ if(e.key==='Enter') e.preventDefault(); });
  app().querySelectorAll('.exam').forEach(el=>{
    el.addEventListener('click', ()=>{
      app().querySelectorAll('.exam').forEach(x=>x.classList.remove('sel'));
      el.classList.add('sel');
      S.ex = EXAMS.find(e=>e.id===el.dataset.id);
      $('#go').disabled = false;
    });
  });
  $('#go').addEventListener('click', ()=>{
    const n = (S.name||'').trim();
    if(!n){ toast('اكتب اسمك الأول'); nm.focus(); return; }
    if(!S.ex){ toast('اختر الامتحان الأول'); return; }
    S.name = n; startExam();
  });
  $('#boardBtn').addEventListener('click', boardScreen);
}

/* ===== الامتحان ===== */
function startExam(){
  S.ans={}; S.idx=0; S.res=null; S.view='quiz';
  S.deadline = Date.now() + EXAM_MINUTES*60*1000;
  startTimer();
  quizScreen();
}
function startTimer(){
  stopTimer();
  S.timer = setInterval(()=>{
    const left = S.deadline - Date.now();
    const el = document.getElementById('tm');
    if(el){
      if(left<=0){ stopTimer(); finish(true); return; }
      const m = Math.floor(left/60000), s = Math.floor(left%60000/1000);
      el.textContent = arNum(String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'));
      if(left < 5*60000) el.classList.add('warn');
    }
  }, 500);
}
function stopTimer(){ if(S.timer){ clearInterval(S.timer); S.timer=null; } }

function instructionOf(it){
  if(it.type==='tf') return 'ضع علامة (✓) أو (✗)';
  if(it.type==='mcq') return 'اختر الإجابة الصحيحة';
  if(it.type==='pick') return 'صل واختر الإجابة الصحيحة';
  return 'اكتب الإجابة';
}

function quizScreen(){
  S.view='quiz';
  const items = itemsOf(S.ex);
  const it = items[S.idx];
  app().innerHTML = `
  <div class="bar"><div class="row">
    <div class="pill">${esc(S.name)}</div>
    <div class="pill">${esc(S.ex.title)}</div>
    <div class="prog"><i id="pg"></i></div>
    <div class="pill time" id="tm">${arNum('45:00')}</div>
  </div></div>
  <div class="card">
    <div class="qhead">
      <div>
        <div class="ar">${esc(SEC_NAMES[it.sec])}</div>
        <div class="en">${esc(instructionOf(it))}</div>
      </div>
      <div class="mk">سؤال ${arNum(S.idx+1)} · ${arNum(it.marks)} درجة</div>
    </div>
    <div id="qb" class="qbody"></div>
    <div class="fb" id="fb"></div>
    <div class="nav">
      <button class="btn ghost sm" id="prev" ${S.idx===0?'disabled':''}>→ السابق</button>
      <div class="mid">${arNum(S.idx+1)} من ${arNum(items.length)}</div>
      <button class="btn sm" id="next">${S.idx===items.length-1?'إنهاء وتسليم':'التالي ←'}</button>
    </div>
  </div>`;
  $('#pg').style.width = ((S.idx+1)/items.length*100)+'%';
  renderItem(it);
  $('#prev').addEventListener('click', ()=>{ if(S.idx>0){ S.idx--; quizScreen(); } });
  $('#next').addEventListener('click', ()=>{
    if(S.idx===itemsOf(S.ex).length-1) confirmFinish();
    else { S.idx++; quizScreen(); }
  });
}

function renderItem(it){
  const box = $('#qb'), fb = $('#fb');
  box.innerHTML=''; fb.className='fb'; fb.textContent='';
  const saved = S.ans[it.no];

  const showResult = (ok)=>{
    fb.className = 'fb ' + (ok?'ok':'no');
    if(ok){ fb.textContent = '✓ إجابة صحيحة'; return; }
    let key = '';
    if(it.type==='tf') key = it.correct==='true' ? 'صح ✓' : 'خطأ ✗';
    if(it.type==='mcq') key = it.opts[it.correct];
    fb.textContent = '✗ إجابة غير صحيحة — الإجابة الصحيحة: ' + key;
  };
  const writtenNote = ()=>{
    const v = S.ans[it.no];
    const filled = Array.isArray(v) ? v.some(x=>String(x||'').trim()) : String(v||'').trim();
    if(filled){ fb.className='fb note'; fb.textContent='تم حفظ إجابتك — التصحيح في «مراجعة الإجابات المكتوبة» بعد التسليم.'; }
  };

  if(it.type==='tf'){
    box.innerHTML = `
      <div class="sent">${esc(it.q)}</div>
      <div class="tfrow">
        <button class="opt tf" data-v="true">صح ✓</button>
        <button class="opt tf" data-v="false">خطأ ✗</button>
      </div>`;
    box.querySelectorAll('.opt').forEach(b=>{
      if(saved!=null && String(saved)===b.dataset.v) b.classList.add('sel');
      if(saved!=null){
        b.disabled = true;
        if(String(saved)===b.dataset.v) b.classList.add(String(saved)===it.correct?'ok':'no');
        if(String(it.correct)===b.dataset.v) b.classList.add('ok');
      }
      b.addEventListener('click', ()=>{
        S.ans[it.no] = b.dataset.v;
        box.querySelectorAll('.opt').forEach(x=>{ x.disabled=true; });
        b.classList.add(b.dataset.v===it.correct?'ok':'no');
        if(b.dataset.v!==it.correct){
          const right = box.querySelector('.opt[data-v="'+it.correct+'"]');
          if(right) right.classList.add('ok');
        }
        showResult(b.dataset.v===it.correct);
      });
    });
    if(saved!=null) showResult(String(saved)===it.correct);
  }

  else if(it.type==='mcq'){
    box.innerHTML = `
      <div class="sent">${esc(it.q)}</div>
      <div class="opts">
        ${it.opts.map((o,i)=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}
      </div>`;
    box.querySelectorAll('.opt').forEach(b=>{
      const i = Number(b.dataset.i);
      if(saved!=null){
        b.disabled = true;
        if(Number(saved)===i) b.classList.add(i===it.correct?'ok':'no');
        if(i===it.correct) b.classList.add('ok');
      }
      b.addEventListener('click', ()=>{
        S.ans[it.no] = i;
        box.querySelectorAll('.opt').forEach(x=>{ x.disabled=true; });
        b.classList.add(i===it.correct?'ok':'no');
        if(i!==it.correct){
          const right = box.querySelector('.opt[data-i="'+it.correct+'"]');
          if(right) right.classList.add('ok');
        }
        showResult(i===it.correct);
      });
    });
    if(saved!=null) showResult(Number(saved)===it.correct);
  }

  else if(it.type==='pick'){
    if(it.verse){
      const parts = String(it.verse).split('___');
      let html = '<div class="verse">';
      parts.forEach((p,i)=>{
        html += esc(p);
        if(i < it.fields.length){
          const f = it.fields[i];
          const cur = Array.isArray(saved) ? (saved[i]||'') : '';
          html += `<select class="selin" data-i="${i}">
            <option value="">— اختر —</option>
            ${f.opts.map(o=>`<option value="${esc(o)}" ${cur===o?'selected':''}>${esc(o)}</option>`).join('')}
          </select>`;
        }
      });
      html += '</div>';
      box.innerHTML = `<div class="sent small">${esc(it.q)}</div>` + html;
    } else {
      box.innerHTML = `<div class="sent">${esc(it.q)}</div>
        <div class="fields">
          ${it.fields.map((f,i)=>{
            const cur = Array.isArray(saved) ? (saved[i]||'') : '';
            return `<div class="fieldrow">
              <div class="flabel">${esc(f.label||('الإجابة '+(i+1)))}</div>
              <select class="selin wide" data-i="${i}">
                <option value="">— اختر —</option>
                ${f.opts.map(o=>`<option value="${esc(o)}" ${cur===o?'selected':''}>${esc(o)}</option>`).join('')}
              </select>
            </div>`;
          }).join('')}
        </div>`;
    }
    box.querySelectorAll('select.selin').forEach(sel=>{
      sel.addEventListener('change', ()=>{
        const arr = Array.isArray(S.ans[it.no]) ? S.ans[it.no].slice() : new Array(it.fields.length).fill('');
        arr[Number(sel.dataset.i)] = sel.value;
        S.ans[it.no] = arr;
        writtenNote();
      });
    });
    writtenNote();
  }

  else { /* text */
    const nf = it.fields.length;
    box.innerHTML = `<div class="sent">${esc(it.q)}</div>
      <div class="fields">
        ${it.fields.map((f,i)=>{
          const cur = Array.isArray(saved) ? (saved[i]||'') : '';
          return `<div class="fieldrow">
            ${nf>1?`<div class="flabel">الكلمة الناقصة ${arNum(i+1)}</div>`:''}
            <input class="tin" data-i="${i}" type="text" value="${esc(cur)}" placeholder="اكتب الإجابة هنا" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
          </div>`;
        }).join('')}
      </div>`;
    box.querySelectorAll('input.tin').forEach(inp=>{
      inp.addEventListener('input', ()=>{
        const arr = Array.isArray(S.ans[it.no]) ? S.ans[it.no].slice() : new Array(nf).fill('');
        arr[Number(inp.dataset.i)] = inp.value;
        S.ans[it.no] = arr;
        writtenNote();
      });
      inp.addEventListener('keydown', e=>{ if(e.key==='Enter') e.preventDefault(); });
    });
    writtenNote();
  }
}

/* ===== التسليم والنتيجة ===== */
function confirmFinish(){
  const left = itemsOf(S.ex).filter(it=>{
    const v = S.ans[it.no];
    if(Array.isArray(v)) return !v.some(x=>String(x||'').trim());
    return v==null || String(v)==='';
  }).length;
  const msg = left ? `فيه ${arNum(left)} سؤال من غير إجابة. تسلّم الامتحان الآن؟` : 'تسلّم الامتحان الآن؟';
  if(window.confirm(msg)) finish(false);
}
function finish(auto){
  stopTimer();
  S.res = gradeExam(S.ex, S.ans);
  S.view='result';
  if(S.res.total > 25) saveBoard({name:S.name, exam:S.ex.no, title:S.ex.title, score:S.res.total, at:Date.now()});
  resultScreen(auto);
}

function resultScreen(auto){
  const r = S.res, ex = S.ex;
  const pct = Math.round(r.total/r.full*100);
  const honor = r.total > 25;
  const written = ex.items.filter(isWritten);
  app().innerHTML = `
  <div class="scorecard">
    <div class="who">نتيجة الطالب</div>
    <div class="nm">${esc(S.name)}</div>
    <div class="ex">${esc(ex.title)} — التربية الدينية الإسلامية</div>
    <div class="big">${arNum(r.total)}<small> / ${arNum(r.full)}</small></div>
    <div class="pct">${arNum(pct)}%</div>
    ${honor?'<div class="badge">🏅 تستحق مكانًا في لوحة الشرف</div>':''}
    ${auto?'<div class="pct" style="color:var(--no)">انتهى وقت الامتحان وتم التسليم تلقائيًا</div>':''}
  </div>
  <div class="card">
    <h3>توزيع الدرجات</h3>
    <div class="rows">
      ${SEC_NAMES.map((n,i)=> r.bySec[i].full ? `<div class="rrow"><span>${esc(n)}</span><span>${arNum(r.bySec[i].got)} / ${arNum(r.bySec[i].full)}</span></div>` : '').join('')}
    </div>
  </div>
  <div class="card">
    <h3>مراجعة الإجابات المكتوبة</h3>
    <p class="sub">أسئلة الوصل وإكمال الآيات والأكمل — إجابتك والإجابة الصحيحة.</p>
    ${written.length ? written.map(it=>{
      const d = r.detail.find(x=>x.no===it.no);
      const mine = Array.isArray(d.val) ? d.val.filter(x=>String(x||'').trim()).join(' — ') : String(d.val||'');
      const key = it.type==='pick' ? it.fields.map(f=>f.correct).join(' — ') : it.fields.map(f=>f.key).join(' — ');
      return `<div class="wr">
        <div class="q">${esc(it.q)}</div>
        <div class="got ${d.ok?'':'no'}">${arNum(d.got)} / ${arNum(it.marks)}</div>
        <div class="mine">إجابتك: <b>${esc(mine)||'—'}</b></div>
        <div class="key">الصحيح: ${esc(key)}</div>
      </div>`;
    }).join('') : '<div class="empty">مفيش أسئلة مكتوبة في الامتحان ده.</div>'}
  </div>
  <div class="card" style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
    <button class="btn" id="again">أعد الامتحان</button>
    <button class="btn gold" id="home">امتحان آخر</button>
    <button class="btn ghost" id="board">🏅 لوحة الشرف</button>
  </div>`;
  $('#again').addEventListener('click', startExam);
  $('#home').addEventListener('click', startScreen);
  $('#board').addEventListener('click', boardScreen);
  window.scrollTo({top:0,behavior:'smooth'});
}

/* ===== لوحة الشرف ===== */
const BLOCKED = ['ابو القاسم','أبو القاسم','abo qassem','abo-qassem','test','tester','admin','تجربة'];
function isBlockedRow(r){
  if(!r) return true;
  const nm = String(r.name||'').toLowerCase().replace(/\s+/g,' ').trim();
  return BLOCKED.indexOf(nm) > -1;
}
function loadBoard(){
  try{ return JSON.parse(localStorage.getItem(BOARD_KEY)||'[]').filter(r=>!isBlockedRow(r)); }catch(e){ return []; }
}
function saveBoard(row){
  if(isBlockedRow(row)) return;
  try{
    const b = loadBoard(); b.push(row);
    b.sort((x,y)=> y.score-x.score || x.at-y.at);
    localStorage.setItem(BOARD_KEY, JSON.stringify(b.slice(0,60)));
  }catch(e){}
}
function boardScreen(){
  stopTimer();
  const rows = loadBoard().filter(r=>r.score>25).slice(0,20);
  S.view='board';
  app().innerHTML = `
  <div class="card">
    <h2>🏅 لوحة الشرف</h2>
    <p class="sub">تظهر هنا نتائج من حصلوا على أكثر من ٢٥ من ٣٠ على هذا الجهاز.</p>
    ${rows.length? `
      <table class="tbl">
        <tr><th>#</th><th>الاسم</th><th>الامتحان</th><th>الدرجة</th></tr>
        ${rows.map((r,i)=>`<tr><td>${arNum(i+1)}</td><td>${esc(r.name)}</td><td>${esc(r.title||('امتحان '+r.exam))}</td><td>${arNum(r.score)} / ٣٠</td></tr>`).join('')}
      </table>` : `<div class="empty">لسه مفيش حد على لوحة الشرف — شد حيلك! 💪</div>`}
    <div style="display:flex;justify-content:center;margin-top:16px">
      <button class="btn" id="back">رجوع</button>
    </div>
  </div>`;
  $('#back').addEventListener('click', startScreen);
}

/* ===== تشغيل ===== */
function boot(){
  startScreen();
  window.addEventListener('beforeunload', e=>{
    if(S.view==='quiz' && !S.res){ e.preventDefault(); e.returnValue=''; }
  });
}
if(typeof document!=='undefined' && document.getElementById('app')) boot();
