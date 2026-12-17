import 'dotenv/config';
import {randomUUID} from 'node:crypto';
import {Db} from './db.js';
import {digest} from './domain.mjs';
const db=new Db();
async function seed(){
 await db.$transaction(async tx=>{
  for(const [slug,displayName] of [['deathsleep','DeathSleep'],['crampus','El regreso de Crampus']]){
   await tx.campaign.upsert({where:{slug},create:{id:randomUUID(),slug,displayName},update:{}});
  }
  if(process.argv.includes('--fixture')){
   const c=await tx.campaign.upsert({where:{slug:'sandbox'},create:{id:randomUUID(),slug:'sandbox',displayName:'Laboratorio de integración (no canon)'},update:{}});
   await tx.campaignRelease.upsert({where:{campaignId_version:{campaignId:c.id,version:'fixture-h1'}},create:{id:randomUUID(),campaignId:c.id,version:'fixture-h1',manifestSha:digest('fixture-h1-no-canon'),sourceRefs:{fixture:true}},update:{}});
  }
 });
 console.log('Catálogo inicial registrado. Releases reales no importados.');
}
seed().catch(()=>{console.error('Seed fallido');process.exitCode=1;}).finally(()=>db.$disconnect());

