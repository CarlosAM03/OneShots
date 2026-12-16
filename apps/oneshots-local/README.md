# OneShots Local
Fundación de la plataforma multicampaña. Rama de desarrollo, **no utilizar aún para una sesión real**. No altera DeathSleep ni las hojas existentes.

## Preflight local
Consultar docs/H0-H1.md y checkpoint v0.84 fuera de Git. Requiere Node 22.18+ o 24, npm, Docker Compose v2, puertos libres 8780/8781. Verificar git status antes de cambiar de rama. No usar red WAN ni red invitada. No copiar .env, backups, PDFs, ZIP o material DM a este repositorio público.

## Arranque de desarrollo (después de revisar CI)
Desde apps/oneshots-local:
```sh
npm install
npm run db:validate
npm run build
npm test
npm run setup
docker compose config --quiet
docker compose up --build -d
docker compose ps
```
setup genera .env exclusivamente si no existe y muestra una contraseña DM aleatoria local una sola vez; guardarla en un gestor seguro. No mostrarla en capturas/logs. npm install genera package-lock.json: revisar y versionar ese lockfile en un commit posterior; no hay lockfile validado todavía. Revisar npm audit y no usar --force.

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
La última prueba necesita TEST_PROBE_FILE generado por la anterior. Reinicio no equivale a prueba de restauración de respaldo; ésta queda pendiente.

## LAN (sólo tras validación de seguridad)
Por defecto LAN_BIND=127.0.0.1. Para habilitar red de confianza: configurar LAN_BIND con IP LAN específica y LAN_ORIGIN=http://ESA_IP:8781 (puerto externo correcto); limitar firewall a la subred autorizada. DM_ORIGIN siempre loopback. HTTP LAN no cifra credenciales efímeras: TLS local requiere decisión y pruebas antes de redes no confiables. No abrir puertos en router. No usar VPN/proxy sin nueva revisión de seguridad. No compartir contraseña DM.

