export class ApiError extends Error {
 constructor(readonly status:number,readonly code:string){super(code);}
}
export async function api<T>(path:string,body?:unknown,csrf?:string):Promise<T>{
 const options:RequestInit={credentials:'same-origin',cache:'no-store'};
 if(body!==undefined){options.method='POST';options.headers={'Content-Type':'application/json',...(csrf?{'X-CSRF-Token':csrf}:{})};options.body=JSON.stringify(body);}
 const response=await fetch('/api/v1/'+path,options);
 if(!response.ok){const error=await response.json().catch(()=>({}));throw new ApiError(response.status,error.code||'HTTP_ERROR');}
 return response.json();
}
export function message(e:unknown){
 if(e instanceof ApiError){
  const labels:Record<string,string>={INVALID_CREDENTIAL:'Credencial incorrecta.',INVALID_INVITE:'Invitación inválida, vencida o ya utilizada.',REVISION_CONFLICT:'La sesión cambió. Recarga el estado antes de reintentar.',REQUEST_ID_REUSED:'El identificador de operación ya se utilizó con otros datos.',RATE_LIMIT:'Demasiados intentos. Espera un minuto.',INVITE_ALREADY_CREATED:'La invitación ya se emitió. Solicita un nuevo código si no lo recibiste.',DM_REQUIRED:'Acceso DM vencido o no autorizado.',TABLE_ACCESS_REQUIRED:'Acceso de mesa vencido.',ACCESS_DENIED:'Acceso revocado o no autorizado.'};
  return labels[e.code]||'Operación rechazada: '+e.code;
 }
 return 'No fue posible comunicarse con el servidor. Verifica la conexión.';
}

