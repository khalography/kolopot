export const maxDuration=60;
import {pay} from '../../../lib/stellar.js';
import {readSession,sessionResponse} from '../../../lib/session.js';
import {canContribute} from '../../../lib/policy.mjs';
export async function POST(req){
  const {member,amount}=await req.json(); const sess=readSession(req); const s=sess?.state; if(!s?.pot) return Response.json({error:'No pot'},{status:400});
  const check=canContribute(s.pot,s.contributions,Number(amount));
  if(!check.ok) return Response.json({error:check.reason},{status:400});
  const keys=sess.keys;
  const hash=await pay(keys.members[member],s.pot.treasurerPub,amount,'kolopot:'+member);
  s.contributions.push({member,amount:Number(amount),hash,at:Date.now()});
  return sessionResponse(s,keys);
}
