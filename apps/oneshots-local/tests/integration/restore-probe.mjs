import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,openSync,closeSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Intentionally restricted to disposable hosted CI. Never use this test against a live game.
assert.equal(process.env.GITHUB_ACTIONS,'true','Restore probe is CI-only');
assert.equal(process.env.ONESHOTS_TEST_FIXTURE,'1');
const expected=JSON.parse(readFileSync(process.env.TEST_PROBE_FILE,'utf8'));
const docker=(args,options={})=>execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],...options});
const db=(...args)=>docker(['compose','exec','-T','db',...args]);
const query=(database,sql)=>db('psql','-X','-v','ON_ERROR_STOP=1','-U','oneshots_owner','-d',database,'-At','-c',sql).trim();
const source='oneshots', target='oneshots_restore_check';
assert.equal(query(source,"SELECT count(*) FROM campaign_release WHERE version='fixture-h1'"),'1','Expected a disposable fixture');
assert.equal(query(source,"SELECT count(*) FROM campaign_release WHERE version<>'fixture-h1'"),'0','Non-fixture release found');
assert.equal(query(source,"SELECT count(*) FROM pg_database WHERE datname='oneshots_restore_check'"),'0','Refusing to overwrite an existing DB');
const sid=expected.sessionId;
assert.match(sid,/^[0-9a-f-]{36}$/);
const snapshotSql="SELECT jsonb_build_object('title',s.title,'release',s.release_id,'revision',d.revision,'projection',p.mode,'projection_revision',p.revision,'roster',(SELECT jsonb_agg(jsonb_build_object('id',m.id,'role',m.role,'active',m.active) ORDER BY m.id) FROM session_member m WHERE m.session_id=s.id),'events',(SELECT jsonb_agg(jsonb_build_object('kind',e.event_type,'revision',e.revision,'detail',e.safe_detail) ORDER BY e.revision,e.id) FROM event_log e WHERE e.session_id=s.id)) FROM game_session s JOIN dm_state d ON d.session_id=s.id JOIN projection_state p ON p.session_id=s.id WHERE s.id='"+sid+"'::uuid";
const original=query(source,snapshotSql);
assert.ok(original);
const state=JSON.parse(original);
assert.equal(state.title,expected.title);
assert.equal(String(state.revision),expected.revision);
assert.ok(state.roster.some(m=>!m.active));
assert.ok(state.events.length>=3);
const temp=mkdtempSync(join(tmpdir(),'oneshots-restore-')), dump=join(temp,'fixture.dump');
try{
 const out=openSync(dump,'wx',0o600);
 try{docker(['compose','exec','-T','db','pg_dump','-U','oneshots_owner','-d',source,'--format=custom'],{stdio:['ignore',out,'pipe']});}finally{closeSync(out);}
 db('createdb','-U','oneshots_owner','--template=template0',target);
 const input=openSync(dump,'r');
 try{docker(['compose','exec','-T','db','pg_restore','-U','oneshots_owner','-d',target,'--exit-on-error','--single-transaction'],{stdio:[input,'pipe','pipe']});}finally{closeSync(input);}
 assert.equal(query(target,snapshotSql),original,'Restored state differs from source');
 for(const table of ['campaign','campaign_release','game_session','session_member','dm_state','projection_state','event_log','admin_command_receipt']){
  assert.equal(query(target,'SELECT count(*) FROM '+table),query(source,'SELECT count(*) FROM '+table),'Row count differs for '+table);
 }
 assert.equal(query(target,"SELECT has_table_privilege('oneshots_app','campaign_release','UPDATE')"),'f');
 assert.equal(query(target,"SELECT has_table_privilege('oneshots_app','dm_state','UPDATE')"),'t');
 assert.equal(query(target,"SELECT has_schema_privilege('oneshots_app','public','CREATE')"),'f');
 console.log('Logical backup restored into a separate DB; state, event log, row counts and runtime privileges verified.');
}finally{rmSync(temp,{recursive:true,force:true});}
// Separate restore DB remains only in the disposable runner volume; no DROP or overwrite.
