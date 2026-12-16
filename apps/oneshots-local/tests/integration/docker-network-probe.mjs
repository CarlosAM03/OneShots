import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
// Inspect only selected Docker fields; never print environment or credentials.
const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const parse=(id,field)=>JSON.parse(docker('inspect','--format','{{json '+field+'}}',id));
const idOf=service=>{
 const ids=docker('compose','ps','-q',service).split(/\r?\n/).filter(Boolean);
 assert.equal(ids.length,1,'Expected one running '+service+' container');
 return ids[0];
};
const db=idOf('db'), app=idOf('app');
const published=bindings=>Object.entries(bindings||{}).filter(([,value])=>Array.isArray(value)&&value.length>0);
assert.deepEqual(published(parse(db,'.HostConfig.PortBindings')),[],'DB has configured published ports');
assert.deepEqual(published(parse(db,'.NetworkSettings.Ports')),[],'DB has live published ports');
assert.notEqual(parse(db,'.HostConfig.NetworkMode'),'host','DB uses host networking');
const networks=Object.keys(parse(db,'.NetworkSettings.Networks')||{});
assert.equal(networks.length,1,'DB must only attach to one internal network');
assert.equal(JSON.parse(docker('network','inspect','--format','{{json .Internal}}',networks[0])),true,'DB network must be internal');
const appNetworks=Object.keys(parse(app,'.NetworkSettings.Networks')||{});
assert.ok(appNetworks.includes(networks[0]),'Application missing private DB network');
const binds=published(parse(app,'.NetworkSettings.Ports'));
assert.deepEqual(binds.map(([key])=>key).sort(),['8780/tcp','8781/tcp'],'Unexpected application ports');
for(const [key,values] of binds){
 for(const v of values){
  assert.ok(v.HostPort&&v.HostPort!=='0','Invalid published port');
  if(key==='8780/tcp'||process.env.ONESHOTS_TEST_FIXTURE==='1')assert.equal(v.HostIp,'127.0.0.1','Unexpected exposed address for '+key);
 }
}
console.log('Docker network: PostgreSQL not published, internal network confirmed, DM loopback confirmed.');
