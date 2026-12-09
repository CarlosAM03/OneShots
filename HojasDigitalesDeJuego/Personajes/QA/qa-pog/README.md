# QA · Pog (Vladimira)

Pruebas de la hoja independiente `PersonajesNvl5v1/HojaDeJuego_PogVladimira`. No modifican otras hojas ni el perfil personal del navegador.

- `mechanics.test.cjs`: 32 pruebas del motor mediante `node --test QA/qa-pog/mechanics.test.cjs` desde `Personajes`.
- `browser-test.cjs`: batería CDP de 29 comprobaciones con Chromium headless, perfil temporal dentro de esta carpeta y descargas de QA. En este equipo utiliza la instalación local de Chromium indicada en el script. Ejecutar `node QA/qa-pog/browser-test.cjs`.
- `browser-results.json`: resultado y lista de comprobaciones ejecutadas.
- `escritorio-ficha.png`, `escritorio-simulador.png`, `movil-ficha.png`, `movil-simulador.png`: capturas inspeccionadas. Los valores móviles muestran el estado de prueba, no el estado inicial del producto.
- `Empaquetar_Verificar.ps1`: empaqueta solo la carpeta del producto, compara cada entrada por SHA-256 y comprueba que los dos PNG coinciden con las imágenes aportadas.
- `package-results.json`: resultados de integridad del ZIP.

El ejecutable Node disponible en este equipo es `C:\Program Files\nodejs\node.exe`. `prepare.cjs` conserva la adaptación CSS y SVG desde la plantilla; `extra.css` contiene los ajustes. `polish.cjs` documenta el ajuste final de texto y actualización de carga; ya fue aplicado. `build-qa.cjs` reconstruye el harness con `browser-body.txt`.

Las pruebas del navegador siembran datos de QA y entradas HTML deliberadas para verificar su escape, en un perfil aislado. Sus JSON no son respaldos de una partida real. El paquete del personaje no incluye este directorio.
