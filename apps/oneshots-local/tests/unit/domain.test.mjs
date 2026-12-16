import test from 'node:test';
import assert from 'node:assert/strict';
import {scryptSync} from 'node:crypto';
import {audience,assertTableAccess,checkCsrf,checkRequest,cookieValue,csrfFor,digest,DM_COOKIE,LAN_COOKIE,objectExact,originConfig,passwordMatches,requestHash,revision,sessionOpen,textValue,token,tokenValid,uuid} from '../../apps/api/src/domain.mjs';
const code=c=>e=>e.code===c;
test('cookies distintas, token aleatorio y duplicados rechazados',()=>{
 const a=token(),b=token();assert.notEqual(a,b);assert.ok(tokenValid(a));
 assert.equal(cookieValue(DM_COOKIE+'='+a+'; '+LAN_COOKIE+'='+b,DM_COOKIE),a);
 assert.equal(cookieValue(LAN_COOKIE+'='+b,DM_COOKIE),undefined);
 assert.equal(cookieValue(DM_COOKIE+'='+a+'; '+DM_COOKIE+'='+b,DM_COOKIE),undefined);
});
test('hash de contraseña correcto y contraseña incorrecta',async()=>{
 const salt='ab'.repeat(32),hash=salt+'.'+scryptSync('fixture-pass',salt,64).toString('hex');
 assert.equal(await passwordMatches('fixture-pass',hash),true);
 assert.equal(await passwordMatches('incorrecta',hash),false);
 assert.equal(await passwordMatches('fixture-pass',''),false);
});
test('CSRF ligado al token',()=>{const a=token(),b=token();checkCsrf(a,csrfFor(a));assert.throws(()=>checkCsrf(a,csrfFor(b)),code('CSRF_DENIED'));});
test('DM requiere loopback y Host exacto',()=>{
 const cfg=originConfig('http://127.0.0.1:8780',true);
 assert.throws(()=>originConfig('http://192.168.1.10:8780',true),code('DM_REQUIRES_LOOPBACK'));
 assert.throws(()=>checkRequest({host:'evil.test',method:'GET'},cfg),code('HOST_DENIED'));
 checkRequest({host:cfg.host,method:'GET'},cfg);
});
test('mutaciones requieren origen exacto y JSON',()=>{
 const cfg=originConfig('http://127.0.0.1:8781');
 const base={host:cfg.host,origin:cfg.origin,method:'POST',contentType:'application/json'};
 checkRequest(base,cfg);
 assert.throws(()=>checkRequest({...base,origin:undefined},cfg),code('ORIGIN_REQUIRED'));
 assert.throws(()=>checkRequest({...base,origin:'http://127.0.0.1:8780'},cfg),code('ORIGIN_DENIED'));
 assert.throws(()=>checkRequest({...base,contentType:'text/plain'},cfg),code('JSON_REQUIRED'));
});
test('DTO estricto, sin campos arbitrarios',()=>{
 assert.deepEqual(objectExact({title:'x'},['title']),{title:'x'});
 for(const x of [null,[],{}, {title:'x',role:'dm'}])assert.throws(()=>objectExact(x,['title']),code('INVALID_BODY'));
 assert.throws(()=>textValue('  ',300),code('INVALID_TEXT'));
 assert.throws(()=>textValue('a\nb',300),code('INVALID_TEXT'));
});
test('UUID y revisión bigint sin pérdida de precisión',()=>{
 assert.equal(uuid('00000000-0000-4000-8000-000000000001'),'00000000-0000-4000-8000-000000000001');
 assert.throws(()=>uuid('../../dm'),code('INVALID_ID'));
 assert.equal(revision('9007199254740993'),9007199254740993n);
 for(const x of ['-1','01','9223372036854775807',1])assert.throws(()=>revision(x),code('INVALID_REVISION'));
});
test('idempotencia canonizada y separada por ámbito',()=>{
 assert.equal(requestHash('a',{x:1,y:2}),requestHash('a',{y:2,x:1}));
 assert.notEqual(requestHash('a',{x:1}),requestHash('b',{x:1}));
 assert.notEqual(requestHash('a',{x:1}),requestHash('a',{x:2}));
});
test('roles de mesa nunca DM y membresía activa',()=>{
 assert.equal(audience('projector'),'projector');assert.throws(()=>audience('dm'),code('INVALID_AUDIENCE'));
 assertTableAccess({active:true,role:'player'},'player','active',null);
 for(const args of [[{active:false,role:'player'},'player','active',null],[{active:true,role:'projector'},'player','active',null],[{active:true,role:'player'},'player','closed',null],[{active:true,role:'player'},'player','active',new Date()]])assert.throws(()=>assertTableAccess(...args),code('ACCESS_DENIED'));
 assert.equal(sessionOpen('archived'),false);
});

