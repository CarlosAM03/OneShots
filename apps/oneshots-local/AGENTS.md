# OneShots Local — límites de trabajo
- Fuente funcional: checkpoint operativo v0.86 en Drive (transferencia pendiente), diseño aprobado v0.84, docs 39–45, 13–17/20/26/29. GitHub público para código y documentación técnica; ZIP y recursos pesados en Drive, no por secreto narrativo. No subir .env, credenciales, tokens, estados reales, dumps ni historial duplicado. Nunca publicar material DM desde rutas LAN.
- Trabajar en feat/oneshots-local-platform o rama derivada, sin force push ni merge automático. Inspeccionar cambios locales y preservar legacy; no mover El Dragon Verde ni HojasDigitalesDeJuego.
- H1 es candidato, H2 parcial. No inventar releases de campaña ni personajes; fixtures explícitos. H3 adapta motores actuales, sin importar localStorage; DM sólo consulta hojas ajenas.
- Elarion excluido de Crampus y bloqueado en DeathSleep hasta permiso narrativo. No modificar estadísticas ni reglas aprobadas.
- Puertos propuestos 8780 DM loopback y 8781 LAN opt-in. Nunca publicar 5432 o contenido privado. No exposición WAN. Origin/Host/cookie/audience deben validarse. Aceptación LAN requiere firewall y dispositivo real.
- No ejecutar db push/reset, down -v, borrar volúmenes o migrar datos reales sin respaldo y autorización. Migración con owner separado; runtime sin DDL.
- Antes de LAN: instalar dependencias, congelar package-lock, revisar npm audit, validar Prisma, build/test/Compose, probar restauración y seguridad; documentar resultados reales. No cerrar V-03–06 por scaffold.

