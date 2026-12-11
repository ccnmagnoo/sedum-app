# CLAUDE.md — Sedum

**Sedum** · lema localizado: es «Tu rutina verde», en «Your green routine», pt-BR «Sua rotina verde».

App móvil (iOS + Android) para dueños de plantas y suculentas: identifica la planta por foto y calcula **cuándo y cuánto regar** (ml + medidas caseras) según planta, maceta, clima y último riego. Pago único USD 4.90 (freemium + desbloqueo Pro). Local-first, sin cuentas, multi-idioma (es, en, pt-BR).

**Fuente de verdad: `SPECS.md`.** Léelo completo antes de tocar código. Este archivo dice *cómo trabajar*; `SPECS.md` dice *qué construir*. Si chocan, gana `SPECS.md`; si `SPECS.md` es ambiguo o incompleto, **pregunta** antes de inventar.

## Comandos (deben existir desde M0; si falta alguno, créalo)

```bash
pnpm install
pnpm check                     # lint + typecheck + tests de todo el monorepo (debe estar verde antes de cada commit)
pnpm test                      # tests de todos los paquetes
pnpm --filter @sedum/engine test
pnpm --filter @sedum/catalog validate
pnpm i18n:check                # claves faltantes/sobrantes entre es, en, pt-BR
pnpm design:contrast           # recalcula contraste de los tokens de color (falla si algún par < 4.5:1)
pnpm fixtures:golden           # regenera golden.json desde reference/watering_reference.py
pnpm mobile:dev                # Expo dev client (NO Expo Go: usamos módulos nativos)
(cd apps/mobile && npx expo-doctor)   # diagnóstico de dependencias; correr tras cambiar paquetes
pnpm api:dev                   # Worker local (wrangler dev)
```

## Estructura

```
apps/mobile      Expo + Expo Router (UI, DB local, notificaciones, compras)
apps/api         Cloudflare Worker (Hono): /v1/identify, /v1/weather, /v1/config, webhooks
packages/engine  Motor de riego: TypeScript PURO (sin React, sin red, sin reloj implícito)
packages/catalog Especies, perfiles, climatologías, traducciones + validador (zod)
packages/shared  Tipos, unidades/medidas caseras, contratos de API (zod), brand.ts (APP_NAME) y theme/tokens.ts (fuente única del diseño)
reference/       watering_reference.py = ground truth numérico del motor
docs/            adr/, benchmarks/, store/
```

## Reglas de oro (no negociables)

1. **El motor es puro y determinista.** `packages/engine` no importa React Native, no hace I/O, no usa `Date.now()`/`Math.random()`; "hoy" entra por parámetro. Todo lo demás lo consume, nunca al revés.
2. **Conservador al regar.** Regar de más mata plantas. Ante duda, el plan es `CHECK` (verificar el suelo), no `WATER`.
3. **Cambiar un parámetro del motor = cambiar la referencia.** Orden: editar `reference/watering_reference.py` → `pnpm fixtures:golden` → actualizar tabla 6.10 de `SPECS.md` → adaptar el motor TS. Nunca ajustar números solo en TS.
4. **Cero secretos en el repo o en la app.** Claves de Pl@ntNet, Plant.id, Open-Meteo y RevenueCat solo como secretos del Worker/EAS. `.env*` en `.gitignore`. Si encuentras un secreto en el historial, avisa; no lo reutilices.
5. **Cero strings visibles en componentes.** Todo pasa por i18n con claves jerárquicas en inglés (`watering.reason.HOT_WEEK`). Agregar una clave = agregarla en es, en y pt-BR en el mismo commit.
6. **Privacidad por diseño.** Sin cuentas. Coordenadas redondeadas a 0.1° antes de salir del dispositivo. Fotos de identificación sin EXIF. Sin SDK de publicidad ni identificadores publicitarios. Logs sin PII ni imágenes.
7. **Todo costo variable pasa por el servidor con cuota.** La app nunca llama directo a un proveedor de pago. Cada endpoint de costo tiene cuota, rate limit y kill switch (SPECS 8.3, 13).
8. **No inventes APIs.** Antes de usar una librería (Expo, RevenueCat, Drizzle, Hono, Pl@ntNet, Plant.id, Open-Meteo) lee su documentación vigente; las APIs de Expo cambian entre SDK. Si no puedes verificarlo, dilo y propón la alternativa.
9. **No cambies el stack sin ADR.** Para cambiar una decisión `D-xx` o una librería de la tabla 4.2, escribe `docs/adr/NNNN-titulo.md` (contexto, opciones, decisión, consecuencias) y pide aprobación.
10. **Datos del usuario son sagrados.** Las migraciones son aditivas; nunca borrar plantas, riegos ni fotos por una migración o un error. Archivar > borrar.
11. **Lo ya creado nunca se bloquea por el paywall.** El límite gratuito impide *crear* más, no *ver ni usar* lo existente.
12. **Todo estilo sale de tokens.** Prohibido hex, tamaños o fuentes literales en componentes (regla de lint). Cambiar un color = editar `tokens.ts` y pasar `pnpm design:contrast`.
13. **Cromo nativo, contenido propio** (SPECS 4.4): tabs, encabezados, sheets y menús con componentes nativos; tarjetas, tipografía e ilustración propias. Efectos como `GlassView` solo con comprobación de disponibilidad y *fallback*.
14. **Tono sin culpa.** Nada de "atrasada", rachas, gamificación ni alarmismo. Lenguaje neutro en género. Cada string nuevo se revisa contra SPECS 19.9.
15. **Elegancia = restricción.** Una acción principal por pantalla, mucho espacio, foto de la planta como protagonista, animaciones suaves que respetan "Reducir movimiento".

