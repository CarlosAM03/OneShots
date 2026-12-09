# Informe de generación · Pog (Vladimira)

Versión 1.0 · 9 de diciembre de 2026. Ejecución del PromptDeGeneracioReutilizable.md para el personaje de las dos imágenes adjuntas.

## 1. Personaje y configuración identificados

**Pog (Vladimira), jugador Yazz:** Mediano, Criminal, Caótico neutral; hombre de 22 años, Humanoide Pequeño con apariencia de mapache albino. Bardo 3, Colegio del Saber / Pícaro 2, nivel total 5. La fuente declara PHB 2024, que se respeta en todo el motor.

| Dato | Valor confirmado |
| --- | --- |
| FUE / DES / CON / INT / SAB / CAR | 13 / 17 / 14 / 11 / 8 / 16 |
| Modificadores | +1 / +3 / +2 / +0 / −1 / +3 |
| PG iniciales / temporales / CA | 38 de 38 / 0 / 14, cuero 11 + DES 3 |
| Iniciativa / velocidad / competencia | +6, DES + Alerta / 30 pies / +3 |
| Dados de golpe / Inspiración | 5 de 5 d8 / 3 de 3 d6 |
| Espacios / ataque mágico / CD | 4 N1 y 2 N2 / +6 / 14 |
| Pasivas | Percepción 12, Perspicacia 10, Investigación 11 |
| Salvaciones FUE / DES / CON / INT / SAB / CAR | +1 / +6 / +2 / +0 / −1 / +6 |

Se transcribieron las 18 habilidades con pericia, competencia o media competencia tal como aparecen. Aprendiz de todo no se vuelve a sumar a esos totales ni se aplica a iniciativa. Las cuatro pericias registradas son Acrobacias, Medicina, Juego de manos y Sigilo. Se conservan instrumentos competentes, herramientas e idiomas, sin conceder posesiones por competencia ni habilidades por la apariencia.

## 2. Materiales efectivamente utilizados

1. `Imagen de ChatGPT 9 dic 2026, 01_20_35 a.m-1.png`: identidad, atributos, habilidades, salvaciones, armas e inventario. Copia íntegra local `assets/imagen/pog-ficha.png`.
2. `Imagen de ChatGPT 9 dic 2026, 01_20_36 a.m-2.png`: capacidades, magia, tácticas, edición y notas de autorización. Copia íntegra local `assets/imagen/pog-artes.png`.
3. `HojasDigitalesDeJuego/PromptDeGeneracioReutilizable.md`: requisitos y proceso solicitado expresamente por el usuario.
4. `PersonajesNvl5v1/HojaDeJuego_Eco-v2/indexLegacy/index.html`: referencia de estructura, distribución y componentes visuales. No se copiaron sus estadísticas, recursos, historia o reglas de personaje.
5. Fuentes oficiales 2024 enlazadas al final para comprobar las reglas aplicables.

El PDF original de D&D Beyond, páginas 1–5, es mencionado en la imagen pero no fue aportado ni localizado con los nombres del personaje. No se afirma haberlo leído. Las imágenes se usan como documentos de personaje; sus notas propuestas no se convierten en autorizaciones adicionales.

## 3. Características implementadas

Aplicación estática independiente, local y sin dependencias externas, con exactamente siete pestañas:

| Pestaña | Función |
| --- | --- |
| Ficha principal | Estadísticas, habilidades, salvaciones, armas, recursos y accesos de sesión |
| Lore y personaje | Identidad documentada, distinción entre apariencia y mecánicas, campaña e historia editables |
| Compendio de reglas | Reglas de clase/especie y ocho fichas de magia, buscador, expansión y etiquetas de aprobación |
| Simulador de turnos | Planificación, cinco rutinas, validación de requisitos, fórmulas y consumo confirmado |
| Mesa y recursos | PG, descansos, concentración, Inspiración, Vex, reacciones, condiciones, Suerte e inventario |
| Bitácora y respaldos | Registro con fecha/sesión/tipo/continuidad, búsqueda, borrador persistente, JSON y TXT |
| Oficialidad y Homebrew | Auditoría de reglas, elecciones, concesiones, narrativa y pendientes; acceso a originales |

El JSON se valida antes de sustituir el estado; se escapa el texto editable antes de insertarlo en HTML. La clave de almacenamiento es propia de este personaje/configuración. Se protegen los guardados corruptos, las ediciones concurrentes y la falta de almacenamiento. Las operaciones destructivas e importaciones requieren confirmación. Hay navegación por teclado, etiquetas en controles, avisos de estado y adaptación a móvil.

