'use strict';
const $ = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const root = document.documentElement;
const menu = $('button.menu');
const nav = $('#links');
const activeDialog = () => $('dialog[open]');
const baseTitle = document.title;
let opener, returnTo = '', previousRoute = null;
function menuState(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open',open);
}
menu.onclick = () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menuState(open);
  if(open) $('a', nav).focus();
};
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && nav.classList.contains('open')) {
    menuState(false);
    menu.focus();
  }
});
document.addEventListener('click', e => {
  if(!e.target.closest('.mast') || e.target.closest('nav a')) menuState(false);
});
$('.mast').addEventListener('focusout', e => {
  if(e.relatedTarget && !$('.mast').contains(e.relatedTarget)) menuState(false);
});
function routeParts() {
  return {id:location.hash.slice(1).split('~')[0]};
}
function hashFor(id){ return '#'+(id||'top') }
function navigate(id, replace=false, from=null) {
  if(!activeDialog() && dialogFor(id)) {
    opener = from || document.activeElement;
    returnTo = routeParts().id;
  }
  const url=hashFor(id);
  try {
    history[replace?'replaceState':'pushState'](null,'',url);
    route();
  } catch (error) {
    if(error.name !== 'SecurityError') throw error;
    if(location.hash===url) route();
    else if(replace) location.replace(url);
    else location.hash=url;
  }
}
function dismiss() {
  const target=returnTo || 'top';
  navigate(target,true);
  if(opener && opener.getClientRects().length) opener.focus({preventScroll:true});
  else if(menu.getClientRects().length && opener) menu.focus({preventScroll:true});
  opener=undefined;
}
function route() {
  const {id}=routeParts();
  const existing = activeDialog();
  const dialog = dialogFor(id);
  all('a.lang').forEach(a=>a.href=a.href.split('#')[0]+hashFor(id));
  nav.setAttribute('aria-label',('الرئيسية'));
  all('a[data-route]').forEach(a => a.setAttribute('href',hashFor(a.dataset.route)));
  if(existing && existing!==dialog) {
    existing.close();
  }
  renderPage(id);
  if(dialog) {
    if(!dialog.open) dialog.showModal();
    {
      dialog.scrollTop=0;
      const heading=$('h2',dialog);
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
    }
  } else if(!existing || !opener) {
    const section=document.getElementById(id);
    if(section && !section.closest('dialog')) {
      section.scrollIntoView({block:'start',behavior:previousRoute?'auto':'instant'});
      if(section.id!=='top') {
        if(!section.matches('input')) section.tabIndex=-1;
        section.focus({preventScroll:true});
      }
      else if(previousRoute) $('.brand').focus({preventScroll:true});
    }
  }
  previousRoute={id};
}
all('a[href^="#"]').forEach(a=>a.dataset.route=a.hash.slice(1));
document.addEventListener('click', e=>{
  const a=e.target.closest('a[data-route]');
  if(!a || e.defaultPrevented || e.button || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  navigate(a.dataset.route,!!activeDialog(),a);
});
all('[data-close]').forEach(b=>b.addEventListener('click',dismiss));
all('dialog').forEach(d=>{
  d.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  d.addEventListener('click',e=>{
    const box=d.getBoundingClientRect();
    if(e.target===d && (e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)) dismiss();
  });
});
window.addEventListener('hashchange',route);

const search=$('#search'), rows=all('.row'), groups=all('.lessons'), tiles=all('.topic');
let topic='';
const taskIds = rows.map(a=>a.dataset.route);
const exercise={stage:0, grants:[false,false], checked:false, answer:''};
function dialogFor(id){return [...taskIds,'practice'].includes(id)?document.getElementById(id):null}
const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[?؟.,،]/g,' ').trim();
function filter(){
  const tokens=normalize(search.value).split(/\s+/);
  let count=0;
  rows.forEach(row=>{
    const corpus=normalize(row.textContent+' '+row.dataset.tags);
    row.hidden=!tokens.every(word=>corpus.includes(word));
    if(!row.hidden) count++;
  });
  // A search looks in every topic. Otherwise only the chosen topic is open.
  const searching=!!normalize(search.value);
  groups.forEach(g=>{g.hidden=searching?!$('.row:not([hidden])',g):g.id!==topic});
  tiles.forEach(t=>{
    if(!searching && t.dataset.route===topic) t.setAttribute('aria-current','true');
    else t.removeAttribute('aria-current');
  });
  $('#empty').hidden=!!count;
  $('#filtered').textContent=searching?('عدد الدروس '+count.toLocaleString('ar-SA')):'';
}
search.addEventListener('input',filter);
$('#clear').onclick=()=>{search.value='';filter();search.focus()};
function renderPage(id){
  if(groups.some(g=>g.id===id)){
    topic=id;
    search.value='';
  } else if(['','top','tasks','about'].includes(id)) topic='';
  const title=baseTitle;
  document.title=taskIds.includes(id)?$('h2',dialogFor(id)).textContent+' | '+('وش وشنو'):title;
  search.placeholder=('ابحث عن درس');
  filter();
  if(id==='practice') renderExercise();
}
all('.quick').forEach(box=>{
  all('[data-choice]',box).forEach(btn=>btn.onclick=()=>{
    const correct=box.dataset.answer===btn.dataset.choice;
    btn.classList.toggle('wrong',!correct);
    all('[data-choice]',box).forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
    $('.success',box).hidden=!correct;
    $('.retry',box).hidden=correct;
  });
  $('[data-reset-quick]',box)?.addEventListener('click',()=>{
    all('[data-choice]',box).forEach(b=>{b.setAttribute('aria-pressed','false');b.classList.remove('wrong')});
    $('.success',box).hidden=true;$('.retry',box).hidden=true;
    $('[data-choice]',box).focus();
  });
});
function renderExercise(){
  const {stage,grants,checked,answer}=exercise;
  const done=stage===3, explain=stage===1;
  const titles=[
    ('اسمح لنورة بفتح الملف'),
    ('لماذا لم يتمكن عمر من فتح الملف؟'),
    ('ألغِ صلاحية الوصول'),
    ('تأكدت أن الحسابين ممنوعان من الوصول')
  ];
  const goals=[
    ('لدى نورة وعمر الرابط نفسه. لا يستطيع فتح الملف إلا من تختاره من القائمة. امنح نورة وحدها صلاحية فتحه.'),
    ('فتحت نورة الملف. استخدم عمر الرابط نفسه وظهرت له رسالة «مُنع الوصول». ما السبب؟'),
    ('انتهت نورة من القراءة. ألغِ صلاحيتها ثم تأكد أن الملف لم يعد يفتح لأيّ من الحسابين.'),
    ('منحت نورة وحدها صلاحية، وعرفت لماذا مُنع عمر من فتح الملف، ثم ألغيت الصلاحية. بقي الرابط نفسه، وتغيرت قائمة الوصول.')
  ];
  $('#progress').textContent=done?('اكتمل الدرس'):('الخطوة '+'١٢٣'[stage]+' من ٣');
  $('#practice-title').textContent=titles[stage];
  $('#goal').textContent=goals[stage];
  $('#permissions').hidden=explain||done;
  $('#why').hidden=!explain;
  const passed=explain ? answer==='correct' : checked && grants[0]===(stage===0) && !grants[1];
  for(let k=0;k<2;k++){
    $('#person-'+k).checked=grants[k];
    $('#status-'+k).textContent=checked?grants[k]?('فُتح الملف'):('مُنع الوصول'):'';
  }
  for(const button of all('#why button'))button.setAttribute('aria-pressed',String(button.id===answer));
  const fb=$('#feedback');
  fb.hidden=done || !(explain?answer:checked);
  fb.className=passed?'success':'retry';
  if(explain)fb.textContent=passed?('صحيح. إرسال الرابط نفسه لعمر مرة أخرى لا يغيّر صلاحيته.'):('راجع الأسماء التي اخترتها. من كان يملك صلاحية؟');
  else if(stage===0)fb.textContent=passed?('نورة تستطيع فتح الملف وعمر لا يستطيع.'):('جرّب مجددًا. اختر نورة وحدها، ثم اختبر الحسابين.');
  else fb.textContent=passed?('لم يعد الملف يفتح لأيّ من الحسابين.'):('أزل تحديد الاسمين ثم أعد الاختبار.');
  $('#next').hidden=done||!passed;
  $('#next').textContent=stage===2?('أنهِ الدرس'):('متابعة');
  $('#test').hidden=passed;
  $('#again').className=done?'btn':'outline';
}
function advance(stage){
  exercise.stage=stage;
  exercise.answer='';
  exercise.checked=false;
  if(stage===0)exercise.grants=[false,false];
  renderExercise();
  $('#practice').scrollTop=0;
  $('#practice-title').focus({preventScroll:true});
}
for(let k=0;k<2;k++){
  $('#person-'+k).onchange=e=>{
    exercise.grants[k]=e.target.checked;
    exercise.checked=false;
    renderExercise();
  };
}
$('#test').onclick=()=>{
  exercise.checked=true;
  renderExercise();
  if(!$('#next').hidden)$('#next').focus();
  else $('#feedback').scrollIntoView({block:'nearest'});
};
all('#why button').forEach(b=>b.onclick=()=>{
  exercise.answer=b.id;
  b.classList.toggle('wrong',b.id==='wrong');
  renderExercise();
  $('#feedback').scrollIntoView({block:'nearest'});
});
$('#next').onclick=()=>advance(Math.min(3,exercise.stage+1));
$('#again').onclick=()=>advance(0);

