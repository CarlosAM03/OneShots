import React,{useEffect,useState,type FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {api,message,ApiError} from '../shared/http';
import '../shared/style.css';
type Release={id:string;version:string;manifestSha:string};
type Campaign={id:string;slug:string;name:string;releases:Release[]};
type Session={sessionId:string;title:string;status:string;releaseId:string};
type Member={memberId:string;alias:string;role:string;active:boolean};
type Snapshot={sessionId:string;revision:string;state:{title:string;status:string};roster:Member[]};
type Invite={inviteId:string;code:string;expiresAt:string;sessionId:string};
function App(){
 const [csrf,setCsrf]=useState(''),[password,setPassword]=useState(''),[catalog,setCatalog]=useState<Campaign[]>([]),[campaign,setCampaign]=useState<Campaign|null>(null);
 const [sessions,setSessions]=useState<Session[]>([]),[release,setRelease]=useState(''),[title,setTitle]=useState(''),[snapshot,setSnapshot]=useState<Snapshot|null>(null);
 const [alias,setAlias]=useState(''),[role,setRole]=useState('player'),[invite,setInvite]=useState<Invite|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');try{await fn();}catch(e){setError(message(e));if(e instanceof ApiError&&e.status===401){setCsrf('');setInvite(null);setSnapshot(null);setCampaign(null);setCatalog([]);}}finally{setBusy(false);}}
 useEffect(()=>{api<{csrfToken:string}>('dm/auth/me').then(x=>setCsrf(x.csrfToken)).catch(e=>{if(!(e instanceof ApiError&&e.status===401))setError(message(e));}).finally(()=>setLoading(false));},[]);
 useEffect(()=>{if(csrf)api<Campaign[]>('dm/campaigns').then(setCatalog).catch(e=>setError(message(e)));},[csrf]);
 async function login(e:FormEvent){e.preventDefault();await run(async()=>{const r=await api<{csrfToken:string}>('dm/auth/login',{credential:password});setPassword('');setCsrf(r.csrfToken);});}
 async function open(c:Campaign){await run(async()=>{const rows=await api<Session[]>('dm/campaigns/'+c.id+'/sessions');setCampaign(c);setRelease(c.releases[0]?.id||'');setSessions(rows);setSnapshot(null);setInvite(null);});}
 async function view(id:string){setInvite(null);setSnapshot(await api<Snapshot>('dm/sessions/'+id));}
 async function create(e:FormEvent){e.preventDefault();if(!campaign||!release)return;await run(async()=>{const r=await api<{sessionId:string}>('dm/campaigns/'+campaign.id+'/sessions',{releaseId:release,title,requestId:crypto.randomUUID()},csrf);setTitle('');setSessions(await api<Session[]>('dm/campaigns/'+campaign.id+'/sessions'));await view(r.sessionId);});}
 async function add(e:FormEvent){e.preventDefault();if(!snapshot)return;await run(async()=>{await api('dm/sessions/'+snapshot.sessionId+'/members',{alias,role,expectedRevision:snapshot.revision,requestId:crypto.randomUUID()},csrf);setAlias('');await view(snapshot.sessionId);});}
 async function makeInvite(m:Member){if(!snapshot)return;await run(async()=>{const r=await api<Omit<Invite,'sessionId'>>('dm/sessions/'+snapshot.sessionId+'/invites',{memberId:m.memberId,audience:m.role,requestId:crypto.randomUUID()},csrf);setInvite({...r,sessionId:snapshot.sessionId});});}
 async function revoke(m:Member){if(!snapshot||!window.confirm('¿Revocar el acceso de '+m.alias+'?'))return;await run(async()=>{await api('dm/sessions/'+snapshot.sessionId+'/members/'+m.memberId+'/revoke',{expectedRevision:snapshot.revision,requestId:crypto.randomUUID()},csrf);await view(snapshot.sessionId);});}
 async function logout(){await run(async()=>{await api('dm/auth/logout',{},csrf);setCsrf('');setCatalog([]);setCampaign(null);setSessions([]);setSnapshot(null);setInvite(null);});}
 if(loading)return <main>Comprobando acceso local…</main>;
 if(!csrf)return <main><div className="card login"><div className="eyebrow">OneShots · estación privada</div><h1>Dungeon Master</h1><p className="muted">Acceso únicamente desde el equipo del DM.</p>{error&&<p role="alert" className="error">{error}</p>}<form className="stack" onSubmit={login}><label>Contraseña local<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required maxLength={512}/></label><button disabled={busy||!password}>Entrar</button></form></div></main>;
 return <main><header><div><div className="eyebrow">OneShots Local · Fundación H1</div><h1>Estación del DM</h1><p className="muted">Campañas, sesiones y accesos locales.</p></div><button disabled={busy} onClick={logout}>Cerrar sesión</button></header>
 {error&&<p role="alert" className="error">{error}</p>}
 <p className="notice">Versión de desarrollo. El catálogo canónico y las hojas centralizadas todavía no se han importado. DeathSleep permanece independiente.</p>
 <div className="grid">{catalog.map(c=><article key={c.id} className={'card '+c.slug}><div className="eyebrow">{c.slug==='sandbox'?'Pruebas · no canon':'Campaña'}</div><h2>{c.name}</h2><p className="muted">{c.releases.length?c.releases.length+' versión(es) registrada(s)':'Sin versión jugable importada'}</p><button disabled={busy} onClick={()=>open(c)}>Consultar sesiones</button></article>)}</div>
 {campaign&&<section className="card"><h2>{campaign.name}</h2>{!campaign.releases.length?<p>Importación de contenido pendiente. No se creará una partida incompleta.</p>:<form className="stack" onSubmit={create}><label>Versión<select value={release} onChange={e=>setRelease(e.target.value)}>{campaign.releases.map(r=><option key={r.id} value={r.id}>{r.version}</option>)}</select></label><label>Título de la sesión<input value={title} maxLength={300} required onChange={e=>setTitle(e.target.value)}/></label><button disabled={busy||!title.trim()}>Crear sesión explícitamente</button></form>}
 <h3>Sesiones guardadas</h3>{sessions.length?<ul className="list">{sessions.map(s=><li key={s.sessionId} className="row"><span>{s.title} · {s.status}</span><button disabled={busy} onClick={()=>run(()=>view(s.sessionId))}>Abrir</button></li>)}</ul>:<p className="muted">No hay sesiones.</p>}</section>}
 {snapshot&&<section className="card"><div className="row"><h2>{snapshot.state.title}</h2><button disabled={busy} onClick={()=>run(()=>view(snapshot.sessionId))}>Recargar</button></div><p className="muted">Revisión {snapshot.revision} · {snapshot.state.status}</p><h3>Miembros</h3><ul className="list">{snapshot.roster.map(m=><li key={m.memberId}><div className="row"><span>{m.alias} · {m.role} · {m.active?'activo':'revocado'}</span>{m.active&&m.role!=='dm'&&<><button disabled={busy} onClick={()=>makeInvite(m)}>Emitir invitación</button><button className="danger" disabled={busy} onClick={()=>revoke(m)}>Revocar</button></>}</div></li>)}</ul>
 <form className="stack" onSubmit={add}><label>Alias de acceso<input maxLength={100} value={alias} onChange={e=>setAlias(e.target.value)} required/></label><label>Rol<select value={role} onChange={e=>setRole(e.target.value)}><option value="player">Jugador</option><option value="projector">Proyección</option></select></label><button disabled={busy||!alias.trim()}>Añadir miembro sin asignar hoja</button></form>
 {invite&&<div className="notice"><h3>Código de un solo uso</h3><p className="code">{invite.code}</p><p className="muted">Expira: {new Date(invite.expiresAt).toLocaleString('es-MX')}. Compártelo sólo con el destinatario.</p><div className="row"><button onClick={()=>setInvite(null)}>Ocultar</button><button disabled={busy} onClick={()=>run(async()=>{await api('dm/sessions/'+invite.sessionId+'/invites/'+invite.inviteId+'/revoke',{requestId:crypto.randomUUID()},csrf);setInvite(null);})}>Revocar código</button></div></div>}</section>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);

