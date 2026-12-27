'use strict';
// "Try your own numbers" sliders. All math happens on the page and nothing is sent or saved.
{
const ar=document.documentElement.lang==='ar';
const f=(n,d=2)=>n.toLocaleString(ar?'ar-SA-u-nu-arab':'en-US',{maximumFractionDigits:d});
const T=(en,arabic)=>ar?arabic:en;
const rules={bottles:v=>{const n=v.p*v.b,k=Math.ceil(n/12);return T(`${f(n)} bottles needed. Packs of 12 to buy: ${f(k)}. Extra bottles: ${f(k*12-n)}.`,`تحتاج ${f(n)} قارورة. عدد الكراتين: ${f(k)}. القوارير الزايدة: ${f(k*12-n)}.`)},
'stacked-discounts':v=>{const x=v.p*(1-v.a/100)*(1-v.b/100),o=100*(1-(1-v.a/100)*(1-v.b/100));return T(`You pay ${f(x)} riyals. Together the discounts take off ${f(o)}%.`,`تدفع ${f(x)} ريال. الخصمين مع بعض نزّلوا ${f(o)}٪.`)},
'pizza-size':v=>{const a=Math.PI*v.d*v.d/4;return T(`About ${f(a,0)} square cm, or ${f(a/v.p,1)} square cm per riyal.`,`${f(a,0)} سم مربع تقريبًا، يعني ${f(a/v.p,1)} سم مربع لكل ريال.`)},
'trip-fuel':v=>T(`${f(v.d)} ÷ 100 × ${f(v.r)} = ${f(v.d*v.r/100)} liters`,`${f(v.d)} ÷ ${f(100)} × ${f(v.r)} = ${f(v.d*v.r/100)} لتر`),
'faster-route':v=>{const m=v.d/v.s*60;return T(`${f(m,1)} minutes driving + ${f(v.w)} waiting = ${f(m+v.w,1)} minutes`,`${f(m,1)} دقيقة سواقة + ${f(v.w)} انتظار = ${f(m+v.w,1)} دقيقة`)},
'down-then-up':v=>{const a=v.p*(1-v.r/100);return T(`Down to ${f(a)} riyals, then back up to ${f(a*(1+v.r/100))}.`,`ينزل إلى ${f(a)} ريال، وبعدها يرتفع إلى ${f(a*(1+v.r/100))}.`)},
'double-recipe':v=>{const k=v.n/12;return T(`Multiply by ${f(k)}: ${f(200*k)} g flour, ${f(100*k)} g sugar, ${f(2*k)} eggs.`,`اضرب في ${f(k)}: ${f(200*k)} غرام طحين، ${f(100*k)} غرام سكر، ${f(2*k)} بيض.`)},
'different-rankings':v=>{const w=v.w/100,a=9*w+4*(1-w),b=6*w+9*(1-w);return T(`Picnic ${f(a,3)}, movie night ${f(b,3)}. ${Math.abs(a-b)<1e-9?"It's a tie.":a>b?'The picnic wins.':'Movie night wins.'}`,`الحديقة ${f(a,3)}، والفيلم ${f(b,3)}. ${Math.abs(a-b)<1e-9?'تعادل.':a>b?'تفوز الحديقة.':'يفوز الفيلم.'}`)}};
document.querySelectorAll('.play').forEach(box=>{
  const inputs=[...box.querySelectorAll('input')], result=box.querySelector('output'), rule=rules[box.dataset.play];
  const update=()=>{
    const v={};
    inputs.forEach(i=>{ v[i.dataset.key]=Number(i.value); i.previousElementSibling.querySelector('.play-value').textContent=f(Number(i.value)); });
    result.textContent=rule(v);
  };
  inputs.forEach(i=>i.addEventListener('input',update));
  update();
});
}