// Main illustration, task list and practice guides share one drawing per topic.
// A reader chooses the next feature. There is no timer.
const features=[["welcome",["لا تستحي،", "اسأل «وش؟»", "كلنا نهز راسنا إذا جا طاري الخصومات والملفات والذكاء الاصطناعي. هنا توقف، وتجرّب بنفسك، وتفهم كيف تشتغل. الدرس ما ياخذ إلا دقيقتين ثلاث."]],["link",["من يقدر يفتح","الرابط؟","أرسلت الرابط، بس هل أعطيتهم صلاحية؟ جرّبه بحسابين افتراضيين وشف من يقدر يفتح الملف."]],["check-the-date",["هل الملخّص","صحيح؟","التاريخ صحيح، بس المطلوب تغيّر. تقدر تكتشف الغلط قبل ما تضغط على إرسال؟"]],["pencil-price",["أي علبة","أوفر؟","٦ أقلام بـ١٢ ريال أو ١٠ أقلام بـ١٥ ريال؟ جرّب طريقة سريعة لمقارنة سعر القلم الواحد."]],["two-reminders",["ليش التذكير","جا مرتين؟","حدّدت موعد واحد، ووصلك تذكيران. تتبّع الرسالتين وشوف من وين جت كل وحدة."]],["still-open",["ليش الملف","لسّه يفتح؟","حذفت الرابط، ومع كذا الملف يفتح. تعرّف على الطرق الثانية اللي تعطي الشخص صلاحية."]],["existing-access",["ترسل بس","الرابط؟","زميلك عنده صلاحية من قبل. تعلّم كيف ترسل له الرابط من دون ما تعطي أحد ثاني صلاحية."]],["discount-comparison",["أي خصم","أوفر؟","شنطة ظهر بـ٨٠ ريال. قارن خصم ثابت بالريال مع خصم بالنسبة."]],["bits-and-bytes",["بت ولا","بايت؟","ملف ١٠٠ ميغابايت واتصال ٤٠ ميغابت بالثانية. كم يستغرق التنزيل؟"]],["check-the-ninety",["نتيجة ٩٠٪","ضمان؟","١٨ إجابة صحيحة من ٢٠. وش نقدر نقول عن الجواب الجاي؟"]]];

