import {createHash, randomBytes, timingSafeEqual, scrypt as scryptCallback} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback);
export class DomainError extends Error {
 constructor(status,code){super(code);this.status=status;this.code=code;}
}
/** @returns {never} */
export function fail(status,code){throw new DomainError(status,code);}
export const digest=v=>createHash('sha256').update(v).digest('hex');
export const token=()=>randomBytes(32).toString('base64url');
export const tokenValid=v=>typeof v==='string' && /^[A-Za-z0-9_-]{43}$/.test(v);
export function constantEqual(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export const csrfFor=t=>digest('oneshots.csrf.v1:'+t);
export async function passwordMatches(value,encoded){
 if(typeof value!=='string'||value.length<1||value.length>512)return false;
 if(typeof encoded!=='string'||! /^[a-f0-9]{64}\.[a-f0-9]{128}$/.test(encoded))return false;
 const [salt,hash]=encoded.split('.');
 return constantEqual(Buffer.from(await scrypt(value,salt,64)).toString('hex'),hash);
}
export function objectExact(value,keys){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)fail(400,'INVALID_BODY');
 const own=Object.keys(value);
 if(own.length!==keys.length||own.some(k=>!keys.includes(k)))fail(400,'INVALID_BODY');
 return value;
}
export function uuid(v){if(typeof v!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v))fail(400,'INVALID_ID');return v.toLowerCase();}
export function textValue(v,max){if(typeof v!=='string'||v.trim().length<1||v.trim().length>max||/[\x00-\x1f\x7f]/.test(v))fail(400,'INVALID_TEXT');return v.trim();}
export function revision(v){if(typeof v!=='string'||! /^(0|[1-9][0-9]{0,18})$/.test(v)||BigInt(v)>9223372036854775806n)fail(400,'INVALID_REVISION');return BigInt(v);}
export function audience(v){if(v!=='player'&&v!=='projector')fail(400,'INVALID_AUDIENCE');return v;}
function canonical(v){
 if(v===null||typeof v!=='object')return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
}
export const requestHash=(scope,body)=>digest(canonical({scope,body}));
/** @param {string} value */
export function originConfig(value,dm=false){
 let u;try{u=new URL(value);}catch{fail(500,'INVALID_ORIGIN_CONFIG');}
 if(u.protocol!=='http:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||u.origin!==value)fail(500,'INVALID_ORIGIN_CONFIG');
 if(dm&&!['127.0.0.1','localhost'].includes(u.hostname))fail(500,'DM_REQUIRES_LOOPBACK');
 return {origin:u.origin,host:u.host};
}
export function checkRequest({host,origin,method,contentType},cfg){
 if(host!==cfg.host)fail(403,'HOST_DENIED');
 if(origin!==undefined&&origin!==cfg.origin)fail(403,'ORIGIN_DENIED');
 if(!['GET','HEAD'].includes(method)){
  if(origin!==cfg.origin)fail(403,'ORIGIN_REQUIRED');
  if(!/^application\/json(?:\s*;|$)/i.test(contentType||''))fail(415,'JSON_REQUIRED');
 }
}
export function cookieValue(header,name){
 if(typeof header!=='string')return undefined;
 const matches=header.split(';').map(v=>v.trim()).filter(v=>v.startsWith(name+'='));
 if(matches.length!==1)return undefined;
 const v=matches[0].slice(name.length+1);return tokenValid(v)?v:undefined;
}
export const DM_COOKIE='oneshots_dm_v1', LAN_COOKIE='oneshots_lan_v1';
export function checkCsrf(raw,provided){if(!constantEqual(csrfFor(raw),provided))fail(403,'CSRF_DENIED');}
export function sessionOpen(status){return ['planned','active','paused'].includes(status);}
export function assertTableAccess(member,aud,status,disabled){
 if(!member?.active||member.role!==aud||!['player','projector'].includes(aud)||!sessionOpen(status)||disabled)fail(401,'ACCESS_DENIED');
}

