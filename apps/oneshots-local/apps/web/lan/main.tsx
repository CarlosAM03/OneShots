import React,{useEffect,useState,type FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {api,message,ApiError} from '../shared/http';
import '../shared/style.css';
type Card={slug:string;title:string;availability:'available'|'legacy'|'unavailable'};
type Access={sessionId:string;audience:'player'|'projector';assignments:unknown[]};
function App(){
 const [cards,setCards]=useState<Card[]>([]),[access,setAccess]=useState<Access|null>(null),[csrf,setCsrf]=useState(''),[code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 async function current(){const x=await api<Access>('portal/me');const y=await api<{csrfToken:string}>('portal/csrf');setAccess(x);setCsrf(y.csrfToken);}
 useEffect(()=>{api<Card[]>('portal/campaigns').then(setCards).catch(e=>setError(message(e)));current().catch(e=>{if(!(e instanceof ApiError&&e.status===401))setError(message(e));});},[]);
 useEffect(()=>{if(!access)return;const tick=()=>api<Access>('portal/me').then(x=>setAccess(x)).catch(()=>{setAccess(null);setCsrf('');setError('Se perdió o revocó el acceso. Vuelve a solicitar invitación.');});const t=window.setInterval(tick,5000);return()=>clearInterval(t);},[access?.sessionId]);
 async function join(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{await api('portal/join',{code:code.trim()});setCode('');await current();}catch(e){setError(message(e));}finally{setBusy(false);}}
 async function logout(){setBusy(true);setError('');try{await api('portal/logout',{},csrf);setAccess(null);setCsrf('');}catch(e){setError(message(e));}finally{setBusy(false);}}
 return <main><header><div><div className="eyebrow">OneShots Local · Portal de mesa</div><h1>Elige tu aventura</h1><p className="muted">Red local · acceso por invitación del DM</p></div>{access&&<button disabled={busy} onClick={logout}>Salir de la mesa</button>}</header>{error&&<p role="alert" className="error">{error}</p>}
 <div className="grid">{cards.map(c=><article className={'card '+c.slug} key={c.slug}><div className="eyebrow">{c.availability==='legacy'?'Modo existente':'Campaña'}</div><h2>{c.title}</h2><p>{c.availability==='legacy'?'Se conserva el sistema anterior.':c.availability==='available'?'Solicita acceso al DM.':'Pendiente de importar el contenido de campaña.'}</p></article>)}</div>
 {access?<section className="card"><h2>{access.audience==='projector'?'Pantalla de mesa':'Acceso a la sesión'}</h2><p className="muted">Acceso autorizado. La integración de hojas y publicaciones llega en los hitos siguientes.</p>{access.audience==='projector'?<div className="black">Pantalla negra</div>:<p>No hay hojas asignadas en esta versión.</p>}</section>:<section className="card login"><h2>Unirse a la mesa</h2><form className="stack" onSubmit={join}><label>Código entregado por el DM<input autoComplete="off" spellCheck={false} type="password" value={code} onChange={e=>setCode(e.target.value)} required maxLength={256}/></label><button disabled={busy||!code.trim()}>Entrar</button></form></section>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);

