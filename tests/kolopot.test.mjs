import test from 'node:test'; import assert from 'node:assert';
import {isValidStellarAddress,memoFor,parseMemo,nameForSlug,mergeContributions,newPotId,isPotId} from '../lib/kolopot.mjs';
test('address validation accepts real G address, rejects junk', async () => {
  const {Keypair}=await import('@stellar/stellar-sdk');
  const pub=Keypair.random().publicKey();
  assert.equal(isValidStellarAddress(pub),true);
  const bad=pub.slice(0,10)+(pub[10]==='A'?'B':'A')+pub.slice(11);
  assert.equal(isValidStellarAddress(bad),false);
  assert.equal(isValidStellarAddress('GABC'),false);
  assert.equal(isValidStellarAddress(''),false);
  assert.equal(isValidStellarAddress(null),false);
  assert.equal(isValidStellarAddress(pub.toLowerCase()),false);
});
test('memo round trip within 28 bytes',()=>{
  const m=memoFor('abcd2345','Adaeze Okafor');
  assert.equal(m,'kp:abcd2345:adaeze-okafor');
  assert.ok(m.length<=28);
  assert.deepEqual(parseMemo(m),{potId:'abcd2345',slug:'adaeze-okafor'});
  assert.equal(parseMemo('kolopot:Adaeze'),null);
  assert.equal(parseMemo(''),null);
  assert.equal(parseMemo(null),null);
});
test('slug maps back to member name',()=>{
  assert.equal(nameForSlug([{name:'Adaeze Okafor'}],'adaeze-okafor'),'Adaeze Okafor');
  assert.equal(nameForSlug([],'bisi-bello'),'Bisi Bello');
});
test('merge dedupes by hash',()=>{
  const a=[{hash:'aa',amount:1}];
  const {contributions,added}=mergeContributions(a,[{hash:'aa',amount:1},{hash:'bb',amount:2},{hash:'bb',amount:2}]);
  assert.equal(contributions.length,2); assert.equal(added.length,1);
});
test('pot ids',()=>{ const id=newPotId(()=>0.5); assert.equal(isPotId(id),true); assert.equal(isPotId('BAD ID!'),false); });
