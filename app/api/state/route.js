import {loadRecord,publicState} from '../../../lib/potstore.js';
import {isPotId} from '../../../lib/kolopot.mjs';
export async function GET(req){
  const id=new URL(req.url).searchParams.get('pot');
  if(id&&!isPotId(id)) return Response.json({error:'Bad pot link'},{status:400});
  try{ return Response.json(publicState(await loadRecord(req,id))); }
  catch(e){ return Response.json({error:String(e&&e.message||e)},{status:502}); }
}
