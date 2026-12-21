export const maxDuration=60;
import {pay} from '../../../lib/stellar.js';
import {readSession,sessionResponse} from '../../../lib/session.js';
import {canSettle} from '../../../lib/policy.mjs';
export async function POST(req){
  const body=await req.json().catch(()=>({}));
  const sess=readSession(req); const s=sess?.state; if(!s?.pot) return Response.json({error:'No pot'},{status:400});
  // Demo clock: forceDeadline lets a judge see the refund path without waiting days.
  const now=body.forceDeadline ? s.pot.deadline : Date.now();
  const decision=canSettle(s.pot,s.contributions,now);
  if(!decision.ok) return Response.json({error:decision.reason},{status:400});
  const keys=sess.keys;
  if(decision.action==='payout'){
    const hash=await pay(keys.treasurer,s.pot.beneficiaryPub,decision.amount,'kolopot:payout');
    s.settlements.push({action:'payout',to:decision.to,amount:decision.amount,hash,at:Date.now()});
    s.pot.settled='paid';
  }else{
    for(const r of decision.refunds){
      const dest=s.members.find(m=>m.name===r.member).pub;
      const hash=await pay(keys.treasurer,dest,r.amount,'kolopot:refund');
      s.settlements.push({action:'refund',to:r.member,amount:r.amount,hash,at:Date.now()});
    }
    s.pot.settled='refunded';
  }
  return sessionResponse(s,keys);
}
