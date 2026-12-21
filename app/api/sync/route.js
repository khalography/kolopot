export const maxDuration=60;
import {treasurerPayments,txMemo} from '../../../lib/stellar.js';
import {loadRecord,saveRecord,recordResponse,publicState} from '../../../lib/potstore.js';
import {canContribute} from '../../../lib/policy.mjs';
import {parseMemo,nameForSlug,mergeContributions} from '../../../lib/kolopot.mjs';
export async function POST(req){ try{
  const body=await req.json().catch(()=>({}));
  const record=await loadRecord(req,body.potId);
  if(!record?.state?.pot) return Response.json({error:'No pot found. Open the invite link again.'},{status:404});
  const s=record.state;
  const known=new Set(s.contributions.map(c=>c.hash));
  const payments=await treasurerPayments(s.pot.treasurerPub);
  const incoming=[]; let skipped=0;
  for(const p of payments){
    if(known.has(p.hash)) continue;
    const memo=await txMemo(p.hash).catch(()=>null);
    const parsed=parseMemo(memo||'');
    if(!parsed||parsed.potId!==s.pot.id){ skipped++; continue; }
    if(!canContribute(s.pot,[...s.contributions,...incoming],p.amount).ok){ skipped++; continue; }
    incoming.push({member:nameForSlug(s.members,parsed.slug),amount:p.amount,hash:p.hash,source:p.source,via:'address',at:p.at});
  }
  incoming.sort((a,b)=>a.at-b.at);
  const {contributions,added}=mergeContributions(s.contributions,incoming);
  s.contributions=contributions;
  if(added.length) await saveRecord(record);
  const res=recordResponse(record);
  const data=await res.json();
  return Response.json({...data,sync:{added:added.length,skipped}},{headers:res.headers});
}catch(e){ return Response.json({error:String(e&&e.message||e)},{status:502}); }
}