const heroArt=$('.hero figure img'),mainLink=$('.hero .btn'),moreLink=$('.hero .textlink');
const rowArt={welcome:heroArt.src};
let showing=0;
for(const row of rows){
  const id=row.dataset.route, picture=$('.cast',row);
  rowArt[id]=picture.src;
  const art=picture.cloneNode();
  art.className='story-art';
  art.removeAttribute('loading');
  const guide=dialogFor(id);
  const heading=$('h2',guide);
  const head=document.createElement('div');
  head.className='question';
  heading.before(head);
  head.append(heading,art);
}
const mini=heroArt.cloneNode();
mini.src=rowArt.link;
mini.removeAttribute('fetchpriority');
mini.className='mini-cast';
$('#progress').before(mini);
// The welcome's second link opens a different lesson each time.
let surprise='';
function anyLesson(){
  const others=taskIds.filter(id=>id!==surprise);
  return surprise=others[Math.floor(Math.random()*others.length)];
}
function feature(delta){
  showing=(showing+delta+features.length)%features.length;
  const [id,strings]=features[showing];
  heroArt.src=rowArt[id];
  const welcome=id==='welcome', practice=id==='link';
  const title=$('#intro > span');
  title.firstChild.nodeValue=strings[0];
  $('.highlight',title).textContent=strings[1];
  $('.hero-copy p > span').textContent=strings[2];
  $('span',mainLink).textContent=welcome?'اختر موضوع':'جرّب الدرس';
  $('span',moreLink).textContent=welcome?'فاجئني بدرس':practice?'اقرأ الخطوات':'شوف كل المواضيع';
  $('.cast-position span').textContent=((showing+1).toLocaleString('ar-SA')+' من '+features.length.toLocaleString('ar-SA'));
  mainLink.dataset.route=welcome?'tasks':practice?'practice':id;
  moreLink.dataset.route=welcome?anyLesson():practice?'link':'tasks';
  for(const a of [mainLink,moreLink]) a.href=hashFor(a.dataset.route);
  $('.hero').classList.toggle('other-feature',!welcome && !practice);
  $('.cast-note').textContent=strings[0]+' '+strings[1];
}
moreLink.addEventListener('click',()=>setTimeout(()=>{
  if(features[showing][0]==='welcome'){ moreLink.dataset.route=anyLesson(); moreLink.href=hashFor(moreLink.dataset.route); }
}));
moreLink.dataset.route=anyLesson();
$('#feature-next').onclick=()=>feature(1);
$('#feature-prev').onclick=()=>feature(-1);
$('.cast-nav').hidden=false;
// Only public lesson indices and answer flags cross the language boundary.
// Consume the temporary fragment once, then restore a clean deep link.
function lessonFlags(){
 const picks=all('.quick').map(box=>$('[aria-pressed=true]',box)?.dataset.choice??'x').join('');
 const e=exercise;
 return [showing,e.stage,+e.grants[0],+e.grants[1],+e.checked,
   e.answer==='correct'?1:e.answer==='wrong'?2:0,picks].join('');
}
function restoreLesson(){
 const code=location.hash.split('~')[1];
 if(!code || !(/^[0-5][0-3][01]{3}[012][01x]{5}$/.test(code)||/^[0-9][0-3][01]{3}[012][01x]{5}[012x]{6}([012x]{24})?$/.test(code)))return;
 feature(Number(code[0]));
 exercise.stage=Number(code[1]);
 exercise.grants=[code[2]==='1',code[3]==='1'];
 exercise.checked=code[4]==='1';
 exercise.answer=['','correct','wrong'][Number(code[5])];
 all('.quick').forEach((box,k)=>{
  const choice=code[k+6];
  if(choice && choice!=='x') $('[data-choice="'+choice+'"]',box)?.click();
 });
 try{ history.replaceState(null,'',location.hash.split('~')[0]) }catch{}
}
all('a.lang').forEach(a=>a.addEventListener('click',()=>{
 a.href=a.href.split('#')[0]+hashFor(routeParts().id)+'~'+lessonFlags();
}));
restoreLesson();


route();