## Cómo trabajar

- **Orden de hitos**: M0 → M1 → … (SPECS sección 3). No empieces un hito sin cerrar el anterior (su "salida verificable" cumplida). El motor (M1) va **antes** que la UI.
- **Tareas grandes**: usa modo plan, lista los archivos que tocarás y los tests que escribirás; espera confirmación si hay varias formas razonables de hacerlo.
- **Una cosa por commit.** Commits en inglés, estilo Conventional Commits (`feat(engine): …`, `fix(api): …`). Ramas `feat/…`, `fix/…`; nunca commitear directo a `main`.
- **Definition of Done** de cualquier tarea: (a) cumple los `REQ-` citados, (b) tests nuevos o actualizados, (c) `pnpm check` verde, (d) i18n completo en 3 idiomas, (e) accesible (etiquetas, contraste, escala de fuente), (f) sin `console.log` ni `TODO` sin issue, (g) docs/ADR actualizados si cambió una decisión.
- **Alcance**: implementa solo lo pedido y lo que está en `SPECS.md`. Ideas extra → issue o sección "Propuestas" en `docs/proposals.md`, no código.
- **Cuando dudes, pregunta** con opciones concretas y tu recomendación. No asumas en silencio supuestos de negocio (precio, cuotas, límites, textos legales).
- Reporta al terminar: qué hiciste, qué verificaste (comandos y resultados reales) y qué quedó pendiente. No declares algo "funcionando" sin haberlo ejecutado.

## Motor de riego: cómo portarlo y probarlo

1. Lee `SPECS.md` sección 6 y `reference/watering_reference.py` completo.
2. Implementa en `packages/engine/src/` con funciones puras: `et0Hargreaves`, `depletionSeries`, `dailyLoss`, `computePlan`, `snapToRoutine`, `updateCalibration`, `friendlyMeasure`, `reserveFraction`, `roundSummary` (los nombres reflejan `reference/watering_reference.py`). Tipos de entrada con `zod`; entradas inválidas → `EngineInputError`.
3. Genera fixtures: `python3 -I reference/watering_reference.py --dump-fixtures packages/engine/test/fixtures/golden.json` (o `pnpm fixtures:golden`).
4. Tests obligatorios (SPECS 6.11 y 6.13): dorados (intervalo exacto, ml ±1; secciones `cases`, `friendly`, `calibration`, `routine`, `reserve`, `round` del JSON), sanidad hortícola (rangos), propiedades con `fast-check` (incluida la rutina), unidades. Cobertura ≥ 95 %.
5. El motor devuelve **códigos de motivo** (`HOT_WEEK`, `RAIN_DELAY`, …), nunca texto traducido; la UI los traduce.

## Convenciones de código

- TypeScript `strict`, sin `any` (usa `unknown` + validación `zod` en los bordes: red, DB, notificaciones, deep links).
- Funciones pequeñas y nombres explícitos; archivos < 300 líneas; sin lógica de negocio en componentes (va en `features/*/domain` o en `engine`).
- Fechas: guardar ISO-8601 UTC; "día" se evalúa en la zona horaria de la ubicación de la planta. Tests con zonas horarias distintas y cambio de hora (DST).
- Errores: tipados y recuperables; la UI degrada con mensaje útil (sin red → búsqueda manual / último clima). Nunca silenciar excepciones.
- Estilos con tokens de tema (colores, espaciado, tipografía) y modo oscuro desde el inicio; usar `start/end` en vez de `left/right`.
- Estado de UI en Zustand; datos remotos con TanStack Query; datos de dominio en SQLite (Drizzle). No duplicar fuentes de verdad.
- Notificaciones: resumen diario, ventana de 14 días, máximo muy por debajo de 64 pendientes en iOS (SPECS 10).
- Compras: toda la lógica detrás de `Entitlements` (`isPro`, `purchase`, `restore`); la UI no importa el SDK de compras directamente.

