import { randomBytes, scryptSync } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const hex=()=>randomBytes(32).toString('hex');
const password=randomBytes(24).toString('base64url'), salt=hex();
const hash=salt+'.'+scryptSync(password,salt,64).toString('hex');
try {
 writeFileSync(new URL('../.env',import.meta.url),[
 'DB_OWNER_PASSWORD='+hex(),'APP_DB_PASSWORD='+hex(),'DM_PASSWORD_HASH='+hash,
 'DM_PORT=8780','LAN_PORT=8781','LAN_BIND=127.0.0.1',
 'DM_ORIGIN=http://127.0.0.1:8780','LAN_ORIGIN=http://127.0.0.1:8781',
 ''].join('\n'),{flag:'wx',mode:0o600});
 console.log('Creado .env local. Contraseña DM (guardar fuera de Git): '+password);
} catch {console.error('No se creó .env; no se sobrescribe un archivo existente.');process.exitCode=1;}

