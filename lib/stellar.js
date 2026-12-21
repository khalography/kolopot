import * as StellarSdk from '@stellar/stellar-sdk';
import fs from 'fs'; import path from 'path';
export const server = new StellarSdk.Horizon.Server('https://horizon-testnet.stellar.org');
export const NET = StellarSdk.Networks.TESTNET;
const dir = process.env.VERCEL ? '/tmp/kolopot-data' : path.join(process.cwd(),'data');
export function loadState(){ try{return JSON.parse(fs.readFileSync(path.join(dir,'state.json'),'utf8'))}catch{return null} }
export function saveState(s){ fs.mkdirSync(dir,{recursive:true}); fs.writeFileSync(path.join(dir,'state.json'),JSON.stringify(s,null,2)); }
export function loadKeys(){ return JSON.parse(fs.readFileSync(path.join(dir,'keys.json'),'utf8')); }
export function saveKeys(k){ fs.mkdirSync(dir,{recursive:true}); fs.writeFileSync(path.join(dir,'keys.json'),JSON.stringify(k),{mode:0o600}); }
export async function fund(pub){ const r=await fetch(`https://friendbot.stellar.org?addr=${pub}`,{signal:AbortSignal.timeout(20000)}); if(!r.ok) throw new Error('friendbot '+r.status); return r.json(); }
export async function pay(secret, dest, amount, memo){
  const kp=StellarSdk.Keypair.fromSecret(secret);
  const acct=await server.loadAccount(kp.publicKey());
  const tx=new StellarSdk.TransactionBuilder(acct,{fee:StellarSdk.BASE_FEE,networkPassphrase:NET})
    .addOperation(StellarSdk.Operation.payment({destination:dest,asset:StellarSdk.Asset.native(),amount:String(amount)}))
    .addMemo(StellarSdk.Memo.text(memo.slice(0,28))).setTimeout(60).build();
  tx.sign(kp); const res=await server.submitTransaction(tx); return res.hash;
}
export async function balance(pub){ try{const a=await server.loadAccount(pub); return a.balances.find(b=>b.asset_type==='native')?.balance||'0'}catch{return null} }
