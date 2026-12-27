'use strict';
// Small-screen menu for the About page. Everything else on it is plain HTML.
const menu=document.querySelector('button.menu'), nav=document.querySelector('#links'), mast=document.querySelector('.mast');
function menuState(open){
  menu.setAttribute('aria-expanded',String(open));
  nav.classList.toggle('open',open);
}
menu.addEventListener('click',()=>{
  const open=menu.getAttribute('aria-expanded')!=='true';
  menuState(open);
  if(open) nav.querySelector('a').focus();
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && nav.classList.contains('open')){ menuState(false); menu.focus(); }
});
document.addEventListener('click',e=>{ if(!mast.contains(e.target)) menuState(false); });
mast.addEventListener('focusout',e=>{ if(e.relatedTarget && !mast.contains(e.relatedTarget)) menuState(false); });
