import test from 'node:test';
import assert from 'node:assert/strict';
import {summarize,priceWins,eth,resolve,compact} from './year.mjs';
// Synthetic boundary cases for unit tests only. No fixtures ship to the UI.
const wallet='0x'+'a'.repeat(40), second=Date.UTC(2026,0)/1000;
const b=(i,chainId=8453,ts=second)=>({bountyId:i,chainId,createdAt:String(ts),currency:'eth',relationship:{createdByProfile:true,fundedByProfile:true,contributionAmount:'1000000000000000001'}});
const c=(id,chainId,ts=second)=>({claimId:id,bounty:b(0,chainId,ts-1000),chainId,createdAt:ts,isAccepted:true});
const make=(bounties=[],claims=[])=>summarize({address:wallet,bounties,claims},wallet);
const win=(a,id=1)=>({id:0,chainId:1,currency:'eth',amount:'9999999999999999',winningClaim:{claimId:id,winner:{address:a}}});
test('includes first and last UTC seconds only',()=>{
 const end=Date.UTC(2027,0)/1000;
 const v=make([b(0,1,second-1),b(1),b(2,1,end-1),b(3,1,end)]);
 assert.equal(v.rows.length,2);assert.equal(v.created,2);assert.equal(v.counts[0],1);assert.equal(v.counts[11],1);
});
test('deduplicates inside a network, preserves matching IDs across networks',()=>{
 const v=make([b(0,1),b(0,1),b(0,42161),b(0,8453),b(0,137)]);
 assert.equal(v.created,3);assert.equal(v.funded,3);assert.equal(v.rows.length,3);
 assert.equal(eth(v.contributed),'3.000000000000000003');
 assert.equal(v.chains,3);assert(v.rows.some(x=>x.href==='https://poidh.xyz/mainnet/bounty/0'));
});
test('separates funded, created, own contribution and gross pool',()=>{
 const [a,f]=[b(1),b(2)];a.relationship.fundedByProfile=false;f.relationship.createdByProfile=false;f.amount='9000000000000000000';
 const v=make([a,f]);assert.equal(v.created,1);assert.equal(v.funded,1);assert.equal(eth(v.contributed),'1.000000000000000001');
});
test('accepted claim uses its own year, winning amount checked once',async()=>{
 const claim=c(1,1);let calls=0;
 const v=await priceWins(make([],[claim,claim,c(2,1,second-1)]),async u=>{
   assert.equal(u,'https://poidh.xyz/mainnet/bounty/0/data');calls++;return win(wallet);
 });
 assert.equal(calls,1);assert.equal(v.won,1);assert.equal(v.earned,9999999999999999n);
 assert.equal(v.rows[0].href,'https://poidh.xyz/mainnet/bounty/0?claim=1');
});
test('outages, wrong chains, canceled prizes and mismatched winner stay incomplete',async()=>{
 for(const bad of [null,win('0x0'),win(wallet,2),{...win(wallet),chainId:8453},{...win(wallet),isCanceled:true}]){
   const v=await priceWins(make([],[c(1,1)]),async()=>{if(!bad)throw Error();return bad});
   assert.equal(v.earned,0n);assert.equal(v.missingWins,1);
 }
});
test('pending and canceled claims do not pay',async()=>{
 const v=await priceWins(make([],['pending','bounty_canceled'].map((s,i)=>({...c(i,1),isAccepted:false,claimStatus:s}))),()=>{throw Error()});
 assert.equal(v.won,0);assert.equal(v.pending,1);assert.equal(v.missingWins,0);assert.equal(v.claim,2);
});
test('missing dates and unavailable contribution fields are flagged',()=>{
 const r=b(0);r.relationship.contributionAmount=null;
 const v=make([r,b(1,1,0)]);assert.equal(v.missingFunds,1);assert.equal(v.missingDates,1);
});
test('empty year and tiny amounts',()=>{
 assert.equal(make().peak,-1);assert.equal(eth(0n),'0');assert.equal(eth(1n),'0.000000000000000001');assert.equal(compact(1n),'<0.000001');
});
test('invalid input never reaches ENS',async()=>{
 for(const s of ['','0xab','a/b.eth','https://x.eth','..eth','hi there.eth'])
   await assert.rejects(resolve(s),/full 0x/);
 assert.equal(await resolve(wallet),wallet);assert.throws(()=>summarize({address:'x'},wallet));
});
