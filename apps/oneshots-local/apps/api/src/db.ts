import {Global,Module,Injectable,OnModuleDestroy} from '@nestjs/common';
import {PrismaPg} from '@prisma/adapter-pg';
import {PrismaClient,Prisma} from './generated/prisma/client.js';
@Injectable()
export class Db extends PrismaClient implements OnModuleDestroy {
 constructor(){
  const url=process.env.DATABASE_URL;
  if(!url)throw new Error('DATABASE_URL requerido');
  super({adapter:new PrismaPg({connectionString:url})});
 }
 async onModuleDestroy(){await this.$disconnect();}
}
export type Tx=Prisma.TransactionClient;
export async function serial<T>(db:Db,fn:(tx:Tx)=>Promise<T>):Promise<T>{
 for(let n=0;;n++){
  try{return await db.$transaction(fn,{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});}
  catch(e){const code=(e as {code?:string}).code;if(n>=3||!['P2034','P2002'].includes(code||''))throw e;}
 }
}
@Global()
@Module({providers:[Db],exports:[Db]})
export class DbModule {}

