import {Controller,Get,Post,Body,Param,Req,Res,HttpCode,Module} from '@nestjs/common';
import type {Request,Response} from 'express';
import {Auth,AuthModule} from './auth.js';
import {Campaigns,CampaignsModule} from './campaigns.js';
import {Db,DbModule} from './db.js';
import {csrfFor,fail,objectExact,uuid} from './domain.mjs';
@Controller()
export class LanController {
 constructor(private readonly auth:Auth,private readonly campaigns:Campaigns,private readonly db:Db){}
 @Get('health') async health(){await this.db.$queryRaw`SELECT 1`;return {ok:true};}
 @Get('portal/campaigns') catalog(){return this.campaigns.publicCatalog();}
 @Post('portal/join') @HttpCode(200) join(@Body() b:unknown,@Res({passthrough:true}) res:Response){return this.auth.join(objectExact(b,['code']).code,res);}
 @Post('portal/logout') @HttpCode(200) logout(@Req() req:Request,@Res({passthrough:true}) res:Response){return this.auth.logoutTable(req,res);}
 @Get('portal/me') async me(@Req() req:Request){const a=await this.auth.table(req);return {sessionId:a.sessionId,audience:a.audience,assignments:[]};}
 @Get('portal/csrf') async csrf(@Req() req:Request){const a=await this.auth.table(req);return {csrfToken:csrfFor(a.raw)};}
 @Get('sessions/:sessionId/projection') async projection(@Req() req:Request,@Param('sessionId') s:string){
  const a=await this.auth.table(req),sessionId=uuid(s);
  if(a.sessionId!==sessionId)return fail(404,'SESSION_NOT_FOUND');
  const p=await this.db.projectionState.findUnique({where:{sessionId}});
  if(!p)return fail(404,'SESSION_NOT_FOUND');
  return {sessionId,revision:p.revision.toString(),mode:'black',title:'',publicationId:null,grid:false};
 }
}
@Module({imports:[DbModule,AuthModule,CampaignsModule],controllers:[LanController]})
export class LanModule {}

