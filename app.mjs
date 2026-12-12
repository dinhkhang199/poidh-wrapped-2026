import {resolve,short,months,networks,eth,summarize,priceWins,json} from './year.mjs';
import {poster} from './print.mjs';

const host='0x4123282cf01ff00d31ce2834863dd266a2fe6806';
const example='0x10fc964ef70c8467cd8c53e9ed9347422adf96a8';
const $=id=>document.getElementById(id);
const node=(tag,text,cl='')=>{
  const n=document.createElement(tag); n.textContent=text; n.className=cl;return n;
};
function link(url,text) {
  const a=node('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
}
let active,view,theme=0,limit=12;
const format=()=>$('size').value;
const type=r=>r.won?'Won':r.claim?(r.pending?'Pending':'Submitted'):r.created?(r.funded?'Created + funded':'Created'):'Funded';
const amount=(n,partial)=>partial?'Incomplete':eth(n);
for(const [i,m] of months.entries()) $('month').add(new Option(m,i));
function draw(){
  if(!view)return;
  $('preview').classList.toggle('tall',format()==='tall');
  poster($('poster'),view,theme,format());
  $('poster').setAttribute('aria-label','2026 wrap for '+short(view.wallet)+' with '+view.claim+' claims and '+view.won+' wins. Complete figures below.');
  $('blank').hidden=true;
}
function showRows(reset=true){
  if(!view)return;
  if(reset)limit=12;
  const [k,t,m]=['network','activity','month'].map(i=>$(i).value);
  const rows=view.rows.filter(x=>(!k||x.chain===+k)&&(!t||x[t])&&(!m||x.month===+m));
  $('matches').textContent=rows.length?'Showing '+Math.min(limit,rows.length)+' of '+rows.length+' entries · dates in UTC':'No entries match these filters.';
  $('history').replaceChildren();
  for(const x of rows.slice(0,limit)){
    const row=node('article','','entry');
    const info=node('div',''),detail=node('small','');
    info.append(link(x.href,x.title+' ↗'));
    detail.append(networks.get(x.chain)+' / ');
    if(x.claim) detail.append('Claim #'+x.cid+' · ',link(x.url,x.bountyTitle+' #'+x.id));
    else detail.append('Bounty #'+x.id+(x.canceled?' · Canceled':''));
    info.append(detail);
    const n=x.claim?x.earned:x.contributed;
    const q=n===null?'Amount unavailable':n===0n?'':eth(n)+' ETH '+(x.won?'gross':'in');
    row.append(node('span',x.day.slice(5)+' · 26','stamp'),node('span',type(x),'type'+(x.won?' win':'')),info,node('span',q,'amount'));
    $('history').append(row);
  }
  $('more').hidden=rows.length<=limit;
  Array.from($('chart').children).forEach((el,i)=>el.setAttribute('aria-pressed',m===String(i)));
}
function render(label){
  const v=view;
  $('heading').textContent=label||'Your 2026 activity';
  const a=$('profile');a.href='https://poidh.xyz/account/'+v.wallet;
  a.textContent=short(v.wallet)+' ↗';a.title=v.wallet;
  $('stats').replaceChildren();
  for(const [title,count] of [['Bounties created',v.created],['Bounties funded',v.funded],['Claims submitted',v.claim],['Claims won',v.won],['ETH contributed',amount(v.contributed,v.missingFunds)],['ETH earned · gross',amount(v.earned,v.missingWins)]]){
    const d=node('div','');
    d.append(node('b',count,String(count).length>9?'lengthy':''),node('span',title));
    $('stats').append(d);
  }
  $('empty').hidden=!!v.rows.length;
  $('incomplete').textContent=[
    v.missingWins?v.missingWins+' winning amounts could not be confirmed. Retry the lookup to refresh.':'',
    v.missingDates?v.missingDates+' entries lacked a date and were excluded.':'',
    v.missingFunds?v.missingFunds+' contributions lacked an amount.':''
  ].filter(Boolean).join(' ');
  $('chart').replaceChildren();
  v.counts.forEach((n,i)=>{
    const button=node('button','',v.peak===i?'peak':'');
    button.title=months[i]+' · '+n+' entries';
    button.setAttribute('aria-label','Filter to '+button.title);
    const bar=node('i','');bar.style.height=(n?Math.max(5,Math.round(67*n/Math.max(...v.counts))):2)+'px';
    button.append(n||'',bar,months[i][0]);
    button.onclick=()=>{$('month').value=$('month').value===String(i)?'':String(i);showRows()};
    $('chart').append(button);
  });
  $('chains').replaceChildren();
  for(const [id,name] of networks){
    const rows=v.rows.filter(r=>r.chain===id);
    const p=node('p','');
    p.append(node('b',name),rows.length+' entries · '+rows.filter(x=>x.won).length+' won');
    $('chains').append(p);
  }
  const best=v.rows.filter(x=>x.won).sort((a,b)=>Number((b.earned??-1n)-(a.earned??-1n)))[0];
  const feature=best||v.rows.find(x=>x.claim)||v.rows[0];
  $('highLabel').textContent=best?'Top winning proof':feature?.claim?'Latest proof':'Latest bounty';
  $('highlight').replaceChildren();
  if(feature)$('highlight').append(link(feature.href,feature.title+' ↗'),node('p',networks.get(feature.chain)+' · '+feature.day+(best?.earned?' · '+eth(best.earned)+' ETH gross':''),'caption'));
  $('highlights').hidden=!feature;
  $('flower').textContent=feature?'One petal per month, clockwise from January. '+months[v.peak]+' led with '+v.counts[v.peak]+' '+(v.counts[v.peak]===1?'entry.':'entries.')+' Shape varies by address.':'No dated entries to chart. This quiet print is still unique to the address.';
  $('result').hidden=false;
  for(const id of ['network','activity','month'])$(id).value='';
  showRows();draw();
  $('copy').disabled=false;
  $('save').disabled=!!(v.missingFunds||v.missingWins||v.missingDates);
}
async function load(q,exampleLabel=''){
  active?.abort();
  const request=new AbortController(), signal=request.signal;active=request;
  view=null;
  $('result').hidden=true;
  $('copy').disabled=$('save').disabled=true;
  $('preview').classList.remove('tall');
  $('poster').width=1200;$('poster').height=630;
  $('status').textContent='';
  $('blank').hidden=false;$('blank').textContent='Looking up public records…';
  $('copy').textContent='Copy link';
  try{
    const wallet=await resolve(q,signal);
    const data=await json('https://poidh.xyz/account/'+wallet+'/data',signal,45000);
    const initial=summarize(data,wallet);
    if(signal.aborted)return;
    if(initial.won)$('blank').textContent='Checking '+initial.won+' winning '+(initial.won===1?'claim…':'claims…');
    const complete=await priceWins(initial,u=>json(u,signal,16000));
    await document.fonts.load('700 48px Space').catch(()=>{});
    if(signal.aborted)return;
    view=complete;
    render(exampleLabel);
    if(!exampleLabel)history.replaceState(null,'','#'+wallet);
    else if(location.hash)history.replaceState(null,'',location.pathname);
  }catch(e){
    if(signal.aborted)return;
    $('blank').textContent='No poster yet';
    $('status').textContent=/^(Use a full|Couldn’t resolve|Account data)/.test(e.message)?e.message:'Couldn’t load poidh. Check the connection and try again.';
  }
}
$('lookup').onsubmit=e=>{ e.preventDefault();load($('wallet').value) };
$('explore').onclick=()=>{$('wallet').value='';load(example,'Three-chain example')};
$('demo').onclick=()=>{$('wallet').value='';load(host,'Bounty host’s 2026')};
for(const id of ['network','activity','month'])$(id).onchange=()=>showRows();
$('more').onclick=()=>{limit+=24;showRows(false)};
$('size').onchange=draw;
for(const button of document.querySelectorAll('[data-color]'))button.onclick=()=>{
  theme=+button.dataset.color;
  for(const el of document.querySelectorAll('[data-color]'))el.setAttribute('aria-pressed',String(button===el));
  draw();
};
$('save').onclick=()=>{
  if(!view)return;
  const a=document.createElement('a');
  a.download='poidh-2026-'+view.wallet.slice(0,8)+'-'+format()+'.png';
  a.href=$('poster').toDataURL('image/png');a.click();
};
$('copy').onclick=async()=>{
  if(!view)return;
  const url=location.origin+location.pathname+'#'+view.wallet+'/'+theme+'/'+format();
  try{await navigator.clipboard.writeText(url);$('copy').textContent='Copied ✓';setTimeout(()=>$('copy').textContent='Copy link',2000)}
  catch{window.prompt('Copy this public link',url)}
};
function openLink(){
  if(location.hash==='#method'){$('method').open=true;if(view)return;}
  const [q,color,size]=location.hash.slice(1).split('/');
  if(q && q!=='method'){
    if(['0','1','2'].includes(color))document.querySelector('[data-color="'+color+'"]').click();
    if(['wide','tall','feed'].includes(size))$('size').value=size;
    $('wallet').value=q;load(q);
  }else load(host,'Bounty host’s 2026');
}
document.querySelector('a[href="#method"]').onclick=e=>{
  e.preventDefault();$('method').open=true;$('method').scrollIntoView();
};
window.addEventListener('hashchange',openLink);
openLink();