## 4. Capacidades configuradas en el simulador

Un ataque principal con daga, daga arrojada, espada corta, ballesta de mano o desarmado. Ataque Ligero con otra arma en la adicional, sin DES al daño; no se concede Ataque Extra ni Nick. Se comprueban inventario poseído, virotes, dagas arrojadas, alcances, carga, manos y equipo confirmados.

Furtivo 1d6 se evalúa por turno. El promedio no registra un impacto: solo la confirmación de uso real consume el límite. Una reacción en turno ajeno tiene identificador para impedir duplicar ese turno y permitir una oportunidad válida tras usar Furtivo en el propio. Vex requiere registrar impacto y daño reales, objetivo y duración; no se activa por una predicción y se consume con el siguiente ataque aunque falle. Su ventaja no se presupone en la segunda arma a partir del ataque anterior simulado.

Inspiración a otra criatura identificada, perceptiva y en alcance: d6 durante una hora, tres usos compartidos con Palabras cortantes. Reserva de reacción sin gasto; reacción real con d6 introducido, desencadenante válido, visión y alcance. Palabras cortantes no reduce salvaciones ni anula un crítico natural restando al total de ataque. El panel de reacción funciona después de aplicar el turno sin reiniciar acciones.

Se incluyen movimiento, terreno difícil, levantarse, Correr, Destrabarse, Esquivar, Ocultarse, Ayudar, Preparar acción no mágica y Acción astuta. Los requisitos espaciales, de ficción, de componente y equipo se confirman de forma explícita cuando la app no puede observarlos.

Magia activa: Luces danzantes; Burla despiadada 2d6; Hechizar persona; Rociada de color 2024 por salvación de CON; Susurros disonantes 3d6 o 4d6; Palabra de curación 2d4+3 o 4d4+3. Se valida un único espacio gastado por turno, no la restricción antigua de acción adicional de 2014. Un truco y Palabra de curación sí pueden combinarse.

El daño medio es condicionado a impactos normales o salvaciones fallidas, sin críticos, resistencias, probabilidad de impacto ni reacción agregada automáticamente. No se aplica como daño real ni curación real. Susurros no supone por sí mismo una oportunidad o una salvación fallida.

## 5. Recursos e inventario integrados

Estado inicial completo explícito de las imágenes; no se rellena por conjetura. Inventario de 22 líneas: cuero, cuatro dagas, espada corta, ballesta, 20 virotes, estuche, mochila, dos bolsas, gaita, odre, eslabón, linterna, tres disfraces, ocho aceites, nueve raciones, saco de dormir, campana, silbato, ocarina, herramientas de ladrón, palanca y ropa. Oro: 35 po.

Se conservan procedencia y autorización de las adiciones; las referencias no poseídas no cuentan para consumo ni carga. El peso original de 90,5 lb se identifica como histórico; la carga actual y el peso de la ocarina quedan pendientes. El cálculo actual solo aparece al completar pesos unitarios de todo el equipo poseído relevante. Capacidad documentada: 195 lb.

Descanso corto: gasto separado del d8 real + CON 2, sin recuperar espacios o Inspiración a Bardo 3. Largo 2024: recuperación de PG, todos los dados de golpe, espacios y usos; reduce un agotamiento cuando procede. Se confirman tiempos de ficción; munición y consumibles no se rellenan. Agotamiento 2024 aplica −2 por nivel a pruebas d20 y −5 pies por nivel, sin reducir los PG máximos según reglas de 2014. Concentración por daño usa CON +2 menos agotamiento y CD limitada a 30; una prueba pendiente persiste al recargar.

## 6. Personalización visual aplicada

Se conserva la distribución de la referencia: cabecera con retrato superior derecho, pestañas, tarjetas de 12 columnas, paneles de recursos, tablas y resultado del simulador. Paleta violeta, amatista y luz lunar, derivada de las ilustraciones aportadas. Tipografía de sistema y serif local, sin fuentes remotas. Los retratos son recortes visuales mediante CSS de la ficha original. Se conservan ambos PNG íntegros; no se atribuyen nuevas ilustraciones generadas. Se añadieron doce SVG originales: sello y once iconos de categorías de equipo, puramente ilustrativos.

## 7. Resultados de pruebas

