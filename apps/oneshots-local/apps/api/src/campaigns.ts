import {Injectable,Module} from '@nestjs/common';
import {randomUUID} from 'node:crypto';
import {Db,DbModule,serial,type Tx} from './db.js';
import {Prisma} from './generated/prisma/client.js';
import {audience,digest,fail,objectExact,requestHash,revision,sessionOpen,textValue,token,uuid} from './domain.mjs';
type Result=Record<string,string|boolean>;
@Injectable()
export class Campaigns {
 constructor(private readonly db:Db){}
 async catalog(){
  const rows=await this.db.campaign.findMany({where:{archivedAt:null},orderBy:{slug:'asc'},include:{releases:{orderBy:{createdAt:'desc'}}}});
  return rows.map(c=>({id:c.id,slug:c.slug,name:c.displayName,releases:c.releases.map(r=>({id:r.id,version:r.version,manifestSha:r.manifestSha}))}));
 }
 async publicCatalog(){
  const rows=await this.db.campaign.findMany({where:{archivedAt:null},orderBy:{slug:'asc'},select:{slug:true,displayName:true,_count:{select:{releases:true}}}});
  return rows.filter(c=>c.slug!=='sandbox').map(c=>({slug:c.slug,title:c.displayName,availability:c.slug==='deathsleep'?'legacy':c._count.releases?'available':'unavailable'}));
 }
 private async member(tx:Tx,sessionId:string,userId:string){
  const row=await tx.sessionMember.findFirst({where:{sessionId,userId,role:'dm',active:true,user:{disabledAt:null}},include:{session:true}});
  if(!row)return fail(404,'SESSION_NOT_FOUND');
  return row;
 }
 private async receipt(tx:Tx,userId:string,requestId:string,hash:string){
  const row=await tx.adminCommandReceipt.findUnique({where:{userId_requestId:{userId,requestId}}});
  if(row&&row.requestHash!==hash)return fail(409,'REQUEST_ID_REUSED');
  return row?.result as Result|undefined;
 }
 private async saveReceipt(tx:Tx,userId:string,requestId:string,hash:string,result:Result){
  await tx.adminCommandReceipt.create({data:{userId,requestId,requestHash:hash,result}});
 }
 async createSession(userId:string,campaignId0:string,input:unknown){
  const campaignId=uuid(campaignId0), body=objectExact(input,['releaseId','title','requestId']);
  const releaseId=uuid(body.releaseId),title=textValue(body.title,300),requestId=uuid(body.requestId);
  const hash=requestHash('create:'+campaignId,{releaseId,title,requestId});
  return serial(this.db,async tx=>{
   const old=await this.receipt(tx,userId,requestId,hash);
   if(old)return old;
   const release=await tx.campaignRelease.findFirst({where:{id:releaseId,campaignId,campaign:{archivedAt:null}}});
   if(!release)return fail(404,'RELEASE_NOT_FOUND');
   const sessionId=randomUUID(),memberId=randomUUID();
   await tx.gameSession.create({data:{id:sessionId,campaignId,releaseId,title,status:'planned'}});
   await tx.sessionMember.create({data:{sessionId,id:memberId,userId,role:'dm'}});
   await tx.dmState.create({data:{sessionId}});
   await tx.projectionState.create({data:{sessionId}});
   await tx.eventLog.create({data:{sessionId,id:randomUUID(),aggregateKind:'dm',aggregateKey:sessionId,revision:0n,actorMemberId:memberId,requestId,eventType:'session.created',safeDetail:{}}});
   const result={sessionId,revision:'0'};
   await this.saveReceipt(tx,userId,requestId,hash,result);return result;
  });
 }
 async list(userId:string,campaignId0:string){
  const campaignId=uuid(campaignId0);
  const rows=await this.db.gameSession.findMany({where:{campaignId,members:{some:{userId,role:'dm',active:true}}},orderBy:{createdAt:'desc'}});
  return rows.map(s=>({sessionId:s.id,title:s.title,status:s.status,releaseId:s.releaseId}));
 }
 async snapshot(userId:string,sessionId0:string){
  const sessionId=uuid(sessionId0);
  return this.db.$transaction(async tx=>{
   const dm=await this.member(tx,sessionId,userId);
   const state=await tx.dmState.findUniqueOrThrow({where:{sessionId}});
   const members=await tx.sessionMember.findMany({where:{sessionId},include:{user:true},orderBy:{id:'asc'}});
   return {sessionId,revision:state.revision.toString(),state:{title:dm.session.title,status:dm.session.status,act:state.currentAct,scene:state.currentScene,location:state.currentLocation,flags:state.flags,notes:state.notes},roster:members.map(m=>({memberId:m.id,alias:m.user.alias,role:m.role,active:m.active}))};
  },{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
 }
 private async advanceRoster(tx:Tx,sessionId:string,expected:bigint,actorId:string,requestId:string,eventType:string,memberId:string){
  const r=await tx.dmState.updateMany({where:{sessionId,revision:expected},data:{revision:{increment:1},updatedAt:new Date()}});
  if(r.count!==1)return fail(409,'REVISION_CONFLICT');
  const next=expected+1n;
  await tx.eventLog.create({data:{sessionId,id:randomUUID(),aggregateKind:'dm',aggregateKey:sessionId,revision:next,actorMemberId:actorId,requestId,eventType,safeDetail:{memberId}}});
  return next.toString();
 }
 // Extensión H1 provisional: enrolamiento sin asignar ni editar hojas.
 async addMember(userId:string,sessionId0:string,input:unknown){
  const sessionId=uuid(sessionId0),body=objectExact(input,['alias','role','expectedRevision','requestId']);
  const alias=textValue(body.alias,100),role=audience(body.role),expected=revision(body.expectedRevision),requestId=uuid(body.requestId);
  const hash=requestHash('member:'+sessionId,{alias,role,expectedRevision:expected.toString(),requestId});
  return serial(this.db,async tx=>{
   const dm=await this.member(tx,sessionId,userId);
   if(!sessionOpen(dm.session.status))return fail(409,'SESSION_CLOSED');
   const old=await this.receipt(tx,userId,requestId,hash);if(old)return old;
   const memberId=randomUUID(),newUser=randomUUID();
   const rev=await this.advanceRoster(tx,sessionId,expected,dm.id,requestId,'member.added',memberId);
   await tx.localUser.create({data:{id:newUser,alias}});
   await tx.sessionMember.create({data:{sessionId,id:memberId,userId:newUser,role}});
   const result={memberId,revision:rev};await this.saveReceipt(tx,userId,requestId,hash,result);return result;
  });
 }
 async invite(userId:string,sessionId0:string,input:unknown){
  const sessionId=uuid(sessionId0),body=objectExact(input,['memberId','audience','requestId']);
  const memberId=uuid(body.memberId),aud=audience(body.audience),requestId=uuid(body.requestId);
  const hash=requestHash('invite:'+sessionId,{memberId,audience:aud,requestId});
  return serial(this.db,async tx=>{
   const dm=await this.member(tx,sessionId,userId);
   if(!sessionOpen(dm.session.status))return fail(409,'SESSION_CLOSED');
   if(await this.receipt(tx,userId,requestId,hash))return fail(409,'INVITE_ALREADY_CREATED');
   const m=await tx.sessionMember.findFirst({where:{sessionId,id:memberId,active:true,role:aud,user:{disabledAt:null}}});
   if(!m)return fail(404,'MEMBER_NOT_FOUND');
   const code=token(),inviteId=randomUUID(),expiresAt=new Date(Date.now()+15*60000);
   await tx.accessInvite.create({data:{id:inviteId,sessionId,memberId,audience:aud,secretHash:digest(code),expiresAt}});
   const publicReceipt={inviteId,expiresAt:expiresAt.toISOString()};
   await this.saveReceipt(tx,userId,requestId,hash,publicReceipt);return {...publicReceipt,code};
  });
 }
 async revokeInvite(userId:string,sessionId0:string,inviteId0:string,input:unknown){
  const sessionId=uuid(sessionId0),inviteId=uuid(inviteId0),requestId=uuid(objectExact(input,['requestId']).requestId);
  const hash=requestHash('revoke-invite:'+sessionId+':'+inviteId,{requestId});
  return serial(this.db,async tx=>{
   await this.member(tx,sessionId,userId);
   const old=await this.receipt(tx,userId,requestId,hash);if(old)return old;
   const found=await tx.accessInvite.findFirst({where:{id:inviteId,sessionId}});
   if(!found)return fail(404,'INVITE_NOT_FOUND');
   await tx.accessInvite.updateMany({where:{id:inviteId,sessionId,revokedAt:null},data:{revokedAt:new Date()}});
   const result={ok:true};await this.saveReceipt(tx,userId,requestId,hash,result);return result;
  });
 }
 async revokeMember(userId:string,sessionId0:string,memberId0:string,input:unknown){
  const sessionId=uuid(sessionId0),memberId=uuid(memberId0),body=objectExact(input,['expectedRevision','requestId']);
  const expected=revision(body.expectedRevision),requestId=uuid(body.requestId),hash=requestHash('revoke-member:'+sessionId+':'+memberId,{expectedRevision:expected.toString(),requestId});
  return serial(this.db,async tx=>{
   const dm=await this.member(tx,sessionId,userId);
   const old=await this.receipt(tx,userId,requestId,hash);if(old)return old;
   const m=await tx.sessionMember.findFirst({where:{sessionId,id:memberId,role:{in:['player','projector']},active:true}});
   if(!m)return fail(404,'MEMBER_NOT_FOUND');
   const rev=await this.advanceRoster(tx,sessionId,expected,dm.id,requestId,'member.revoked',memberId),now=new Date();
   await tx.sessionMember.update({where:{sessionId_id:{sessionId,id:memberId}},data:{active:false}});
   await tx.accessInvite.updateMany({where:{sessionId,memberId,revokedAt:null},data:{revokedAt:now}});
   await tx.accessSession.updateMany({where:{sessionId,memberId,revokedAt:null},data:{revokedAt:now}});
   const result={ok:true,revision:rev};await this.saveReceipt(tx,userId,requestId,hash,result);return result;
  });
 }
}
@Module({imports:[DbModule],providers:[Campaigns],exports:[Campaigns]})
export class CampaignsModule {}

