export const maxDuration=60;
import * as StellarSdk from '@stellar/stellar-sdk';
import {fund} from '../../../lib/stellar.js';
import {sessionResponse} from '../../../lib/session.js';
import {MEMBERS} from '../../../lib/store.js';
export async function POST(req){ try{
  const body=await req.json().catch(()=>({}));
  const title=body.title||'Funke aso-ebi pot';
  const goal=Number(body.goal||100);
  const days=Number(body.days||7);
  const treasurer=StellarSdk.Keypair.random();
  const keys={treasurer:treasurer.secret(),members:{},beneficiary:null};
  const ben=StellarSdk.Keypair.random(); keys.beneficiary=ben.secret();
  const members=[];
  for(const name of MEMBERS){const kp=StellarSdk.Keypair.random();keys.members[name]=kp.secret();members.push({name,pub:kp.publicKey()});}
  await Promise.all([fund(treasurer.publicKey()),fund(ben.publicKey()),...members.map(m=>fund(m.pub))]);
  const state={pot:{title,goal,cap:goal*1.5,deadline:Date.now()+days*864e5,beneficiary:'Funke',beneficiaryPub:ben.publicKey(),treasurerPub:treasurer.publicKey(),settled:null,createdAt:Date.now()},members,contributions:[],settlements:[]};
  return sessionResponse(state,keys);
}catch(e){ return Response.json({error:String(e&&e.message||e)},{status:502}); }
}
