export const maxDuration=60;
import {pay} from '../../../lib/stellar.js';
import {loadRecord,saveRecord,recordResponse} from '../../../lib/potstore.js';
import {canSettle} from '../../../lib/policy.mjs';
export async function POST(req){ try{
  const body=await req.json().catch(()=>({}));
  const record=await loadRecord(req,body.potId);
  if(!record?.state?.pot) return Response.json({error:'No pot found'},{status:404});
  const s=record.state;
  // Demo clock only in demo mode; real pots settle on the real deadline.
  const now=(body.forceDeadline&&s.pot.mode==='demo')?s.pot.deadline:Date.now();
  const decision=canSettle(s.pot,s.contributions,now);
  if(!decision.ok) return Response.json({error:decision.reason},{status:400});
  const secret=record.secrets.treasurer;
  if(decision.action==='payout'){
    const hash=await pay(secret,s.pot.beneficiaryPub,decision.amount,'kolopot:payout');
    s.settlements.push({action:'payout',to:decision.to,amount:decision.amount,hash,at:Date.now()});
    s.pot.settled='paid';
  }else{
    for(let i=0;i<decision.refunds.length;i++){
      const r=decision.refunds[i];
      const dest=r.source||s.members.find(m=>m.name===r.member)?.pub;
      if(!dest) return Response.json({error:'No refund address for '+r.member},{status:400});
      const hash=await pay(secret,dest,r.amount,'kolopot:refund');
      s.settlements.push({action:'refund',to:r.member,amount:r.amount,hash,at:Date.now()});
    }
    s.pot.settled='refunded';
  }
  await saveRecord(record);
  return recordResponse(record);
}catch(e){ return Response.json({error:String(e&&e.message||e)},{status:502}); }
}
