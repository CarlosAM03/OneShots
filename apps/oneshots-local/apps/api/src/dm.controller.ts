import {Controller,Get,Post,Body,Param,Req,Res,HttpCode,Module} from '@nestjs/common';
import type {Request,Response} from 'express';
import {Auth,AuthModule} from './auth.js';
import {Campaigns,CampaignsModule} from './campaigns.js';
import {Db,DbModule} from './db.js';
import {csrfFor,objectExact} from './domain.mjs';
@Controller('dm')
export class DmController {
 constructor(private readonly auth:Auth,private readonly campaigns:Campaigns,private readonly db:Db){}
 @Get('health') async health(){await this.db.$queryRaw`SELECT 1`;return {ok:true};}
 @Post('auth/login') @HttpCode(200) login(@Body() b:unknown,@Res({passthrough:true}) res:Response){return this.auth.login(objectExact(b,['credential']).credential,res);}
 @Get('auth/me') async me(@Req() req:Request){const a=await this.auth.dm(req);return {csrfToken:csrfFor(a.raw)};}
 @Post('auth/logout') @HttpCode(200) logout(@Req() req:Request,@Res({passthrough:true}) res:Response){return this.auth.logoutDm(req,res);}
 @Get('campaigns') async catalog(@Req() req:Request){await this.auth.dm(req);return this.campaigns.catalog();}
 @Get('campaigns/:campaignId/sessions') async list(@Req() req:Request,@Param('campaignId') c:string){const a=await this.auth.dm(req);return this.campaigns.list(a.userId,c);}
 @Post('campaigns/:campaignId/sessions') @HttpCode(200) async create(@Req() req:Request,@Param('campaignId') c:string,@Body() b:unknown){const a=await this.auth.dm(req,true);return this.campaigns.createSession(a.userId,c,b);}
 @Get('sessions/:sessionId') async snapshot(@Req() req:Request,@Param('sessionId') s:string){const a=await this.auth.dm(req);return this.campaigns.snapshot(a.userId,s);}
 @Post('sessions/:sessionId/members') @HttpCode(200) async member(@Req() req:Request,@Param('sessionId') s:string,@Body() b:unknown){const a=await this.auth.dm(req,true);return this.campaigns.addMember(a.userId,s,b);}
 @Post('sessions/:sessionId/invites') @HttpCode(200) async invite(@Req() req:Request,@Param('sessionId') s:string,@Body() b:unknown){const a=await this.auth.dm(req,true);return this.campaigns.invite(a.userId,s,b);}
 @Post('sessions/:sessionId/invites/:inviteId/revoke') @HttpCode(200) async revoke(@Req() req:Request,@Param('sessionId') s:string,@Param('inviteId') i:string,@Body() b:unknown){const a=await this.auth.dm(req,true);return this.campaigns.revokeInvite(a.userId,s,i,b);}
 @Post('sessions/:sessionId/members/:memberId/revoke') @HttpCode(200) async revokeMember(@Req() req:Request,@Param('sessionId') s:string,@Param('memberId') m:string,@Body() b:unknown){const a=await this.auth.dm(req,true);return this.campaigns.revokeMember(a.userId,s,m,b);}
}
@Module({imports:[DbModule,AuthModule,CampaignsModule],controllers:[DmController]})
export class DmModule {}

