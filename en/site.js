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
  nav.setAttribute('aria-label',('Main'));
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
const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[?؟.,،]/g,' ').trim();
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
  $('#filtered').textContent=searching?(count===1?'1 lesson found':count+' lessons found'):'';
}
search.addEventListener('input',filter);
$('#clear').onclick=()=>{search.value='';filter();search.focus()};
function renderPage(id){
  if(groups.some(g=>g.id===id)){
    topic=id;
    search.value='';
  } else if(['','top','tasks','about'].includes(id)) topic='';
  const title=baseTitle;
  document.title=taskIds.includes(id)?$('h2',dialogFor(id)).textContent+' | '+('Wesh & Shenu'):title;
  search.placeholder=('Find a lesson');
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
    ('Let Noura in'),
    ('Why was Omar blocked?'),
    ('Take access back'),
    ('Both accounts are blocked')
  ];
  const goals=[
    ('Noura and Omar have the same link. Only the people you select can open the file. Give Noura access and keep Omar out.'),
    ('Noura opened the file. Omar tried the same link and saw “Access denied.” What made the difference?'),
    ('Noura has finished reading. Remove her permission, then make sure neither account can open the file.'),
    ('You gave only Noura access, checked why Omar was blocked, and removed the permission. The link stayed the same. The access list changed.')
  ];
  $('#progress').textContent=done?('Lesson complete'):('Step '+(stage+1)+' of 3');
  $('#practice-title').textContent=titles[stage];
  $('#goal').textContent=goals[stage];
  $('#permissions').hidden=explain||done;
  $('#why').hidden=!explain;
  const passed=explain ? answer==='correct' : checked && grants[0]===(stage===0) && !grants[1];
  for(let k=0;k<2;k++){
    $('#person-'+k).checked=grants[k];
    $('#status-'+k).textContent=checked?grants[k]?('File opened'):('Access denied'):'';
  }
  for(const button of all('#why button'))button.setAttribute('aria-pressed',String(button.id===answer));
  const fb=$('#feedback');
  fb.hidden=done || !(explain?answer:checked);
  fb.className=passed?'success':'retry';
  if(explain)fb.textContent=passed?('Exactly. Sending Omar the same link again wouldn’t change his permission.'):('Look at the names on the access list. Who had permission?');
  else if(stage===0)fb.textContent=passed?('Noura can open the file. Omar can’t.'):('Try again. Select only Noura, then test both accounts.');
  else fb.textContent=passed?('Neither account can open the file.'):('Remove both names, then test again.');
  $('#next').hidden=done||!passed;
  $('#next').textContent=stage===2?('Finish lesson'):('Continue');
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
const features=[["welcome",["Go ahead,", "ask “what?”", "Everybody nods along to sale prices, shared files, and AI. Here you get to stop, poke at it, and find out how it works. Each lesson takes a couple of minutes."]],["link",["Who can open","this link?","You sent the link. Did you give them access? Try it with two test accounts and see who gets in."]],["check-the-date",["Did AI get","it right?","The date looks right. The instructions changed. Can you catch the mistake before you hit send?"]],["pencil-price",["Which pack","wins?","Six pencils for 12 riyals or ten for 15? There’s a quick way to compare the price of one pencil."]],["two-reminders",["Why did it","ring twice?","You set one due date and got two reminders. Follow the clues to find out what happened."]],["still-open",["Still got","access?","You removed a link, but the file still opens. Find the other ways someone might get in."]],["existing-access",["Just the","link?","Your teammate already has access. Send a shortcut without giving anyone else permission."]],["discount-comparison",["Which discount","saves more?","A backpack costs 80 riyals. Compare a fixed discount with a percentage."]],["bits-and-bytes",["Bits or","bytes?","A 100 MB file and a 40 Mb/s connection. How long does the download take?"]],["check-the-ninety",["Is 90%","a guarantee?","18 correct answers out of 20. What can we really say about the next answer?"]]];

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
  $('span',mainLink).textContent=welcome?'Pick a topic':'Try the lesson';
  $('span',moreLink).textContent=welcome?'Surprise me':practice?'Read the steps':'See all topics';
  $('.cast-position span').textContent=((showing+1)+' / '+features.length);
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
