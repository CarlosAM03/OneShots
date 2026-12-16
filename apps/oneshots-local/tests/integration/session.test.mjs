import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const dm=process.env.TEST_DM_ORIGIN||'http://127.0.0.1:8780';
const lan=process.env.TEST_LAN_ORIGIN||'http://127.0.0.1:8781';
const password=process.env.TEST_DM_PASSWORD;
const safe=process.env.ONESHOTS_TEST_FIXTURE==='1';
async function call(origin,path,{body,cookie,csrf,originHeader=origin}={}){
 const headers={...(cookie?{Cookie:cookie}:{}),...(csrf?{'X-CSRF-Token':csrf}:{})};
 if(body!==undefined){headers['Content-Type']='application/json';headers.Origin=originHeader;}
 const r=await fetch(origin+'/api/v1/'+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body)});
 return {status:r.status,data:await r.json().catch(()=>null),cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
test('H1: persistencia, idempotencia, concurrencia y aislamiento (PostgreSQL real)',async()=>{
 assert.ok(safe&&password,'Sólo ejecutar con fixture y DB desechable; ONESHOTS_TEST_FIXTURE=1 y TEST_DM_PASSWORD.');
 assert.equal((await call(dm,'dm/health')).status,200);
 assert.equal((await call(lan,'health')).status,200);
 assert.equal((await call(lan,'dm/campaigns')).status,404);
 assert.equal((await call(dm,'dm/campaigns')).status,401);
 assert.equal((await call(dm,'dm/auth/login',{body:{credential:password},originHeader:lan})).status,403);
 // Regression: a real JSON request is sent; incomplete/extra fields and bad credentials remain rejected.
 const empty=await call(dm,'dm/auth/login',{body:{}});assert.equal(empty.status,400);assert.equal(empty.data?.code,'INVALID_BODY');
 const extra=await call(dm,'dm/auth/login',{body:{credential:'fixture-invalid',role:'dm'}});assert.equal(extra.status,400);assert.equal(extra.data?.code,'INVALID_BODY');
 const invalid=await call(dm,'dm/auth/login',{body:{credential:'fixture-invalid'}});assert.equal(invalid.status,401);assert.equal(invalid.data?.code,'INVALID_CREDENTIAL');
 const login=await call(dm,'dm/auth/login',{body:{credential:password}});assert.equal(login.status,200,'DM login status; code='+String(login.status===200?'ok':login.data?.code||'UNKNOWN'));
 const a={cookie:login.cookie,csrf:login.data.csrfToken};
 const pub=await call(lan,'portal/campaigns');assert.equal(pub.status,200);
 assert.ok(!pub.data.some(c=>c.slug==='sandbox'||'id'in c||'releases'in c));
 assert.equal((await call(lan,'portal/me',{cookie:a.cookie})).status,401);
 const cat=await call(dm,'dm/campaigns',a);assert.equal(cat.status,200);
 const c=cat.data.find(x=>x.slug==='sandbox'),other=cat.data.find(x=>x.slug==='crampus');
 assert.ok(c?.releases[0]&&other,'fixture explícito requerido');
 const body={releaseId:c.releases[0].id,title:'CI '+randomUUID(),requestId:randomUUID()};
 const endpoint='dm/campaigns/'+c.id+'/sessions';
 assert.equal((await call(dm,'dm/campaigns/'+other.id+'/sessions',{...a,body:{...body,requestId:randomUUID()}})).status,404);
 assert.equal((await call(dm,endpoint,{cookie:a.cookie,body})).status,403);
 const created=await call(dm,endpoint,{...a,body});assert.equal(created.status,201);
 const replay=await call(dm,endpoint,{...a,body});assert.equal(replay.status,201);assert.deepEqual(replay.data,created.data);
 assert.equal((await call(dm,endpoint,{...a,body:{...body,title:'Otro'}})).status,409);
 const sid=created.data.sessionId,root='dm/sessions/'+sid;
 const snap=await call(dm,root,a);assert.equal(snap.data.revision,'0');assert.equal(snap.data.roster.length,1);
 const change=alias=>call(dm,root+'/members',{...a,body:{alias,role:'player',expectedRevision:'0',requestId:randomUUID()}});
 const results=await Promise.all([change('Fixture A'),change('Fixture B')]);assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
 const member=results.find(x=>x.status===200).data.memberId;
 const s1=await call(dm,root,a);assert.equal(s1.data.revision,'1');assert.equal(s1.data.roster.length,2);
 const inv=await call(dm,root+'/invites',{...a,body:{memberId:member,audience:'player',requestId:randomUUID()}});assert.equal(inv.status,201);
 const joined=await call(lan,'portal/join',{body:{code:inv.data.code}});assert.equal(joined.status,200);
 assert.equal((await call(lan,'portal/join',{body:{code:inv.data.code}})).status,401);
 const player={cookie:joined.cookie,csrf:joined.data.csrfToken};
 const me=await call(lan,'portal/me',player);assert.deepEqual(me.data,{sessionId:sid,audience:'player',assignments:[]});
 assert.equal((await call(dm,'dm/campaigns',player)).status,401);
 assert.equal((await call(lan,'dm/sessions/'+sid,player)).status,404);
 const second=await call(dm,endpoint,{...a,body:{...body,title:'CI aislada',requestId:randomUUID()}});assert.equal(second.status,201);
 assert.equal((await call(lan,'sessions/'+second.data.sessionId+'/projection',player)).status,404);
 assert.equal((await call(dm,'dm/sessions/'+second.data.sessionId+'/invites',{...a,body:{memberId:member,audience:'player',requestId:randomUUID()}})).status,404);
 const proj=await call(lan,'sessions/'+sid+'/projection',player);assert.deepEqual(proj.data,{sessionId:sid,revision:'0',mode:'black',title:'',publicationId:null,grid:false});
 const revoked=await call(dm,root+'/members/'+member+'/revoke',{...a,body:{expectedRevision:'1',requestId:randomUUID()}});assert.equal(revoked.status,200);
 assert.equal((await call(lan,'portal/me',player)).status,401);
 const s2=await call(dm,root,a);assert.equal(s2.data.revision,'2');assert.equal(s2.data.state.title,body.title);
 if(process.env.TEST_PROBE_FILE)writeFileSync(process.env.TEST_PROBE_FILE,JSON.stringify({sessionId:sid,title:body.title,revision:'2'}),{mode:0o600});
 assert.equal((await call(dm,'dm/auth/logout',{...a,body:{}})).status,200);
 assert.equal((await call(dm,root,a)).status,401);
});

