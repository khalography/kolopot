export const maxDuration=60;
import {pay,verifyContribution} from '../../../lib/stellar.js';
import {loadRecord,saveRecord,recordResponse} from '../../../lib/potstore.js';
import {canContribute} from '../../../lib/policy.mjs';
import {memoFor,mergeContributions} from '../../../lib/kolopot.mjs';
export async function POST(req){ try{
  const body=await req.json();
  const record=await loadRecord(req,body.potId);
  if(!record?.state?.pot) return Response.json({error:'No pot found. Open the invite link again.'},{status:404});
  const s=record.state;
  const member=String(body.member||'').trim().slice(0,30);
  if(!member) return Response.json({error:'Your name is needed for the card'},{status:400});
  let entry;
  if(body.mode==='wallet'){
    if(!/^[a-f0-9]{64}$/i.test(body.hash||'')) return Response.json({error:'Missing transaction hash'},{status:400});
    if(s.contributions.some(c=>c.hash===body.hash)) return Response.json({error:'That payment is already stamped on the card'},{status:400});
    const v=await verifyContribution(body.hash,s.pot.treasurerPub,memoFor(s.pot.id,member));
    const check=canContribute(s.pot,s.contributions,v.amount);
    if(!check.ok) return Response.json({error:check.reason+' (payment is on-chain; contact the organiser)'},{status:400});
    entry={member,amount:v.amount,hash:body.hash,source:v.source,via:'wallet',at:v.at};
  }else{
    if(s.pot.mode!=='demo') return Response.json({error:'This is a real pot. Contribute with your wallet or by address.'},{status:400});
    const amount=Number(body.amount);
    const check=canContribute(s.pot,s.contributions,amount);
    if(!check.ok) return Response.json({error:check.reason},{status:400});
    const secret=record.secrets.members[member];
    if(!secret) return Response.json({error:'Unknown demo member'},{status:400});
    const hash=await pay(secret,s.pot.treasurerPub,amount,memoFor(s.pot.id,member));
    const pub=s.members.find(m=>m.name===member)?.pub;
    entry={member,amount,hash,source:pub,via:'demo',at:Date.now()};
  }
  s.contributions=mergeContributions(s.contributions,[entry]).contributions;
  await saveRecord(record);
  return recordResponse(record);
}catch(e){ return Response.json({error:String(e&&e.message||e)},{status:502}); }
}
