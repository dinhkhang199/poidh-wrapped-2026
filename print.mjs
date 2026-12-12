import {short,compact,months} from './year.mjs';
const TAU=Math.PI*2;
export const palettes=[
  ['#5425ed','#faf6ff','#e0ff52','#ff7749','#22134d','#aa98ff'],
  ['#102f2a','#edfff4','#7affbc','#ffb4df','#061e1b','#7caaa1'],
  ['#fb4d30','#221220','#fff493','#ffa9ca','#63162a','#ffb894']
];
const money=(v,missing)=>missing?'Incomplete':compact(v);

// Every turn is one month. Layers show activity with a log scale so a quiet month stays visible.
function bloom(c,x,y,r,v,p){
  const [,ink,hot,warm,shadow,soft]=p;
  const seed=parseInt(v.wallet.slice(2,10),16)||26;
  const layers=3+seed%4;
  const max=Math.max(1,...v.counts), twist=(seed%101)/101;
  c.save();c.translate(x,y);c.scale(r,r);
  function circle(radius,fill,stroke,l=.003) {
    c.beginPath();c.arc(0,0,radius,0,TAU);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=l;c.strokeStyle=stroke;c.stroke()}
  }
  circle(1.04,null,soft);
  circle(.967,null,soft);
  for(let i=0;i<120;i++){
    c.rotate(TAU/120);c.strokeStyle=i%10===0?ink:soft;c.lineWidth=i%10===0?.008:.003;
    c.beginPath();c.moveTo(0,-1.04);c.lineTo(0,i%10===0?-1.099:-1.063);c.stroke();
  }
  for(let j=0;j<3;j++){
    c.save();c.rotate(twist+j*TAU/3);
    for(let i=0;i<24;i++){
      c.rotate(.017);
      c.beginPath();c.ellipse(0,0,.91-i*.006,.46-i*.005,.32,0,TAU);
      c.strokeStyle=soft;c.globalAlpha=.46;c.lineWidth=.0025;c.stroke();
    } c.restore();
  }
  for(let i=0;i<12;i++){
    c.save();c.rotate(i*TAU/12);
    const freq=Math.log(1+v.counts[i])/Math.log(max+1);
    const len=.45+.5*freq + (((seed >>> (i*2)) & 3)/60);
    c.rotate(.03+twist*.08);
    c.beginPath();c.moveTo(0,-.14);
    c.bezierCurveTo(-.14,-.32,-len*.29,-len*.84,-.02,-len);
    c.bezierCurveTo(.22*len,-len*.85,.14,-.41,0,-.14);
    c.fillStyle=v.counts[i]?(i===v.peak?warm:hot):soft;c.fill();
    c.save();c.clip();c.strokeStyle=shadow;c.lineWidth=.005;
    for(let t=0;t<layers+6;t++){
      c.beginPath();c.moveTo(0,-.12);
      c.quadraticCurveTo(.19-t*.033,-.48,.075-t*.017,-len*1.03);c.stroke();
    }
    c.restore();
    if(i===v.peak){c.translate(0,-len+.095);circle(.036,ink,shadow,.008)}
    c.restore();
  }
  circle(.258,shadow);circle(.22,null,ink,.007);circle(.188,hot);
  c.rotate(twist);
  c.beginPath();
  for(let i=0;i<16;i++){const r=i%2?.056:.15;c.lineTo(r*Math.cos(i*TAU/16),r*Math.sin(i*TAU/16))}
  c.fillStyle=shadow;c.fill();circle(.025,hot);
  c.restore();
}
export function poster(canvas,v,theme=0,format='feed',cover=false){
  const p=palettes[theme], [bg,ink,hot,warm,shadow,soft]=p;
  const wide=format==='wide', tall=format==='tall';
  canvas.width=tall?1080:wide?1600:1200;canvas.height=tall?1350:wide?900:630;
  const c=canvas.getContext('2d'), scale=canvas.width/1200, h=canvas.height/scale;
  c.scale(scale,scale);c.fillStyle=bg;c.fillRect(0,0,1200,h);
  function text(str,x,y,size,weight=600,color=ink,max=1180,align='left'){
    c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px Space, Arial, sans-serif';
    c.fillText(String(str),x,y,max);
  }
  function line(x,y,w,color=soft){c.fillStyle=color;c.fillRect(x,y,w,2)}
  const top=wide?22:0;
  if(cover){
    bloom(c,914,310,243,v,p);
    text('POIDH   /   BASE BOUNTY #1592',52,82,28,700,hot);
    text('Your year',44,235,119,700,ink,605);
    text('in proofs.',44,353,122,700,ink,605);
    text('Wrapped 2026',50,464,65,700,hot);
    text('Ethereum    +    Arbitrum    +    Base',52,568,29,500);
    return;
  }
  const left=52;
  text('poidh',left,68+top,tall?56:42,700);
  text('WRAPPED  /  2026',tall?245:197,65+top,tall?34:25,700,hot);
  text('01 — 12',1148,65+top,tall?32:23,600,ink,174,'right');
  if(tall){
    text(short(v.wallet),left,174,80,700);
    bloom(c,600,548,306,v,p);
  } else {
    text(short(v.wallet),left-4,167+top,75,700,ink,594);
    bloom(c,907,h/2-2,217,v,p);
  }
  const y=tall?929:237+top,unit=tall?275:157;
  const metrics=[[v.created,'Created'],[v.funded,'Funded'],[v.claim,'Claims'],[v.won,'Wins']];
  for(const [i,[num,label]] of metrics.entries()){
    text(num,left+i*unit,y+(tall?62:41),tall?86:65,700,i===3?hot:ink,unit-9);
    text(label,left+i*unit,y+(tall?110:77),tall?35:25,500);
  }
  const m=tall?1118:377+top;
  line(left,m,tall?1096:600);
  for(const [i,[amount,label]] of [[money(v.contributed,v.missingFunds),'ETH contributed'],[money(v.earned,v.missingWins),'ETH earned · gross']].entries()){
    const x=left+i*(tall?548:311);
    text(amount,x,m+(tall?85:62),tall?59:42,700,hot,tall?495:285);
    text(label,x,m+(tall?129:99),tall?33:24,500);
  }
  const yy=h-(tall?145:86);line(left,yy,1096);
  const details=v.peak<0?'No activity yet':v.days+' active day'+(v.days===1?'':'s')+'   /   '+months[v.peak]+' was busiest';
  text(details,left,h-(tall?77:34),tall?36:23,600,ink,tall?745:625);
  text('BASE  #1592',1148,h-(tall?77:34),tall?30:23,700,hot,263,'right');
  if(tall)text('Ethereum    +    Arbitrum    +    Base',left,h-26,26,500);
}