- **32 pruebas automatizadas del motor: correctas.** Cubren estado inicial, armas, Ligera, Furtivo, Vex, reservas compartidas, reacciones independientes, alcances, consumo, magia 2024, movimiento, agotamiento, daño, concentración, descanso largo e importaciones.
- **29 comprobaciones integrales de navegador: correctas.** Incluyen siete pestañas, flujo de turnos, reacciones, Vex, consumo real, descansos, notas seguras, borrador, inventario y actualización de carga, JSON/TXT, restauración/cancelación, guardados corruptos, restablecimiento y almacenamiento bloqueado.
- **Diseño:** siete paneles sin desbordamiento horizontal de página a 320, 390, 768 y 1440 píxeles en Chromium. Las tablas y pestañas usan su desplazamiento interno cuando corresponde. Se inspeccionaron capturas de escritorio, simulador y móvil.
- **Sin excepciones JavaScript** en la batería integral y sin solicitudes de recursos HTTP externos al abrir el archivo local. Los archivos gráficos referenciados existen.
- **Vista previa HTTP local:** respuesta 200 y apertura solicitada en Codex. La ejecución directa mediante `file://` también fue comprobada con navegador.
- Sintaxis de los tres JavaScript validada con Node. **ZIP verificado: 21 archivos**, todos idénticos a los archivos fuente mediante SHA-256. Los dos PNG también coinciden con los originales aportados.

Evidencias y pruebas reproducibles fuera del paquete: `Personajes/QA/qa-pog/`, con pruebas Node, batería CDP, resultado JSON y capturas. Navegador de QA con perfil aislado; no se accedió al perfil de juego del usuario. Las comprobaciones no equivalen a probar cada combinación posible ni cada navegador móvil físico.

## 8. Información pendiente de confirmación

**Invisibilidad y Nube de dagas requieren confirmación de Yazz:** quedan documentadas como propuestas y excluidas de acciones activas, consumo y concentración. Los dos espacios N2 sí están autorizados y disponibles para potenciar conjuros confirmados. No se inventan elecciones alternativas.

También quedan pendientes el PDF original, campaña concreta, historia y relaciones, función del nombre Vladimira, peso actualizado y peso de la ocarina. La ilustración no concede mascota, familiar, visión en la oscuridad, garras u otros rasgos de mapache. Las concesiones documentadas de equipo, competencias de armas y Vex se etiquetan como autorización del DM, sin extrapolarlas a todos los bardos o pícaros.

Esta es una instantánea operativa de nivel 5; permite registrar evolución y nuevas decisiones en recursos, inventario, notas y bitácora. Un cambio de niveles o nuevas reglas requiere actualizar la configuración de clase con su fuente correspondiente.

## 9. Abrir y utilizar

Extrae la carpeta completa del ZIP y abre `index.html`. No necesita Eco, instalaciones, internet ni servicios. Revisa recursos reales al comenzar una sesión. Usa el simulador para planificar, confirma el consumo y registra los resultados reales en Mesa. Antes de mover la carpeta, cambiar de navegador o terminar sesión, exporta JSON. Los datos locales no se sincronizan ni se guardan dentro del HTML; importa el respaldo en la nueva ubicación. `LEEME.md` explica el flujo completo y la recuperación.

La carpeta nueva se entrega de forma independiente. No se modifica el catálogo de personajes existente ni se publica en servicios externos.

## Fuentes de reglas y atribución

- [Clases de las reglas 2024](https://www.dndbeyond.com/sources/dnd/br-2024/character-classes): Bardo, Pícaro y Colegio del Saber.
- [Orígenes 2024](https://www.dndbeyond.com/sources/dnd/br-2024/character-origins): Mediano y rasgos de especie.
- [Dotes 2024](https://www.dndbeyond.com/sources/dnd/br-2024/feats): Alerta.
- [Descripciones de conjuros 2024](https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions): versiones y escalado de los conjuros activos.
- [Reglas de juego 2024](https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game): lanzamiento, turnos y combate.
- [Glosario 2024](https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary): descansos, concentración, agotamiento, Ligera y Vex.
- [SRD 5.2 bajo CC BY 4.0](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.pdf): texto de referencia de reglas abiertas y atribución.

This work includes material from the System Reference Document 5.2 (“SRD 5.2”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Adaptaciones: resúmenes y traducción al español, interfaz y cálculos para Pog. Las imágenes fueron aportadas por el usuario. Los iconos de categoría son originales; no se afirma una licencia adicional sobre las imágenes aportadas.
