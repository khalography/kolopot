import {readSession} from '../../../lib/session.js';
export async function GET(req){const s=readSession(req);return Response.json(s?.state||{pot:null,contributions:[],settlements:[]});}
