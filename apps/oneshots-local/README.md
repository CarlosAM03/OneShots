# OneShots Local
Fundación de la plataforma multicampaña. Rama de desarrollo, **no utilizar aún para una sesión real**. No altera DeathSleep ni las hojas existentes.

## Preflight local
Consultar docs/H0-H1.md y checkpoint operativo v0.86 en Drive (transferencia pendiente), diseño v0.84 aprobado. Requiere Node 22.18+ o 24, npm, Docker Compose v2, puertos libres 8780/8781. Verificar git status antes de cambiar de rama. No usar red WAN ni red invitada. No copiar .env, backups de partidas reales, credenciales ni ZIP al repositorio. Los recursos de campaña se conservan en Drive; no publicar contenido DM en el portal LAN.

## Arranque de desarrollo (después de revisar CI)
Desde apps/oneshots-local:
```sh
npm ci
npm run db:validate
npm run build
npm test
npm run setup
docker compose config --quiet
docker compose up --build -d
docker compose ps
```
setup genera .env exclusivamente si no existe y muestra una contraseña DM aleatoria local una sola vez; guardarla en un gestor seguro. No mostrarla en capturas/logs. El lockfile validado ya está versionado (commit ca5019f); CI exige el archivo rastreado y no lo regenera. Docker exige package-lock.json y usa npm ci. Revisar npm audit y no usar --force.

DM: http://127.0.0.1:8780 · portal: http://127.0.0.1:8781. Ambos inicialmente loopback. PostgreSQL sin publicación de puerto, volumen pgdata. El migrador tiene rol propietario separado; runtime no debe ejecutar DDL ni modificar releases. docker compose down conserva datos; **no ejecutar down -v**, db reset o db push. No cambiar contraseñas editando .env sobre un volumen inicializado sin un procedimiento de rotación.

Los títulos reales aparecen sin release jugable. Para desarrollo únicamente, en una instancia desechable y tras migraciones:
```sh
docker compose run --rm migrate npm run seed -- --fixture
```
Recarga el catálogo DM y crea sesión en Laboratorio de integración. No usar para Crampus real. Crea un miembro de acceso e invita a un dispositivo. Los personajes no se asignan todavía.

## Pruebas de integración (BD desechable)
En una instancia aislada de cualquier partida real, con fixture, establece ONESHOTS_TEST_FIXTURE=1 y TEST_DM_PASSWORD en el entorno local (no en Git). Opcional TEST_PROBE_FILE ruta temporal fuera de repo.
```sh
npm run test:integration
docker compose exec -T db psql -U oneshots_owner -d oneshots < tests/integration/db-constraints.sql
docker compose restart db app
# Esperar health 200 en ambos puertos, luego:
node tests/integration/restart-probe.mjs
```
La última prueba necesita TEST_PROBE_FILE generado por la anterior. CI ya comprobó restauración lógica en otra base desechable (run 49835967872); falta un runbook de recuperación de partidas reales.

## LAN (sólo tras validación de seguridad)
Por defecto LAN_BIND=127.0.0.1. Para habilitar red de confianza: configurar LAN_BIND con IP LAN específica y LAN_ORIGIN=http://ESA_IP:8781 (puerto externo correcto); limitar firewall a la subred autorizada. DM_ORIGIN siempre loopback. HTTP LAN no cifra credenciales efímeras: TLS local requiere decisión y pruebas antes de redes no confiables. No abrir puertos en router. No usar VPN/proxy sin nueva revisión de seguridad. No compartir contraseña DM.


## Validación local Windows sin instalar dependencias (H1)
El lockfile ya está versionado; comprobar que la ejecución CI posterior a retirar el puente temporal sea satisfactoria antes de arrancar. Ejecutar desde apps/oneshots-local, con Docker Desktop operativo, y en una instancia nueva de laboratorio. No usar una BD de partida real.
```powershell
git status --short
git pull --ff-only origin feat/oneshots-local-platform
Get-NetTCPConnection -LocalPort 8780,8781 -State Listen -ErrorAction SilentlyContinue
docker compose ls
# Si ambos puertos están libres y no existe una instancia previa, generar credenciales una sola vez:
if (-not (Test-Path .env)) { node .\scripts\setup.mjs }
# Si .env ya existe, comprobar localmente que pertenece al laboratorio y que LAN_BIND=127.0.0.1.
docker compose -p oneshots-h1-lab config --quiet
docker compose -p oneshots-h1-lab up --build -d
docker compose -p oneshots-h1-lab ps
Invoke-RestMethod http://127.0.0.1:8780/api/v1/dm/health
Invoke-RestMethod http://127.0.0.1:8781/api/v1/health
```
Guardar la contraseña mostrada sólo en el equipo local. No enviar el contenido de .env, contraseña o tokens a chats ni logs. Ambos puertos quedan en loopback por defecto. El prefijo `-p oneshots-h1-lab` crea una instancia y volumen separados; utilizar ese mismo prefijo en todas las operaciones sobre el laboratorio. La prueba de red puede ejecutarse con `$env:COMPOSE_PROJECT_NAME='oneshots-h1-lab'; node .\tests\integration\docker-network-probe.mjs`.
Para detener: `docker compose -p oneshots-h1-lab down` (sin -v). Mantener LAN deshabilitada y no iniciar campañas reales. La prueba de restauración automatizada se ejecuta sólo en CI desechable; no ejecutarla contra el volumen del usuario.
