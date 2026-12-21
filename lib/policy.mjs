// KoloPot policy: the agent treasurer may only move money two ways.
// Goal met by deadline -> pay beneficiary. Deadline passed short -> refund every contributor in full.
export function raised(contributions){ return contributions.reduce((s,c)=>s+Number(c.amount),0); }
export function progress(pot, contributions){ return Math.min(100, Math.round(raised(contributions)/pot.goal*100)); }
export function potStatus(pot, contributions, now=Date.now()){
  if(pot.settled) return pot.settled; // 'paid' | 'refunded'
  if(raised(contributions) >= pot.goal) return 'goal-met';
  if(now >= pot.deadline) return 'missed';
  return 'open';
}
export function canSettle(pot, contributions, now=Date.now()){
  const total=raised(contributions);
  if(pot.settled) return {ok:false, reason:'Pot already settled'};
  if(total > pot.cap) return {ok:false, reason:'Raised amount exceeds treasurer policy cap'};
  if(total >= pot.goal) return {ok:true, action:'payout', amount:total, to:pot.beneficiary};
  if(now >= pot.deadline){
    if(contributions.length===0) return {ok:false, reason:'No contributions to refund'};
    return {ok:true, action:'refund', refunds:contributions.map(c=>({member:c.member, amount:Number(c.amount), source:c.source||null}))};
  }
  return {ok:false, reason:'Goal not met and deadline not reached: treasurer must wait'};
}
export function canContribute(pot, contributions, amount, now=Date.now()){
  if(pot.settled) return {ok:false, reason:'Pot already settled'};
  if(now >= pot.deadline) return {ok:false, reason:'Deadline passed'};
  if(!(amount>0)) return {ok:false, reason:'Amount must be positive'};
  if(raised(contributions)+amount > pot.cap) return {ok:false, reason:'Contribution would exceed policy cap'};
  return {ok:true};
}
