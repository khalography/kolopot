import {loadState} from '../../../lib/stellar.js';
export async function GET(){return Response.json(loadState()||{pot:null,contributions:[],settlements:[]});}
