// poidh publishes IDs per network. Prices stay in wei until display.
export const networks = new Map([[8453, 'Base'], [42161, 'Arbitrum'], [1, 'Ethereum']]);
const slugs = {1:'mainnet', 8453:'base', 42161:'arbitrum'};
export const address = /^0x[\da-f]{40}$/i;
export const short = a => a.slice(0,6)+'…'+a.slice(-4);
export const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const start = Date.UTC(2026,0)/1000;
const end = Date.UTC(2027,0)/1000;
const validId = n => n !== null && /^\d+$/.test(String(n)) && Number.isSafeInteger(Number(n));
const wei = s => typeof s==='string' && /^\d+$/.test(s) ? BigInt(s) : null;
export function eth(v) {
  const str=v.toString().padStart(19,'0');
  return (str.slice(0,-18)+'.'+str.slice(-18)).replace(/0+$/,'').replace(/\.$/,'');
}
export function compact(v) {
  const s=eth(v);
  if(s.length<=10) return s;
  if(v<1000000000000n) return '<0.000001';
  return '≈'+Number(s).toFixed(6).replace(/0+$/,'').replace(/\.$/,'');
}
export async function json(url, signal, ms=25000) {
  const ctrl=new AbortController(), stop=()=>ctrl.abort();
  if(signal?.aborted) stop();
  signal?.addEventListener('abort',stop,{once:true});
  const timer=setTimeout(stop,ms);
  try {
    const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
    if(!res.ok) throw Error('HTTP '+res.status);
    return await res.json();
  } finally { clearTimeout(timer); signal?.removeEventListener('abort',stop); }
}
export async function resolve(value, signal) {
  const q=value.trim().toLowerCase();
  if(address.test(q)) return q;
  if(!q.endsWith('.eth') || q.length>255 || !q.split('.').every(s=>s.length>0 && s.length<128) ||
     /[\s\\/:@#?%\u0000-\u001f]/.test(q))
    throw Error('Use a full 0x address or a name ending in .eth.');
  for(const base of ['https://api.ensideas.com/ens/resolve/','https://api.ensdata.net/']) {
    try {
      const r=await json(base+encodeURIComponent(q),signal,6500);
      if(address.test(r.address) && BigInt(r.address)!==0n) return r.address.toLowerCase();
    } catch(e) { if(signal?.aborted) throw e; }
  }
  throw Error('Couldn’t resolve that name. Check the spelling or try its 0x address.');
}
export function summarize(data, wallet) {
  if(!data || data.address?.toLowerCase()!==wallet.toLowerCase() || !Array.isArray(data.bounties) || !Array.isArray(data.claims))
    throw Error('Account data unavailable. Please try again.');
  const rows=[], seen=new Set();
  let missingDates=0;
  function add(x,claim){
    const b=claim?x.bounty:x, chain=Number(x.chainId);
    if(!networks.has(chain) || !b || Number(b.chainId)!==chain || b.currency!=='eth') return;
    const ts=Number(x.createdAt);
    if(!Number.isFinite(ts) || ts<=0){missingDates++;return;}
    if(ts<start || ts>=end) return;
    if(!validId(b.bountyId) || (claim && !validId(x.claimId))) return;
    const id=Number(b.bountyId), cid=claim?Number(x.claimId):null;
    const key=chain+'/'+(claim?'c'+cid:'b'+id);
    if(seen.has(key))return;
    const rel=b.relationship, created=!claim && rel?.createdByProfile===true;
    const funded=!claim && rel?.fundedByProfile===true;
    if(!claim && !created && !funded)return;
    const won=claim && x.isAccepted===true;
    const url='https://poidh.xyz/'+slugs[chain]+'/bounty/'+id;
    const day=new Date(ts*1000);
    rows.push({key,chain,ts,month:day.getUTCMonth(),day:day.toISOString().slice(0,10),
      created,funded,claim,won,pending:claim && x.claimStatus==='pending',
      id,cid,bountyTitle:b.title||'Bounty #'+id,title:x.title||(claim?'Claim #'+cid:'Bounty #'+id),
      href:url+(claim?'?claim='+cid:''),url,contributed:funded?wei(rel.contributionAmount):0n,
      earned:won?null:0n,canceled:b.isCanceled===true});
    seen.add(key);
  }
  data.bounties.forEach(b=>add(b,false));
  data.claims.forEach(c=>add(c,true));
  rows.sort((a,b)=>b.ts-a.ts || a.key.localeCompare(b.key));
  return totals(rows,wallet,missingDates);
}
export function totals(rows,wallet,missingDates=0) {
  const counts=Array(12).fill(0);
  const n={created:0,funded:0,claim:0,won:0,pending:0};
  let contributed=0n,earned=0n,missingFunds=0,missingWins=0;
  for(const row of rows){
    counts[row.month]++;
    for(const k in n) if(row[k])n[k]++;
    if(row.contributed===null) missingFunds++; else contributed+=row.contributed;
    if(row.earned===null) missingWins++; else earned+=row.earned;
  }
  const peak=rows.length?counts.indexOf(Math.max(...counts)):-1;
  const days=new Set(rows.map(r=>r.day)).size;
  const chains=new Set(rows.map(r=>r.chain)).size;
  return {rows,wallet,missingDates,...n,counts,contributed,earned,missingFunds,missingWins,peak,days,chains};
}
export async function priceWins(view, retrieve) {
  const queue=view.rows.filter(r=>r.won);
  const worker=async()=>{
    while(queue.length){
      const row=queue.shift();
      try {
        const b=await retrieve(row.url+'/data');
        const w=b.winningClaim;
        if(Number(b.chainId)===row.chain && validId(b.id) && Number(b.id)===row.id &&
           b.currency==='eth' && validId(w?.claimId) && Number(w.claimId)===row.cid &&
           w.winner?.address?.toLowerCase()===view.wallet.toLowerCase() && !b.isCanceled)
          row.earned=wei(b.amount);
      } catch { /* Keep the missing amount explicit. Never price a win at zero by default. */ }
    }
  };
  await Promise.all(Array.from({length:Math.min(4,queue.length)},worker));
  return totals(view.rows,view.wallet,view.missingDates);
}
