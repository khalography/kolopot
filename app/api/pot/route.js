export const maxDuration=60;
import * as StellarSdk from '@stellar/stellar-sdk';
import {fund} from '../../../lib/stellar.js';
import {saveRecord,recordResponse} from '../../../lib/potstore.js';
import {MEMBERS} from '../../../lib/store.js';
import {isValidStellarAddress,newPotId} from '../../../lib/kolopot.mjs';
export async function POST(req){ try{
  const body=await req.json().catch(()=>({}));
  const mode=body.mode==='demo'?'demo':'real';
  const title=String(body.title||'Funke aso-ebi pot').trim().slice(0,60);
  const goal=Number(body.goal||100);
  if(!(goal>0)||goal>100000) return Response.json({error:'Goal must be between 1 and 100,000 XLM'},{status:400});
  const days=Math.min(365,Math.max(1,Number(body.days||7)));
  const beneficiary=String(body.beneficiary||'Funke').trim().slice(0,40)||'Funke';
  let beneficiaryPub=String(body.beneficiaryAddress||'').trim();
  const secrets={treasurer:null,members:{},beneficiary:null};
  if(beneficiaryPub){
    if(!isValidStellarAddress(beneficiaryPub)) return Response.json({error:'Beneficiary address is not a valid Stellar address (G…, 56 characters)'},{status:400});
  }else if(mode==='real'){
    return Response.json({error:'Real mode needs the beneficiary Stellar address (G…) so payout goes to their wallet'},{status:400});
  }
  const names=[...new Set((Array.isArray(body.members)?body.members:[]).map(n=>String(n).trim().slice(0,30)).filter(Boolean))].slice(0,12);
  const memberNames=names.length>=2?names:MEMBERS;
  const treasurer=StellarSdk.Keypair.random(); secrets.treasurer=treasurer.secret();
  const members=memberNames.map(name=>({name,pub:null}));
  const fundJobs=[fund(treasurer.publicKey())];
  if(!beneficiaryPub){ const ben=StellarSdk.Keypair.random(); secrets.beneficiary=ben.secret(); beneficiaryPub=ben.publicKey(); fundJobs.push(fund(beneficiaryPub)); }
  if(mode==='demo'){
    for(const m of members){ const kp=StellarSdk.Keypair.random(); secrets.members[m.name]=kp.secret(); m.pub=kp.publicKey(); fundJobs.push(fund(m.pub)); }
  }
  await Promise.all(fundJobs);
  const state={pot:{id:newPotId(),mode,title,goal,cap:goal*1.5,deadline:Date.now()+days*864e5,beneficiary,beneficiaryPub,treasurerPub:treasurer.publicKey(),settled:null,createdAt:Date.now()},members,contributions:[],settlements:[]};
  const record={state,secrets};
  await saveRecord(record);
  return recordResponse(record);
}catch(e){ return Response.json({error:String(e&&e.message||e)},{status:502}); }
}
