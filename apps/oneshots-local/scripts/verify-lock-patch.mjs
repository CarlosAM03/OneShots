import assert from 'node:assert/strict';
import fs from 'node:fs';
const [oldPath,newPath]=process.argv.slice(2);
const old=JSON.parse(fs.readFileSync(oldPath,'utf8'));
const next=JSON.parse(fs.readFileSync(newPath,'utf8'));
assert.equal(old.lockfileVersion,3);
assert.equal(next.lockfileVersion,3);
const before=old.packages, after=next.packages;
const effectPaths=Object.keys(after).filter(k=>k.endsWith('/effect'));
assert.ok(effectPaths.length>0,'effect missing');
for(const path of effectPaths) assert.equal(after[path].version,'3.22.1',path);
const changes=[];
for(const k of new Set([...Object.keys(before),...Object.keys(after)])){
 const a=before[k], b=after[k];
 if (a?.version===b?.version && a?.integrity===b?.integrity && a?.resolved===b?.resolved) continue;
 changes.push({path:k,before:a?.version,after:b?.version});
 // Reject unrelated dependency version, source or integrity changes.
 assert.ok(k.endsWith('/effect'),'Unexpected package change: '+k);
}
assert.ok(changes.length>0,'Expected an actual security patch');
for(const [k,p] of Object.entries(after)){
 if(p.resolved && !p.link){
  assert.equal(new URL(p.resolved).hostname,'registry.npmjs.org',k);
  assert.ok(p.integrity,k+' missing integrity');
 }
}
console.log(JSON.stringify(changes,null,2));
