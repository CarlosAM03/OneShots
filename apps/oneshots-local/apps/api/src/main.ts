import 'reflect-metadata';
import {Catch,ArgumentsHost,HttpException,type ExceptionFilter,type INestApplication} from '@nestjs/common';
import {NestFactory} from '@nestjs/core';
import express,{type Request,type Response,type NextFunction} from 'express';
import {resolve} from 'node:path';
import {DmModule} from './dm.controller.js';
import {LanModule} from './lan.controller.js';
import {checkRequest,DomainError,originConfig} from './domain.mjs';
@Catch()
class SafeFilter implements ExceptionFilter {
 catch(e:unknown,host:ArgumentsHost){
  const res=host.switchToHttp().getResponse<Response>();
  const status=e instanceof DomainError?e.status:e instanceof HttpException?e.getStatus():500;
  const code=e instanceof DomainError?e.code:status===404?'NOT_FOUND':status===500?'INTERNAL_ERROR':'HTTP_ERROR';
  if(status===500)console.error('Solicitud fallida (detalle privado omitido).');
  if(!res.headersSent)res.status(status).json({type:'about:blank',title:code,status,code});
 }
}
function configure(app:INestApplication,kind:'dm'|'lan'){
 const cfg=originConfig(process.env[kind==='dm'?'DM_ORIGIN':'LAN_ORIGIN']||'',kind==='dm');
 const expressApp=app.getHttpAdapter().getInstance();
 expressApp.disable('x-powered-by');expressApp.set('trust proxy',false);
 const attempts=new Map<string,{n:number,until:number}>();
 app.use((req:Request,res:Response,next:NextFunction)=>{
  res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"});
  try{
   checkRequest({host:req.headers.host,origin:req.headers.origin,method:req.method,contentType:req.headers['content-type']},cfg);
   if(req.method==='POST'&&/\/(auth\/login|portal\/join)\/?$/.test(req.path)){
    const now=Date.now(),key=req.socket.remoteAddress||'unknown';
    for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
    if(!attempts.has(key)&&attempts.size>=2048)throw new DomainError(429,'RATE_LIMIT');
    const v=attempts.get(key)||{n:0,until:now+60000};v.n++;attempts.set(key,v);
    if(v.n>10)throw new DomainError(429,'RATE_LIMIT');
   }
   next();
  }catch(e){const d=e instanceof DomainError?e:new DomainError(500,'INTERNAL_ERROR');res.status(d.status).json({type:'about:blank',title:d.code,status:d.status,code:d.code});}
 });
 app.use(express.json({limit:'32kb',strict:true}));
 app.use((e:unknown,_req:Request,res:Response,next:NextFunction)=>{
  if(e){const status=(e as {status?:number}).status===413?413:400;res.status(status).json({type:'about:blank',title:'INVALID_JSON',status,code:'INVALID_JSON'});}else next();
 });
 app.use(express.static(resolve(import.meta.dirname,'../../web/dist',kind),{dotfiles:'deny',index:'index.html',redirect:false}));
 app.setGlobalPrefix('api/v1');app.useGlobalFilters(new SafeFilter());
}
async function main(){
 if(!/^[a-f0-9]{64}\.[a-f0-9]{128}$/.test(process.env.DM_PASSWORD_HASH||''))throw new Error('DM_PASSWORD_HASH requerido; ejecutar setup');
 const dm=await NestFactory.create(DmModule,{bodyParser:false,logger:false});
 const lan=await NestFactory.create(LanModule,{bodyParser:false,logger:false});
 try{
  configure(dm,'dm');configure(lan,'lan');
  const host=process.env.BIND_HOST||'127.0.0.1';
  await dm.listen(8780,host);await lan.listen(8781,host);
  const stop=async()=>{await Promise.all([dm.close(),lan.close()]);process.exit(0);};
  process.once('SIGINT',stop);process.once('SIGTERM',stop);
  console.log('OneShots Local: DM y LAN separados. H1 candidato.');
 }catch(e){await Promise.allSettled([dm.close(),lan.close()]);throw e;}
}
main().catch(()=>{console.error('Inicio fallido. Revisar configuración y migraciones; no se imprimen credenciales.');process.exitCode=1;});