## Móvil y diseño (resumen; detalle en SPECS 4.3–4.10 y 19)

- **SDK**: usa el Expo SDK estable vigente al iniciar M0, regístralo en `docs/adr/0001-stack.md` y no lo cambies a mitad de un hito. New Architecture siempre activa; solo development builds.
- **Rendimiento**: `expo-image` para fotos, Reanimated para animación, listas virtualizadas, motor memoizado fuera del render. Prueba en un Android de gama media y en un iPhone antiguo antes de cerrar M2 y M6.
- **Segundo plano**: `expo-background-task` (no `expo-background-fetch`, deprecado) es solo *mejor esfuerzo*; reprogramar al abrir la app es el camino principal. No funciona en el simulador de iOS.
- **Widgets** (v1.1): `expo-widgets` leyendo un *snapshot* que escribe la app; el widget no ejecuta el motor.
- **Safe areas y edge-to-edge** en todas las pantallas; escala de fuente hasta 200 %; modo oscuro desde M0.
- **Estética**: paleta y tipografía de SPECS 19.3–19.4 (Salvia, Lino, Arcilla, Rocío; Fraunces + DM Sans). Antes de integrar fuentes, íconos o ilustraciones, verifica su licencia y regístrala en `credits.json`.
- **Funciones para poco tiempo** (rutina, ronda del día, "Regar todas", plan para quien riega por ti) son parte central del producto: no las degrades ni las muevas a Pro sin aprobación.
- Todo componente nuevo aparece en `/dev/gallery` (claro/oscuro, 3 escalas de fuente, 3 idiomas) antes de usarse en una pantalla.
- **Marca (D-15, SPECS 19.11):** el nombre «Sedum» sale de `packages/shared/brand.ts` (`APP_NAME`) y no se traduce; el lema es la clave i18n `brand.tagline` (es «Tu rutina verde», en «Your green routine», pt-BR «Sua rotina verde») y se muestra en el idioma del usuario. Nunca los escribas a mano en componentes, `app.config` ni imágenes sin versión por idioma. Archivo de respaldo: `.sedum`.
- **Identificadores permanentes:** no fijes *bundle identifier* ni *applicationId* por tu cuenta; no se pueden cambiar tras publicar. Pregunta al dueño del proyecto cuando haya dominio asegurado y regístralo en `docs/adr/0001-stack.md`.

## Datos del catálogo

- Cada especie nueva pasa `pnpm --filter @sedum/catalog validate`.
- `review_status: "draft"` hasta que un horticultor la revise; la UI muestra "perfil estimado".
- Contenido de cuidado e imágenes: redacción propia o licencias CC0/CC-BY con atribución en `credits.json`. **No copiar** texto ni imágenes de otras apps o sitios.

## Qué NO hacer

- No agregar cuentas de usuario, login social, publicidad ni analítica de terceros con IDs publicitarios.
- No llamar a Pl@ntNet, Plant.id u Open-Meteo desde la app.
- No subir ni guardar en el servidor fotos de usuarios.
- No usar Expo Go como entorno objetivo ni dependencias sin soporte de la New Architecture.
- No usar rosados saturados, degradados llamativos, emojis en la interfaz funcional, rachas ni textos que culpen a la usuaria.
- No usar banco de imágenes ni íconos con licencia dudosa; la ilustración botánica es original.
- No modificar `reference/` ni las tablas de `SPECS.md` 6.6 sin seguir la regla de oro 3.
- No publicar versiones, enviar a revisión de tiendas, crear productos de compra ni activar planes de pago de terceros sin confirmación explícita del dueño del proyecto.
- No añadir dependencias pesadas o con licencia dudosa sin justificarlo en el PR.
- No usar el nombre antiguo «PlantaSip» en ningún archivo, paquete, esquema de URL ni texto. Tampoco inventar submarcas ni nombres de funciones comerciales que empiecen con «Planta» (es una app competidora); los nombres internos de código como `PlantCard` o la tabla `plants` están bien.

## Definiciones útiles

- **ET0**: evapotranspiración de referencia (mm/día). **RAW/TAW**: agua fácilmente disponible / total disponible del sustrato (SPECS 6.5). **`WATER`** = regar; **`CHECK`** = revisar el suelo antes de regar.
- **Catálogo**: especies → perfil de riego. **Perfil**: parámetros (kc, p, min/max días, dormancia, fill_eff).
- **Pro**: compra única no consumible. **Cuota**: límite de identificaciones verificado en el servidor.
