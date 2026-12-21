export const maxDuration=60;
import {loadState,saveState,loadKeys,pay} from '../../../lib/stellar.js';
import {canContribute} from '../../../lib/policy.mjs';
export async function POST(req){
  const {member,amount}=await req.json(); const s=loadState(); if(!s?.pot) return Response.json({error:'No pot'},{status:400});
  const check=canContribute(s.pot,s.contributions,Number(amount));
  if(!check.ok) return Response.json({error:check.reason},{status:400});
  const keys=loadKeys();
  const hash=await pay(keys.members[member],s.pot.treasurerPub,amount,'kolopot:'+member);
  s.contributions.push({member,amount:Number(amount),hash,at:Date.now()}); saveState(s);
  return Response.json(s);
}
