import {Global,Module,Injectable} from '@nestjs/common';
import type {Request,Response} from 'express';
import {randomUUID} from 'node:crypto';
import {Db,DbModule,serial} from './db.js';
import {assertTableAccess,audience,checkCsrf,cookieValue,csrfFor,digest,DM_COOKIE,LAN_COOKIE,fail,passwordMatches,token,tokenValid} from './domain.mjs';
const ADMIN_ID='00000000-0000-4000-8000-000000000001';
const HOUR=3600000;
export type Actor={userId:string;raw:string;accessId:string};
export type TableActor={sessionId:string;memberId:string;audience:'player'|'projector';raw:string;accessId:string};
function issue(res:Response,name:string,raw:string,expires:Date){
 res.cookie(name,raw,{httpOnly:true,sameSite:'strict',path:'/',expires,secure:false});
 return {csrfToken:csrfFor(raw),expiresAt:expires.toISOString()};
}
@Injectable()
export class Auth {
 constructor(private readonly db:Db){}
 async login(credential:unknown,res:Response){
  if(!await passwordMatches(credential,process.env.DM_PASSWORD_HASH))return fail(401,'INVALID_CREDENTIAL');
  const raw=token(), expires=new Date(Date.now()+8*HOUR);
  await serial(this.db,async tx=>{
   const user=await tx.localUser.upsert({where:{id:ADMIN_ID},create:{id:ADMIN_ID,alias:'DM local'},update:{}});
   if(user.disabledAt)return fail(401,'ACCESS_DENIED');
   await tx.adminAccessSession.create({data:{id:randomUUID(),userId:user.id,tokenHash:digest(raw),expiresAt:expires}});
  });
  return issue(res,DM_COOKIE,raw,expires);
 }
 async dm(req:Request,mutation=false):Promise<Actor>{
  const raw=cookieValue(req.headers.cookie,DM_COOKIE);
  if(!raw)return fail(401,'DM_REQUIRED');
  const row=await this.db.adminAccessSession.findUnique({where:{tokenHash:digest(raw)},include:{user:true}});
  if(!row||row.userId!==ADMIN_ID||row.revokedAt||row.expiresAt<=new Date()||row.user.disabledAt)return fail(401,'DM_REQUIRED');
  if(mutation)checkCsrf(raw,req.header('x-csrf-token'));
  return {userId:row.userId,raw,accessId:row.id};
 }
 async logoutDm(req:Request,res:Response){
  const a=await this.dm(req,true);
  await this.db.adminAccessSession.update({where:{id:a.accessId},data:{revokedAt:new Date()}});
  res.clearCookie(DM_COOKIE,{path:'/',httpOnly:true,sameSite:'strict'});return {ok:true};
 }
 async join(code:unknown,res:Response){
  if(!tokenValid(code))return fail(401,'INVALID_INVITE');
  const raw=token(),expires=new Date(Date.now()+8*HOUR);
  await serial(this.db,async tx=>{
   const invite=await tx.accessInvite.findUnique({where:{secretHash:digest(code)},include:{member:{include:{user:true,session:true}}}});
   const now=new Date();
   if(!invite||invite.redeemedAt||invite.revokedAt||invite.expiresAt<=now)return fail(401,'INVALID_INVITE');
   assertTableAccess(invite.member,invite.audience,invite.member.session.status,invite.member.user.disabledAt);
   const count=await tx.accessInvite.updateMany({where:{id:invite.id,redeemedAt:null,revokedAt:null,expiresAt:{gt:now}},data:{redeemedAt:now}});
   if(count.count!==1)return fail(401,'INVALID_INVITE');
   await tx.accessSession.create({data:{id:randomUUID(),sessionId:invite.sessionId,memberId:invite.memberId,audience:invite.audience,tokenHash:digest(raw),expiresAt:expires}});
  });
  return issue(res,LAN_COOKIE,raw,expires);
 }
 async table(req:Request,mutation=false):Promise<TableActor>{
  const raw=cookieValue(req.headers.cookie,LAN_COOKIE);
  if(!raw)return fail(401,'TABLE_ACCESS_REQUIRED');
  const row=await this.db.accessSession.findUnique({where:{tokenHash:digest(raw)},include:{member:{include:{user:true,session:true}}}});
  if(!row||row.revokedAt||row.expiresAt<=new Date())return fail(401,'TABLE_ACCESS_REQUIRED');
  assertTableAccess(row.member,row.audience,row.member.session.status,row.member.user.disabledAt);
  if(mutation)checkCsrf(raw,req.header('x-csrf-token'));
  return {sessionId:row.sessionId,memberId:row.memberId,audience:audience(row.audience) as 'player'|'projector',raw,accessId:row.id};
 }
 async logoutTable(req:Request,res:Response){
  const a=await this.table(req,true);
  await this.db.accessSession.update({where:{id:a.accessId},data:{revokedAt:new Date()}});
  res.clearCookie(LAN_COOKIE,{path:'/',httpOnly:true,sameSite:'strict'});return {ok:true};
 }
}
@Global()
@Module({imports:[DbModule],providers:[Auth],exports:[Auth]})
export class AuthModule {}

