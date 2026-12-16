import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
assert.equal(process.env.ONESHOTS_TEST_FIXTURE,'1');
const expected=JSON.parse(readFileSync(process.env.TEST_PROBE_FILE,'utf8'));
const origin=process.env.TEST_DM_ORIGIN||'http://127.0.0.1:8780';
const login=await fetch(origin+'/api/v1/dm/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({credential:process.env.TEST_DM_PASSWORD})});
assert.equal(login.status,200);
const cookie=login.headers.get('set-cookie').split(';')[0];
const state=await fetch(origin+'/api/v1/dm/sessions/'+expected.sessionId,{headers:{Cookie:cookie}});
assert.equal(state.status,200);const s=await state.json();
assert.equal(s.revision,expected.revision);assert.equal(s.state.title,expected.title);
assert.ok(s.roster.some(m=>!m.active));
console.log('Estado conservado tras reinicio de contenedores.');

