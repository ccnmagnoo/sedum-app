# SPECS.md — Sedum

> App móvil (iOS + Android) para dueños de plantas y suculentas de uso doméstico: identifica la planta por foto, calcula **cuándo y cuánto regar** según planta, maceta, clima y última fecha de riego, y lo recuerda con notificaciones.
> Estado del documento: v1.0 · 2026-12-11 · Fuente de verdad funcional y técnica. Si algo no está aquí, se pregunta antes de implementarlo (ver `CLAUDE.md`).

## 0. Cómo leer este documento

- `REQ-xxx` = requisito verificable. Cada uno tiene criterio de aceptación (CA) o está cubierto por un test.
- `D-xx` = decisión tomada con supuesto explícito (sección 1). Si el supuesto es falso, cambia la decisión, no el código en silencio.
- Las secciones 6 (motor de riego) y 9 (clima) son el corazón técnico del producto. Las tablas de parámetros son **valores iniciales** pendientes de revisión hortícola (sección 7.4).
- Ground truth numérico del motor: `reference/watering_reference.py` (sección 6.10).
- Stack móvil: secciones 4.3–4.10. **Diseño y experiencia: sección 19.** Funciones para quien tiene poco tiempo: REQ-WAT-08/09/10 y sección 6.13.

---

## 1. Contexto, supuestos y decisiones

### 1.1 Propuesta de valor

"Por USD 4.90, tu planta o suculenta tiene un calendario de riego hecho a su medida, se ajusta al clima de tu ciudad y te dice **cuánta agua darle sin tener que medir**."

Diferenciadores frente a Planta, PictureThis, Greg y similares (todos con suscripción anual de ~USD 30–48, verificado 2026-12):

1. Pago único bajo, sin suscripción para las funciones principales.
2. Riego **por balance hídrico** (clima real + maceta + sustrato), no por intervalos fijos.
3. Dosis en **ml y en medidas caseras** (cucharadas, tazas, pulverizaciones).
4. Aprende de cada planta con un feedback de un toque ("aún húmeda", "ya estaba seca").
5. Offline-first y privado: sin cuenta, sin publicidad, ubicación aproximada.
6. **Hecha para quien tiene poco tiempo**: una ronda de riego al día o a la semana (rutina de días preferidos), resumen "3 plantas · 390 ml · ≈ 3 min", "Regar todas" en un toque y plan compartible para quien riegue en vacaciones.
7. **Diseño sobrio y elegante**, pensado para quien ama sus plantas y cuida la estética de su hogar (sección 19).

### 1.2 Decisiones y supuestos

| ID | Decisión | Supuesto / motivo | Si cambia |
|---|---|---|---|
| D-01 | Tiendas: **App Store (iOS) + Google Play (Android)** | "Apple Store y App Store" se interpretó como App Store y Google Play | Si fuera solo iOS: reemplazar Expo por Swift/SwiftUI + SwiftData + WeatherKit nativo; el motor (`packages/engine`) se porta tal cual |
| D-02 | Precio objetivo **USD 4.90, pago único** | La frase "por USD 4.90" se interpretó como compra única, no suscripción | Si fuera suscripción: cambiar producto en `entitlements`, no el resto |
| D-03 | **Freemium + desbloqueo único** (descarga gratis, compra no consumible "Pro") en vez de app de pago por adelantado | Permite probar antes de pagar y mejora la conversión; Apple/Google no ofrecen prueba gratis para no consumibles, por eso el límite gratuito es el "trial" | Si se prefiere app de pago: `Entitlements.isPro()` devuelve `true` siempre; cuotas siguen igual |
| D-04 | Precio en Apple: los precios son puntos predefinidos (900 puntos); **verificar en App Store Connect si existe USD 4.90**, si no, usar USD 4.99. Google Play permite fijarlo más libremente | Apple documenta 900 price points; no se confirmó 4.90 exacto | Ajustar solo texto de marketing |
| D-05 | Stack móvil: **Expo (React Native) + TypeScript estricto**, New Architecture | Un solo código para ambas tiendas; Claude Code es muy productivo con TS | — |
| D-06 | **Local-first**: datos del usuario en SQLite en el dispositivo; sin cuentas | Reduce costo, riesgo legal y fricción | Sync en la nube = v2 (suscripción opcional, ver 17) |
| D-07 | Backend mínimo (proxy) en **Cloudflare Workers** para identificación, clima y cuotas | Las API keys no pueden ir en la app; hay que medir costos | Puede ser Supabase Edge Functions sin cambiar el contrato (sección 13) |
| D-08 | Clima por defecto: **Open-Meteo plan comercial** (devuelve ET0 y `past_days`). Adaptador opcional WeatherKit | El plan gratuito de Open-Meteo prohíbe uso comercial; el plan Standard cuesta ~29/mes y da 1 M llamadas/mes | Cambiar adaptador (sección 9.2) |
| D-09 | Identificación: **Pl@ntNet primero, Plant.id como respaldo** por umbral de confianza | Pl@ntNet: comercial gratis hasta 500 id/día y luego ~€0.005/id con contrato Pro; Plant.id ~€0.05/id | Decidir umbrales con el benchmark de M3 |
| D-10 | Idiomas v1: **es, en, pt-BR**; arquitectura para N idiomas | Mercado inicial hispano + anglo + Brasil | Añadir idioma = archivo de traducciones + datos del catálogo |
| D-11 | Sin SDK de publicidad ni analítica de terceros con identificadores publicitarios | Privacidad y simplicidad de etiquetas de privacidad | — |
| D-12 | **Público objetivo principal**: mujeres profesionales con 10–30 plantas y poco tiempo, sensibles a la estética del hogar. La app no excluye a nadie: el lenguaje es neutro en género y el diseño se apoya en calidez y sobriedad, no en clichés | Define tono, paleta y prioridades de producto (sección 19) | Validar con prueba de usuarias (REQ-UX-11); ajustar tokens, no arquitectura |
| D-13 | **Cromo nativo, contenido propio**: tabs, encabezados, sheets y menús del sistema (Expo Router `NativeTabs`) + tarjetas, tipografía e ilustración propias | Se siente de la plataforma (Liquid Glass en iOS 26+, Material en Android) y a la vez reconocible; menos código a mantener | Si una pieza nativa falla en Android/iOS antiguo, fallback con ADR |
| D-14 | Tipografía: **Fraunces** (títulos) + **DM Sans** (interfaz), ambas de licencia abierta (verificar OFL al integrar) | Elegancia editorial legible en es/en/pt | Cambiar familia en `tokens.ts` |
| D-15 | **Nombre: Sedum.** Subtítulo/lema **localizado según el idioma del usuario**: es «Tu rutina verde», en «Your green routine», pt-BR «Sua rotina verde». Detalle en 19.11 | Decidido por el dueño del proyecto. *Sedum* es el género botánico de muchas suculentas: evoca el producto, pero es un término genérico (ver riesgo en sección 18) | Si el nombre no está disponible o el descubrimiento orgánico es débil: plan B «Sedum: Riego de Plantas» (ADR). El nombre vive en un solo lugar (`packages/shared/brand.ts`), así que cambiarlo no toca los componentes |

### 1.3 Economía unitaria (restricción de diseño)

- Ingreso neto por venta ≈ 4.90 × 0.85 = **USD 4.17** (comisión 15 % con Apple Small Business Program y Google 15 % hasta USD 1 M anuales; antes de impuestos locales, que en varios países reducen el neto).
- Costo variable principal = identificaciones. Con 25 identificaciones incluidas de por vida y 20 % de respaldo en Plant.id (≈ €0.014 por identificación en promedio) ≈ **€0.35** por usuario (≈ 10 % del neto). Por eso **toda llamada de pago pasa por cuotas en el servidor** y el cupo incluido es **finito** (REQ-ID-04).
- Costos fijos anuales aproximados: Open-Meteo ~USD 350, Apple Developer USD 99, Google Play USD 25 (una vez), infraestructura ~USD 60 → punto de equilibrio operativo ≈ 140 ventas/año sin contar marketing.
- Regla de diseño: **ninguna funcionalidad con costo recurrente por usuario sin tope**. El clima se cachea por celda geográfica (costo independiente del número de usuarios); la identificación tiene cuota; todo lo demás corre en el dispositivo.

---

## 2. Producto

### 2.1 Usuarios

- **Primario**: profesional de 28–45 años con 10–30 plantas y suculentas en departamento o balcón; trabaja largas jornadas, olvida regar, no quiere aprender jardinería; ama su "rincón verde", cuida la estética (Pinterest/Instagram) y quiere sentir calma, no culpa. Necesita que la app le diga "cuándo y cuánto" en segundos.
- **Comportamientos clave** (no estereotipos): riega por tandas (fin de semana y a mitad de semana), viaja con frecuencia y pide a alguien que riegue, compra plantas por impulso en viveros, comparte fotos de sus plantas.
- **Secundario**: regalo (viveros/tiendas venden la planta con un código de la app) y coleccionistas de suculentas (fotos y seguimiento).

### 2.2 Mapa de pantallas

1. **Hoy**: la **ronda del día** (N plantas · total ml · minutos estimados), agrupada por espacio (Sala, Balcón…), con atrasadas sin culpa y próximos 3 días. Acción principal: "Regar todas" (y "Regada" por planta).
2. **Mis plantas**: grilla con foto, nombre y próxima fecha.
3. **Planta**: próxima fecha, dosis (ml + medida casera), motivo, historial, fotos, ajustes de maceta.
4. **Calendario**: vista mes/semana con riegos proyectados (30 días).
5. **Agregar planta**: foto → candidatos → confirmar → maceta → ubicación → último riego → listo.
6. **Ajustes**: idioma, unidades, calibrar medidas, **rutina de riego (días preferidos)**, hora del recordatorio y horario de descanso, **espacios**, ubicaciones, respaldo, compra/restaurar.
7. **Paywall**: se muestra al superar el límite gratuito (nunca bloquea lo ya creado).

### 2.3 Requisitos funcionales

#### Onboarding y ajustes
- **REQ-ONB-01** Primer arranque: idioma (detectado, editable) → permiso de notificaciones explicado en contexto → ubicación aproximada (GPS aproximado o buscar ciudad) → agregar primera planta. CA: se completa en < 90 s y se puede omitir ubicación (se usa zona climática manual).
- **REQ-ONB-02** **Alta rápida**: tras identificar o elegir la especie, se piden solo maceta (presets ilustrados), "¿cuándo la regaste?" y espacio. El resto toma **valores por defecto inteligentes** (interior, luz media, tamaño equilibrado, adulta; sustrato: mezcla para cactus en suculentas/cactus, universal en el resto) y se afina después con una tarjeta "Afina el cuidado" que explica qué mejora cada dato. CA: planta nueva en ≤ 30 s y ≤ 5 toques tras la identificación.
- **REQ-SET-01** Sistema de unidades: métrico (ml, cm, °C) o imperial (fl oz, in, °F); por defecto según locale.
- **REQ-SET-02** Hora del recordatorio diaria (por defecto 09:00 local) y modo "resumen diario" (siempre activo, ver 10).
- **REQ-SET-03** Calibrar medidas caseras (ver 6.7).

#### Agregar y gestionar plantas
- **REQ-PLANT-01** Alta por (a) foto + identificación, (b) búsqueda manual en el catálogo, (c) "no sé qué es" eligiendo un tipo genérico (suculenta de roseta, cactus, follaje tropical, helecho/húmeda...).
- **REQ-PLANT-02** Datos de la planta: nombre propio, especie, **etapa** (esqueje/plántula < 3 meses, joven 3–12 meses, adulta), **tamaño relativo a la maceta** (pequeña / equilibrada / grande y apretada), **maceta** (diámetro y alto con presets visuales, material, ¿tiene drenaje?), **sustrato** (mezcla para cactus/suculentas, universal, no sé), **luz** (interior: poca/media/mucha/sol directo; exterior: sombra/semisombra/pleno sol, ¿le llega la lluvia?), ubicación geográfica, **fecha del último riego** (hoy, ayer, hace N días, "no recuerdo").
- **REQ-PLANT-03** Si "no recuerdo": el motor asume `CHECK` hoy (pide verificar con el dedo) y calcula desde ahí.
- **REQ-PLANT-04** Editar cualquier dato recalcula el plan y reprograma notificaciones. Archivar (planta fallecida/regalada) conserva el historial.
- **REQ-PLANT-05** Modo vacaciones por rango de fechas: pausa notificaciones y muestra al volver qué plantas están atrasadas.
- **REQ-PLANT-06** **Espacios** (Sala, Dormitorio, Balcón, Oficina… o nombre propio): crear, renombrar, ordenar y asignar plantas. "Hoy" y el calendario se agrupan por espacio para recorrer la casa en orden. Sin espacio = "Sin espacio".

#### Riego y recordatorios
- **REQ-WAT-01** Cada planta muestra: próxima fecha, tipo (`WATER` o `CHECK`), dosis en ml **y** medida casera, motivo en lenguaje claro (ej.: "Esta semana hará más calor (máx. 32 °C): riego 1 día antes").
- **REQ-WAT-02** Registrar riego en 1 toque (desde Hoy, ficha o notificación). Opciones: cantidad (poco / normal / mucho, opcional) y fecha distinta a hoy.
- **REQ-WAT-03** Feedback de estado del suelo al día del riego: "aún húmeda", "bien", "ya estaba seca", "seca hace días". Alimenta la calibración (6.8).
- **REQ-WAT-04** Posponer 1 día o "aún húmeda, revisar en 2 días" sin romper el plan.
- **REQ-WAT-05** Calendario: proyección de 30 días por planta; tocar un día muestra qué plantas y cuánto.
- **REQ-WAT-06** Macetas sin drenaje: la dosis se reduce a la mitad y se muestra advertencia permanente.
- **REQ-WAT-07** Para suculentas/cactus con estilo "empapar y drenar", mostrar además la guía visual: "riega hasta que salga un poco de agua por el drenaje (≈ X ml)".
- **REQ-WAT-08** **Rutina de riego**: la usuaria elige 1–4 días de la semana preferidos (p. ej. domingo y miércoles). El motor mueve cada riego al día de rutina más cercano **dentro de la tolerancia de su perfil** (6.13) y lo explica ("Movido al domingo para ajustarse a tu rutina"). Plantas sin margen (helechos) casi no se mueven; cactus y suculentas toleran más demora. Sin rutina, el comportamiento es el de siempre.
- **REQ-WAT-09** **Ronda del día**: en Hoy, resumen "N plantas · X ml · ≈ M min" y botón **"Regar todas"** (registra todas con su dosis recomendada, 1 toque). Después, una hoja opcional "¿Alguna estaba aún húmeda?" permite corregir plantas puntuales sin fricción.
- **REQ-WAT-10** (v1.1) **Plan para quien riega por ti**: genera, sin servidor, un texto o imagen compartible (WhatsApp, Mensajes) para un rango de fechas con espacio, planta, día, dosis en medidas caseras y una foto opcional; en el idioma elegido al compartir.

#### Identificación
- **REQ-ID-01** Capturar o elegir foto; reducir a ≤ 1024 px de lado mayor, JPEG calidad 0.8, **sin EXIF/GPS**, antes de subir.
- **REQ-ID-02** Mostrar hasta 3 candidatos con nombre común (idioma activo), científico, foto de referencia y confianza en palabras (no solo porcentaje). El usuario **siempre confirma**.
- **REQ-ID-03** Mapear el candidato al catálogo (6/7). Si la especie no está: usar género → familia → forma de crecimiento (perfil genérico) y marcar "perfil estimado".
- **REQ-ID-04** Cuotas por instalación verificadas en el servidor (sección 12.2). Sin cuota: ofrecer búsqueda manual; nunca perder los datos ingresados.
- **REQ-ID-05** Sin conexión: la búsqueda manual funciona 100 % offline.

#### Fotos y seguimiento (v1.1)
- **REQ-PHOTO-01** Cada planta tiene una línea de tiempo de fotos con fecha, nota y medida opcional (diámetro de roseta en cm).
- **REQ-PHOTO-02** Recordatorio opcional mensual "toma una foto".
- **REQ-PHOTO-03** Comparador antes/después (deslizador) y video time-lapse exportable.
- **REQ-PHOTO-04** Las fotos se guardan solo en el dispositivo (carpeta de la app); exportables en el respaldo.

#### Experiencia y diseño (detalle en la sección 19)
- **REQ-UX-01** Todo estilo sale de tokens (`packages/shared/theme`); prohibido hex, tamaños o fuentes literales en componentes (regla de lint).
- **REQ-UX-02** Modo claro y oscuro completos desde M0.
- **REQ-UX-03** Registrar un riego desde Hoy: ≤ 2 toques; "Regar todas": 1 toque.
- **REQ-UX-04** Se respetan "Reducir movimiento" y "Reducir transparencia" del sistema.
- **REQ-UX-05** Tono sin culpa: sin rachas, sin "atrasada", sin alarmas dramáticas. Revisión de textos en M2 y M6.
- **REQ-UX-06** Escala de fuente hasta 200 % sin recortes en Hoy, Planta, Agregar planta y Paywall.
- **REQ-UX-07** Navegación (tabs, encabezados, sheets) con componentes nativos de cada plataforma.
- **REQ-UX-08** Pantalla `/dev/gallery` (solo dev builds) con todos los componentes en claro/oscuro, 3 escalas de fuente y 3 idiomas.
- **REQ-UX-09** Estados vacíos, de carga y de error diseñados (sin pantallas en blanco ni spinners a pantalla completa).
- **REQ-UX-10** Una sola notificación al día, a la hora elegida y fuera del horario de descanso.
- **REQ-UX-11** Prueba de usabilidad con ≥ 5 personas del público objetivo en M2 y M6: alta de planta ≤ 30 s, registrar riego ≤ 10 s, entender la dosis sin ayuda.

#### Idiomas
- **REQ-I18N-01** Todo texto visible sale de archivos de traducción; cero strings en componentes.
- **REQ-I18N-02** Plurales y fechas con ICU/Intl; nombres de medidas caseras por locale (6.7).
- **REQ-I18N-03** Nombres comunes de especies por idioma en el catálogo, con fallback al científico.
- **REQ-I18N-04** Prueba de pseudo-localización (textos +40 % de largo) sin cortes de UI.

#### Compra
- **REQ-PAY-01** Límite gratuito (remoto, ver 12.1): 3 plantas y 3 identificaciones en total. Lo ya creado nunca se bloquea ni se borra.
- **REQ-PAY-02** Pro (no consumible): plantas ilimitadas, cupo de identificaciones incluido (finito) con paquetes opcionales, fotos/seguimiento, widgets, respaldo.
- **REQ-PAY-03** "Restaurar compras" visible en Ajustes y en el paywall.
- **REQ-PAY-04** Soporte de códigos de oferta/promocionales (regalo desde viveros).

#### Respaldo
- **REQ-BKP-01** Exportar/importar un archivo `.sedum` (zip con JSON + fotos). Compartible por el menú del sistema.

### 2.4 Requisitos no funcionales

- **REQ-NFR-01** Cold start < 2 s en un dispositivo gama media (Android 2021 / iPhone 11).
- **REQ-NFR-02** Cálculo del plan de una planta < 5 ms; de 100 plantas < 200 ms (motor puro, sin I/O).
- **REQ-NFR-03** Accesibilidad: Dynamic Type/escala de fuente, VoiceOver/TalkBack con etiquetas, contraste AA, no usar solo color para estados.
- **REQ-NFR-04** Funciona offline salvo identificación y refresco de clima.
- **REQ-NFR-05** Modo oscuro.
- **REQ-NFR-06** Crash-free sessions ≥ 99.5 %.
- **REQ-NFR-07** Tamaño de descarga < 60 MB (catálogo semilla < 3 MB comprimido).
- **REQ-NFR-08** Listas y calendario a 60 fps sostenidos en un Android de gama media (2–3 GB de RAM) con 100 plantas.
- **REQ-NFR-09** Fuentes propias cargadas en < 300 ms o con fallback del sistema sin saltos visibles de layout.

---

## 3. Alcance por hitos

| Hito | Contenido | Salida verificable |
|---|---|---|
| **M0** | Monorepo, CI, Expo dev client, i18n base, DB + migraciones, **tokens de diseño (color, tipografía, espaciado), fuentes, tema claro/oscuro, navegación nativa y galería `/dev/gallery`** | `pnpm check` y `pnpm design:contrast` verdes; app abre en iOS y Android |
| **M1** | `packages/engine` completo (**incluye rutina de riego y resumen de ronda, 6.13**) + catálogo semilla (≥ 80 especies) + tests dorados | Todos los tests de 6.10, 6.11 y 6.13 pasan |
| **M2** | Alta rápida de plantas, espacios, ficha, **Hoy con ronda y "Regar todas"**, rutina de riego, Calendario, registro de riego, notificaciones locales, primera prueba de usabilidad (REQ-UX-11) | Flujo completo sin red |
| **M3** | Backend (clima + identificación + cuotas), benchmark de proveedores de ID, flujo de identificación | `docs/benchmarks/id-providers.md` con resultados; cuotas funcionando |
| **M4** | Compra Pro (RevenueCat), paywall, restaurar, códigos | Compra en sandbox iOS y Android |
| **M5** | Feedback/calibración, modo vacaciones, respaldo, endurecimiento (App Attest / Play Integrity) | Tests de 6.8 y de seguridad |
| **M6** | Beta cerrada, fichas de tienda en 3 idiomas, cumplimiento y lanzamiento | Checklist de sección 16 completo |
| **M7 (v1.1)** | Fotos y seguimiento, widgets (`expo-widgets`), plan para quien riega por ti (REQ-WAT-10), tarjeta compartible, exportar a calendario del sistema | Sección 2.3 REQ-PHOTO y REQ-WAT-10 |

---

## 4. Arquitectura

```
┌────────────────────────── App móvil (Expo / React Native) ─────────────────────────┐
│  UI (Expo Router) ── Estado (Zustand) ── Repos (Drizzle + expo-sqlite)              │
│        │                                       │                                    │
│        └──────── packages/engine (TS puro, sin I/O) ◄── packages/catalog (JSON)     │
│  Notificaciones locales · Cámara · Compras (RevenueCat) · i18next                   │
└───────────────┬─────────────────────────────────────────────────────────────────────┘
                │ HTTPS (identificación, clima, config)
┌───────────────▼──────────── apps/api (Cloudflare Workers + D1 + KV) ───────────────┐
│  /v1/identify → Pl@ntNet → (baja confianza) Plant.id        cuotas + rate limit     │
│  /v1/weather  → Open-Meteo (key del servidor) + caché por celda                     │
│  /v1/config   → cuotas, flags, versión mínima                                       │
│  /v1/webhooks/revenuecat → entitlements                                             │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

### 4.1 Estructura del repositorio (pnpm workspaces)

```
/
├─ CLAUDE.md
├─ SPECS.md
├─ reference/watering_reference.py        # ground truth del motor (no se despliega)
├─ apps/
│  ├─ mobile/                             # Expo app
│  │  ├─ app/                             # rutas Expo Router
│  │  ├─ src/{features,components,db,i18n,notifications,purchases,theme}/
│  │  └─ assets/
│  └─ api/                                # Cloudflare Worker (Hono)
├─ packages/
│  ├─ engine/                             # motor de riego (puro, 100 % testeado)
│  ├─ catalog/                            # especies, perfiles, traducciones (JSON + validador)
│  └─ shared/                             # tipos, unidades, contratos API (zod), brand.ts (APP_NAME), theme/tokens.ts
├─ docs/{adr,benchmarks,store}/
└─ .github/workflows/
```

### 4.2 Stack (no cambiar sin ADR)

| Capa | Elección |
|---|---|
| Móvil | Expo SDK estable más reciente al iniciar M0 (anotar versión en `docs/adr/0001-stack.md`), React Native New Architecture, Expo Router, TypeScript `strict` |
| Estado | Zustand (UI) + TanStack Query (llamadas al backend) |
| Datos locales | `expo-sqlite` + Drizzle ORM con migraciones versionadas |
| i18n | `i18next` + `react-i18next` + `expo-localization` (+ ICU) |
| Notificaciones | `expo-notifications` (solo locales) |
| Cámara/imagen | `expo-camera`/`expo-image-picker` + `expo-image-manipulator` |
| Compras | `react-native-purchases` (RevenueCat) → requiere **development build**, no Expo Go |
| Backend | Cloudflare Workers + Hono + D1 (cuotas) + KV (caché clima) |
| Validación | `zod` compartido app/API |
| Tests | Vitest (packages y API), Jest + React Native Testing Library (UI), Maestro (e2e) |
| CI/CD | GitHub Actions + EAS Build/Submit; `pnpm check` = lint + typecheck + test |
| Errores | Sentry (sin PII; desactivable) |
| Navegación | Expo Router con `NativeTabs` y encabezados nativos (4.4) |
| Animación y gestos | `react-native-reanimated` + `react-native-gesture-handler` |
| Imágenes | `expo-image` (caché en disco, placeholders) |
| Listas | Virtualizadas (FlashList o lista de Expo UI; verificar la vigente en M0) |
| Fuentes | `expo-font` con Fraunces y DM Sans (sección 19.4) |
| Segundo plano | `expo-background-task` (4.7) |
| Widgets (v1.1) | `expo-widgets` (4.8) |

> Verificar siempre la documentación vigente de cada librería antes de usarla (las APIs de Expo cambian entre SDK). No inventar APIs.

### 4.3 Versión del SDK y arquitectura

- Verificado el 2026-12-11: **Expo SDK 58** (publicado el 15-oct-2026, React Native 0.88) es la última versión estable que se confirmó; ya existe documentación de SDK 59. En M0: `npx create-expo-app@latest`, confirmar cuál es la estable vigente, fijarla en `docs/adr/0001-stack.md` junto con los mínimos de iOS/Android que exige, y **no cambiar de SDK a mitad de un hito**.
- Política de actualización: subir de SDK cada ~2 versiones (≈ 6 meses) o antes si una tienda lo exige; siempre en una rama propia con `npx expo-doctor`, pruebas completas y prueba manual en dispositivos.
- **New Architecture siempre activa** (desde React Native 0.82 no se puede desactivar) y motor Hermes: toda dependencia debe soportarlas.
- **Solo development builds** (EAS o `expo run`): no se apunta a Expo Go porque se usan compras, widgets y tareas en segundo plano.

### 4.4 Interfaz: cromo nativo, contenido propio (D-13)

- Navegación con Expo Router: `NativeTabs` y encabezados/toolbars nativos (estables desde SDK 58; en SDK 54–57 el módulo se llamaba `expo-router/unstable-native-tabs`). En iOS 26 o superior obtienen Liquid Glass del sistema sin esfuerzo; en Android, componentes Material.
- **Regla**: lo que el sistema ya hace bien (tabs, encabezados, hojas modales con *detents*, menús, selectores de fecha/hora, compartir) se usa **nativo**; lo que define la marca (tarjetas de planta, dosis, maceta-medidor, tipografía, ilustración, estados vacíos) es **propio**.
- `expo-glass-effect` (`GlassView`) solo en superficies puntuales y flotantes (por ejemplo, la barra de la ronda del día). Está disponible únicamente en iOS 26+, así que se comprueba `isLiquidGlassAvailable()` y se hace *fallback* a una vista normal; si el usuario activa "Reducir transparencia" también se desactiva (REQ-UX-04).
- En iOS 26+ el `NativeTabs.BottomAccessory` permite un panel flotante sobre la barra: candidato para "N plantas · ≈ M min · Regar todas". En Android y versiones anteriores, el mismo componente es una barra inferior dentro de la pantalla Hoy (misma lógica, distinta presentación).
- No imitar Liquid Glass en Android ni Material en iOS: elevación tonal en Android; sombras suaves y líneas finas en iOS.

### 4.5 Rendimiento (REQ-NFR-01, 02, 08)

- Presupuestos: arranque en frío < 2 s; respuesta a un toque < 100 ms; listas y calendario a 60 fps. Medir en **dispositivos reales**: un iPhone antiguo soportado (≥ iPhone 11), un Android de gama media/baja (2–3 GB de RAM), un teléfono pequeño (≈ 360×640 dp) y uno grande. Revisión de rendimiento al cierre de M2 y M6.
- Imágenes con `expo-image` y miniaturas pre-generadas; nunca decodificar fotos completas en listas.
- Animaciones en el hilo de UI con Reanimated; no animar *layout* desde JS. Skia solo si una pieza lo justifica: la maceta-medidor se construye primero con SVG + Reanimated.
- El motor se ejecuta fuera del render, con resultados memoizados por planta (clave = entradas) y solo se recalculan las plantas afectadas.
- Dependencias livianas: sin librerías de fechas o utilidades monolíticas; fechas con `Intl` y utilidades propias o una librería ligera decidida por ADR. Vigilar el tamaño del *bundle* en CI.

### 4.6 Plataforma y compatibilidad

- Mínimos de iOS/Android: los del SDK elegido (anotarlos en el ADR). El *target* de Android sigue la política vigente de Google Play. Desde SDK 54 el modo *edge-to-edge* está siempre activo en Android: todas las pantallas usan `react-native-safe-area-context`.
- Teléfonos en vertical; tabletas y plegables con contenido centrado (ancho máximo ≈ 640 pt) y navegación nativa que se adapta sola.
- Escala de fuente del sistema hasta 200 % en contenido; `maxFontSizeMultiplier` solo en elementos de cromo muy apretados (etiquetas de tabs).
- Háptica ligera con `expo-haptics` (desactivable). Gesto de volver de iOS y botón/gesto atrás de Android nunca se bloquean.
- Permisos *just-in-time* con una pantalla previa que explica el motivo; textos de permisos localizados en es/en/pt.

### 4.7 Segundo plano y notificaciones

- Reprogramación de recordatorios en segundo plano con `expo-background-task` (reemplaza a `expo-background-fetch`, que está deprecado). **No corre en simuladores de iOS** y el sistema decide cuándo ejecutarla: el diseño nunca depende de ella; el camino principal es reprogramar al abrir la app y tras cada evento (sección 10).

### 4.8 Widgets (v1.1)

- `expo-widgets` permite construir widgets de pantalla de inicio y de bloqueo con componentes de Expo UI, sin escribir código nativo (iOS estable desde SDK 56; implementación Android desde SDK 58, con un subconjunto de Jetpack Compose). No funciona en Expo Go.
- La app escribe un **snapshot** (ronda de hoy, próximos 3 días, dosis) y el widget solo lo muestra; el cálculo vive en el motor, no en el widget.
- Alcance: "Hoy" pequeño/mediano y accesorio rectangular de pantalla de bloqueo. Alternativa si algo falla en Android: ADR para una solución nativa mínima.

### 4.9 Datos locales, fotos y catálogo remoto

- SQLite en modo WAL con migraciones versionadas; las copias de seguridad del sistema operativo incluyen la base y las fotos de seguimiento (documentos de la app); las miniaturas y cachés van en carpeta de caché, fuera del respaldo.
- Fotos de seguimiento: original reducido a 1600 px (JPEG 0.85, HEIC convertido en la captura) + miniatura de 400 px; aviso si superan 500 MB.
- **Catálogo con actualización remota**: `/v1/config` publica `catalog_version`; la app descarga `catalog-<versión>.json` con hash SHA-256 y firma Ed25519 verificada con una clave pública embebida, lo valida con `zod` y lo activa de forma atómica; si algo falla conserva el catálogo incluido en el binario. Así se recalibran perfiles sin publicar una versión. El **código** del motor cambia solo con una versión de la app; `EAS Update` se reserva para correcciones menores de JS que respeten las políticas de Apple y Google.

### 4.10 Entornos, builds y operación móvil

- Perfiles EAS: `development` (dev client), `preview` (TestFlight / prueba interna de Play) y `production`. URL del backend y claves públicas por entorno.
- CI en cada PR: `pnpm check`, `pnpm design:contrast`, `npx expo-doctor`. Build de `preview` automático en `main`; `production` solo por etiqueta y con aprobación manual.
- Versionado semántico; número de build automático. Sentry con *source maps*. Banderas remotas y versión mínima desde `/v1/config` (para forzar actualización solo ante un fallo crítico).
- Matriz de pruebas manuales por release: iOS (último y uno antiguo), Android (último y uno de gama baja), modo oscuro, escala de fuente 150 %/200 %, es/en/pt, sin conexión.

---

## 5. Modelo de datos local (SQLite)

```sql
locations(id TEXT PK, name TEXT, lat REAL, lon REAL,           -- lat/lon redondeados a 0.1°
          timezone TEXT, hemisphere TEXT CHECK(hemisphere IN ('N','S')),
          climate_zone TEXT NULL)                              -- fallback sin GPS (6.3)

spaces(id TEXT PK, name TEXT, icon TEXT NULL, sort INTEGER)     -- Sala, Balcón…

plants(id TEXT PK, species_id TEXT NULL, profile_id TEXT NOT NULL,
       space_id TEXT NULL REFERENCES spaces(id),
       name TEXT, stage TEXT, size_class TEXT,
       pot_diameter_cm REAL, pot_height_cm REAL, pot_material TEXT,
       has_drainage INTEGER, substrate TEXT,
       indoor INTEGER, light TEXT, rain_exposed INTEGER,
       location_id TEXT REFERENCES locations(id),
       calibration REAL DEFAULT 1.0,                            -- 0.5..2.0 (6.8)
       last_watered_at TEXT NULL, created_at TEXT, archived_at TEXT NULL)

watering_events(id TEXT PK, plant_id TEXT, at TEXT,
                kind TEXT CHECK(kind IN ('water','skip','check')),
                amount TEXT NULL CHECK(amount IN ('little','normal','lot')),
                volume_ml REAL NULL,
                soil_feedback TEXT NULL CHECK(soil_feedback IN ('wet','moist','dry','very_dry')),
                source TEXT)                                    -- user | notification | import

plans(plant_id TEXT PK, computed_at TEXT, due_date TEXT, reminder TEXT,   -- WATER | CHECK
      volume_ml REAL, interval_days INTEGER, interval_raw_days INTEGER, shift_days INTEGER,  -- shift = efecto de la rutina
      reasons_json TEXT, weather_key TEXT)

weather_cache(cell_key TEXT PK, fetched_at TEXT, payload_json TEXT)

photos(id TEXT PK, plant_id TEXT, taken_at TEXT, path TEXT, width INT, height INT,
       note TEXT NULL, rosette_diameter_cm REAL NULL)

id_history(id TEXT PK, plant_id TEXT NULL, at TEXT, provider TEXT, top_json TEXT, chosen_species_id TEXT NULL)

settings(key TEXT PK, value TEXT)    -- unit_system, language, reminder_time, quiet_hours_json, routine_weekdays_json,
                                     -- measure_calibration_json, vacation_json
entitlement_cache(id INTEGER PK CHECK(id=1), is_pro INTEGER, checked_at TEXT, install_id TEXT)
```

- Fechas en ISO-8601 UTC; "día" se evalúa en la zona horaria de la ubicación de la planta.
- Toda migración es aditiva y reversible en dev; nunca borrar datos del usuario en una migración.

---

## 6. Motor de riego (`packages/engine`)

### 6.1 Principios

1. **Puro y determinista**: mismas entradas → misma salida. Sin red, sin reloj implícito (la fecha "hoy" entra por parámetro), sin aleatoriedad.
2. **Conservador**: el error caro es **regar de más**. Ante duda, recomendar `CHECK` (verificar el suelo) antes que `WATER`.
3. **Explicable**: cada plan devuelve códigos de motivo traducibles.
4. **Calibrable**: parámetros en datos (catálogo), no en código; cada planta tiene un multiplicador aprendido.
5. Todo el motor vive en un paquete sin dependencias de React Native.

### 6.2 Modelo

Balance hídrico del sustrato en milímetros equivalentes sobre la superficie de la maceta (1 mm sobre 1 cm² = 0.1 ml).

- Tras regar, el sustrato está lleno: agotamiento `D = 0`.
- Cada día: `D += pérdida_diaria × calibración − lluvia_efectiva` (con `D ≥ 0`).
- Se riega cuando `D ≥ RAW` (agua fácilmente disponible agotada), respetando `min_days` y `max_days` del perfil.
- Si se alcanza `max_days` y `D < 0.6·RAW`, el recordatorio es `CHECK` (el usuario verifica con el dedo/palito); si no, `WATER`.

### 6.3 Entradas

```ts
type Plant = {
  profile: ProfileId; potDiameterCm: number; potHeightCm: number;
  material: 'plastic'|'terracotta'|'glazed'|'concrete';
  substrate: 'cactus_mix'|'standard_mix';
  size: 'small'|'balanced'|'large'; stage: 'seedling'|'young'|'mature';
  indoor: boolean; light: 'low'|'medium'|'bright'|'direct' | 'shade'|'part_sun'|'full_sun';
  drainage: boolean; sip: boolean; calibration: number;   // 0.5..2.0
  rainExposed: boolean;
};
type DayWeather = { date: string; tmin: number; tmax: number; rainMm: number; et0Mm?: number; lat: number };
```

Reglas de entrada: valores fuera de rango se rechazan con error tipado (`EngineInputError`), nunca se "corrigen" en silencio. `light` válido depende de `indoor`.

**Clima y ET0.** Si el proveedor entrega ET0 FAO-56, se usa. Si no, **Hargreaves-Samani** a partir de Tmin/Tmax y latitud (implementado en el motor, ver referencia). Sin ubicación: normales climáticas por `climate_zone` × mes (tabla en `packages/catalog/climate-zones.json`; zonas: tropical, árida, mediterránea, templada, fría).
Días sin pronóstico (más allá del horizonte): persistencia de la media de ET0 de los últimos 7 días; el plan se recalcula en cada refresco, así que el error no se acumula.

### 6.4 Pérdida diaria

```
ET_contenedor = ET0 × kc_perfil × kc_etapa × f_tamaño × f_material × f_entorno × f_estación
f_entorno     = interior: 0.34 × f_luz   |  exterior: f_exposición
f_estación    = 1 si Tmedia ≥ 18 °C; interpola linealmente hasta dormant_factor si Tmedia ≤ 8 °C
```

La estación se deriva de la **temperatura** (no del mes) para funcionar igual en ambos hemisferios.

### 6.5 Capacidad del sustrato

```
profundidad_mm = (alto_maceta_cm − 1.5) × 10         # 1.5 cm de borde libre
TAW = profundidad_mm × AWC_sustrato × (0.8 si tamaño = grande else 1)
RAW = TAW × min(p_perfil × p_etapa, 0.95)
```

### 6.6 Tablas de parámetros (valores iniciales)

**Perfiles** (`packages/catalog/profiles.json`):

| Perfil | kc | p | min_días | max_días | dormant_factor | fill_eff | tol. antes | tol. después | Sesgo seguro | Estilo |
|---|---|---|---|---|---|---|---|---|---|---|
| succulent_rosette (Echeveria, Graptopetalum…) | 0.33 | 0.80 | 5 | 28 | 0.55 | 1.2 | 1 | 3 | más tarde | empapar y drenar |
| succulent_shade (Haworthia, Gasteria…) | 0.30 | 0.75 | 7 | 28 | 0.70 | 1.2 | 1 | 3 | más tarde | empapar y drenar |
| cactus | 0.17 | 0.85 | 7 | 45 | 0.40 | 1.2 | 2 | 7 | más tarde | empapar y drenar |
| tropical_foliage (Pothos, Monstera…) | 0.70 | 0.40 | 3 | 14 | 0.70 | 1.1 | 1 | 2 | más temprano | humedad moderada |
| fern_moist | 0.90 | 0.20 | 2 | 7 | 0.80 | 1.0 | 1 | 0 | más temprano | húmeda constante |

`tol. antes/después` y `Sesgo seguro` solo se usan en la rutina de riego (6.13).

Perfiles adicionales se agregan como datos (ej.: `succulent_trailing`, `herb_mediterranean`, `orchid`, `bulb_dormant`, `carnivorous`) con su propia validación y revisión.

**Modificadores:**

| Variable | Valores |
|---|---|
| AWC sustrato | cactus_mix 0.12 · standard_mix 0.22 |
| f_material | plastic 1.00 · terracotta 1.30 · glazed 0.95 · concrete 1.15 |
| f_luz interior | low 0.55 · medium 0.80 · bright 1.00 · direct 1.15 |
| f_exposición exterior | shade 0.70 · part_sun 0.90 · full_sun 1.00 |
| f_tamaño | small 0.75 · balanced 1.00 · large 1.30 |
| Etapa (kc×, p×) | seedling (0.80, 0.60) · young (0.90, 0.85) · mature (1.00, 1.00) |
| Lluvia efectiva (exterior con exposición) | 60 % de los mm caídos |

Presets de maceta (Ø × alto en cm): XS 5×5 · S 8×7 · M 10×9 · M+ 12×11 · L 15×14 · XL 20×18 · XXL 25×22.

### 6.7 Dosis y medidas caseras

```
dosis_mm = clamp(D_al_regar, 0.6·RAW, TAW)
área_cm² = π·(Ø/2)²
volumen_ml = dosis_mm × área_cm² × 0.1 × fill_eff        (fill_eff = 0.6 si estilo "sorbos")
sin drenaje: volumen × 0.5 ; mínimo absoluto 5 ml
```

**Elección de medida casera** (`friendly(ml)`): entre las unidades del locale, elige la de **menor costo de lectura** que reproduce el volumen con error ≤ 12 %.
Costo = unidades enteras + 1 si hay "½" + 1.5 si hay otra fracción (¼, ⅓, ⅔, ¾). Las cucharas solo admiten enteros o ½. Pulverizaciones solo se consideran si el volumen es ≤ 12 ml.

| Unidad (clave) | ml por defecto | Máx. mostrado | Nombre es-419 | en-US | pt-BR |
|---|---|---|---|---|---|
| spray_push | 1 | 12 | pulverización | spray | borrifada |
| teaspoon | 5 | 6 | cucharadita | teaspoon | colher de chá |
| tablespoon | 15 | 6 | cucharada | tablespoon | colher de sopa |
| espresso_cup | 60 | 4 | tacita de café | espresso cup | xícara de café |
| glass | 200 | 3 | vaso | glass | copo |
| cup | 240 | 4 | taza | cup | xícara |

- Los ml por defecto son aproximados y **calibrables por el usuario** (REQ-SET-03): "mi vaso/taza/pulverizador". Para el pulverizador: "haz 10 pulverizaciones sobre una cucharada y elige cuánto juntó". Los valores calibrados sobrescriben los de la tabla.
- Siempre mostrar ml junto a la medida: `≈ 150 ml (¾ de vaso)`. En imperial: fl oz + taza.
- Plantas muy pequeñas/plántulas con ≤ 12 ml: estilo "sorbos", mostrar pulverizaciones o cucharaditas.

### 6.8 Feedback y calibración por planta

Al registrar un riego (o responder una notificación), el usuario puede decir cómo estaba el suelo. Con la fracción que el modelo predecía (`D/RAW`) y la observada (`wet 0.25 · moist 0.60 · dry 1.00 · very_dry 1.30`):

```
ratio = clamp(observada / max(predicha, 0.05), 0.5, 2.0)
calibración_nueva = clamp(calibración × ratio^0.5, 0.5, 2.0)
```

- Más de 3 feedbacks seguidos en el mismo sentido: sugerir revisar maceta/luz/sustrato ("¿esta planta recibe más sol del que indicaste?").
- La calibración se muestra en lenguaje simple ("Esta planta se seca más lento de lo esperado") y puede reiniciarse.

### 6.9 Plan, estabilidad y motivos

- El plan se recalcula cuando: (a) hay nuevo clima (> 6 h), (b) se registra un evento, (c) se edita la planta, (d) cambia el día.
- **Histéresis**: si la nueva fecha difiere ≤ 1 día de la anterior y la notificación está a más de 24 h, se conserva la anterior (evita que el calendario "baile").
- Códigos de motivo (traducibles): `HOT_WEEK`, `COLD_WEEK`, `RAIN_DELAY`, `DORMANT_SEASON`, `TERRACOTTA_DRIES_FAST`, `CALIBRATED_SLOWER`, `CALIBRATED_FASTER`, `MIN_INTERVAL`, `CHECK_SOIL_FIRST`, `NO_DRAINAGE_REDUCED`, `GENERIC_PROFILE`, `ROUTINE_SHIFT`.
- Si `última_riego` es anterior a `max_días` del perfil: estado `OVERDUE_UNKNOWN` → `CHECK` hoy (nunca regar "a ciegas").

### 6.10 Referencia ejecutable y casos dorados

`reference/watering_reference.py` implementa 6.2–6.8. Fixtures para el puerto a TypeScript:

```bash
python3 -I reference/watering_reference.py --dump-fixtures packages/engine/test/fixtures/golden.json
```

El JSON incluye las secciones `cases`, `friendly`, `calibration`, `routine`, `reserve` y `round`.

El clima de los casos es una Santiago de Chile idealizada (lat −33.45; Tmedia anual 14.5 °C, amplitud 7 °C; rango diurno 9.5–15.5 °C). Inicio verano = día 15, invierno = día 196.

| Caso | Intervalo (días) | Dosis (ml) | Tipo |
|---|---|---|---|
| Echeveria Ø10 terracota, interior luz alta, **verano** | 8 | 68 | WATER |
| Echeveria Ø10 terracota, interior luz alta, **invierno** | 28 | 41 | CHECK |
| Echeveria Ø10 plástico, interior luz media, verano | 13 | 68 | WATER |
| Haworthia Ø8 plástico, interior luz media, verano | 10 | 31 | WATER |
| Cactus Ø12 terracota, exterior pleno sol, verano | 8 | 149 | WATER |
| Cactus Ø12 terracota, exterior pleno sol, invierno (sin lluvia) | 45 | 93 | WATER |
| Pothos Ø15 plástico, interior luz media, verano | 10 | 230 | WATER |
| Pothos Ø15 plástico, interior luz media, invierno | 14 | 128 | CHECK |
| Helecho Ø14 esmaltada, interior luz media, verano | 4 | 90 | WATER |
| Plántula Echeveria Ø5, interior luz alta, "sorbos", verano | 5 | 5 | WATER |

Escenarios adicionales de la referencia: ola de calor +8 °C acorta 13 → 11 días; 12 mm de lluvia el día 3 alarga un cactus exterior 8 → 10 días; con feedback "aún húmeda" repetido la calibración baja 1.00 → 0.77 → 0.60 → 0.50 y el intervalo sube 13 → 17 → 23 → 27 días.

**Casos dorados de rutina** (última riega en domingo; días de rutina: domingo y miércoles salvo que se indique; mismo clima):

| Caso | Día base → día con rutina | Dosis (ml) | Tipo |
|---|---|---|---|
| Echeveria Ø10 plástico, interior luz media | 13 → **14** (+1, domingo) | 73 | WATER |
| Pothos Ø15 plástico, interior luz media | 10 → 10 (ya cae en miércoles) | 230 | WATER |
| Helecho Ø14 esmaltada, interior luz media | 4 → **3** (−1, miércoles) | 67 | WATER |
| Cactus Ø12 terracota, exterior pleno sol, rutina solo sábado | 8 → **13** (+5, dentro de su tolerancia de +7) | 155 | WATER |
| Helecho Ø14, rutina solo sábado | 4 → 4 (ningún sábado cabe en su margen: no se mueve) | 90 | WATER |

Resumen de ronda: `[68, 230, 90] ml` → 3 plantas, 388 ml, 3 min; `[]` → 0; `[68]×10` → 10 plantas, 680 ml, 6 min.

### 6.11 Estrategia de tests del motor (obligatoria)

1. **Dorados**: el puerto TS reproduce la referencia: intervalo exacto, `depletion` ±0.01 mm, ml ±1, mismo `reminder`.
2. **Sanidad hortícola** (independientes de la implementación; fallan si los parámetros se desvían de lo razonable):

| Caso | Rango aceptable |
|---|---|
| Echeveria plástico, interior, luz media, verano | 10–14 días |
| Echeveria terracota, interior, luz alta, verano | 6–10 días |
| Echeveria interior, invierno | ≥ 21 días |
| Haworthia Ø8 interior, verano | 8–14 días |
| Pothos Ø15 interior, verano | 7–10 días; invierno 10–14 |
| Helecho interior, verano | 3–5 días |
| Cactus exterior pleno sol, verano | 7–10 días |
| Dosis Pothos Ø15 | 150–300 ml |

3. **Propiedades** (property-based con `fast-check`; ya verificadas sobre la referencia con 3000 plantas aleatorias): intervalo ∈ [min, max]; más temperatura/ET0 ⇒ el intervalo no aumenta; mayor altura de maceta ⇒ el intervalo no disminuye; mayor diámetro ⇒ la dosis no disminuye; terracota ⇒ intervalo ≤ plástico; la lluvia no cambia nada en interiores; dosis ≤ `TAW × área × 0.1 × fill_eff` (con el mínimo de 5 ml); calibración siempre ∈ [0.5, 2.0]; sin drenaje ⇒ dosis ≤ la mitad (salvo el mínimo de 5 ml); mismo input ⇒ mismo output. **Rutina** (verificada en la referencia con 4000 plantas, días y rutinas aleatorios): el desplazamiento nunca excede `[−tol_antes, +tol_después]`; el día resultante cae en la rutina o el desplazamiento es 0; el resultado queda dentro de `[min_días, max_días]`; rutina vacía ⇒ plan idéntico al base; el día base (`interval_raw_days`) nunca depende de la rutina.
4. **Unidades**: `friendly()` nunca devuelve error > 12 % (calculado sobre el volumen exacto de la medida, no sobre el valor redondeado que se muestra); nunca "⅓ cucharada"; para todo volumen entre 5 y 600 ml existe una medida válida (si algún día no existiera, mostrar solo ml); casos de la referencia.
5. Cobertura del paquete `engine` ≥ 95 % de líneas y ramas.

### 6.12 Límites y avisos

- Es una **guía**, no una garantía: mostrar texto breve en Ajustes y en la primera planta ("Revisa siempre el suelo con el dedo si dudas").
- Plantas fuera de catálogo usan perfil genérico y lo declaran.
- Parámetros pendientes de revisión de un horticultor/viverista antes del lanzamiento (7.4).

### 6.13 Rutina de riego, ronda del día y reserva de agua (para quien tiene poco tiempo)

**Rutina (REQ-WAT-08).** La usuaria elige días de la semana (lunes=0 … domingo=6). Dado el día base `n` (días desde el último riego):

```
lo = max(min_días, n − tol_antes);   hi = min(n + tol_después, max_días)
candidatos = { k ∈ [lo, hi] : (díaSemana(últimoRiego) + k) mod 7 ∈ rutina }
si no hay candidatos → k = n (sin cambios)
si hay → k = el de menor |k − n|; en empate, el lado seguro del perfil (más tarde en suculentas y cactus, más temprano en follaje y helechos)
```

- La **dosis y el tipo** (`WATER`/`CHECK`) se recalculan con el agotamiento del día `k`, no del `n`: el plan siempre describe el día real.
- El plan guarda `interval_raw_days` (sin rutina) y `shift_days`; el motivo `ROUTINE_SHIFT` se muestra solo si `shift_days ≠ 0`.
- Plantas con tolerancia 0 hacia un lado (helecho: después = 0) nunca se retrasan por la rutina.
- Si el plan está en el tope (`max_días`) y sería `CHECK`, solo se permiten desplazamientos hacia antes.
- La rutina **nunca** reemplaza el criterio hortícola: es una preferencia dentro de márgenes seguros. Si no hay día posible, la notificación llega el día base.

**Ronda del día (REQ-WAT-09).** `ronda(volúmenes) = { plantas: N, total_ml: Σ, minutos: ceil((60 + 30·N) / 60) }` (60 s de preparación + 30 s por planta; 0 si N = 0). La UI muestra el total también en medida casera ("≈ 2 vasos").

**Reserva de agua (maceta-medidor).** `reserva = clamp(1 − D/RAW, 0, 1)`; 1 = recién regada, 0 = toca regar. La UI usa palabras (alta > 0.66, media 0.33–0.66, baja < 0.33), nunca porcentajes: es una estimación, no una medición.

Casos dorados en 6.10 (secciones `routine`, `round`, `reserve` del JSON).

---

## 7. Catálogo de especies (`packages/catalog`)

### 7.1 Esquema

```jsonc
// species/echeveria-elegans.json
{
  "id": "echeveria_elegans",
  "scientific_name": "Echeveria elegans",          // nombre aceptado (normalizar con POWO/GBIF)
  "synonyms": ["Echeveria albicans"],
  "genus": "Echeveria", "family": "Crassulaceae",
  "growth_form": "succulent_rosette",
  "profile_id": "succulent_rosette",
  "overrides": { "max_days": 24 },                  // opcional; solo claves de perfil
  "common_names": { "es": ["Rosa de alabastro"], "en": ["Mexican snowball"], "pt": ["Echeveria"] },
  "light_pref": "bright",
  "review_status": "draft",                         // draft | reviewed
  "reviewed_by": null, "updated_at": "2026-12-11"
}
```

- Validador (`pnpm --filter catalog validate`): esquema `zod`, ids únicos, `profile_id` existente, nombres comunes ≥ 1 en `en`, sin duplicados de sinónimos.
- Resolución en la app: especie exacta → género (perfil dominante del género) → familia → `growth_form` elegido por el usuario → perfil genérico. Cada nivel de fallback agrega el motivo `GENERIC_PROFILE`.

### 7.2 Semilla v1

≥ 80 especies en M1 (≥ 50 suculentas/cactus: Echeveria, Sedum, Haworthia, Aloe, Crassula, Graptopetalum, Kalanchoe, Sempervivum, Lithops, Opuntia, Echinopsis, Mammillaria…), ampliando a ~300 antes del lanzamiento (incluye follaje común: Pothos, Monstera, Sansevieria, Ficus, helechos, hierbas).

### 7.3 Contenido y licencias

- Texto de cuidado, descripciones y parámetros: **redacción propia**; no copiar de otras apps ni de sitios con copyright.
- Imágenes de referencia: solo CC0/CC-BY (p. ej. Wikimedia Commons) con atribución en pantalla "Créditos", o las fotos del propio usuario. Registrar autor y licencia en `credits.json`.
- Las imágenes devueltas por proveedores de identificación se muestran solo mientras la licencia lo permita; no se almacenan en el catálogo.

### 7.4 Proceso de curación

1. Borrador asistido (LLM) con parámetros por perfil y notas de fuente.
2. Revisión humana por horticultor/viverista (estado `reviewed`, nombre del revisor).
3. Las fichas `draft` muestran "perfil estimado" en la UI.
4. Antes del lanzamiento: ≥ 80 % de las 100 especies más frecuentes en `reviewed`.
5. Telemetría de feedback (sección 15) priorizando qué perfiles recalibrar.

---

## 8. Identificación por foto

### 8.1 Flujo

```
foto → reducir/limpiar EXIF → POST /v1/identify → [Pl@ntNet]
        ├─ score_top1 ≥ T_alta (p. ej. 0.60) y especie en catálogo → devolver
        └─ si no → [Plant.id] → fusionar candidatos (por nombre científico normalizado) → devolver
```

- Umbrales `T_alta`, `T_baja` y la regla de respaldo **se fijan con datos** en M3 (benchmark) y viven en `/v1/config`.
- Pl@ntNet se entrena principalmente con flora silvestre y puede rendir peor con cultivares ornamentales; Plant.id cubre ese hueco a mayor costo. Verificar los parámetros de cada API en su documentación vigente antes de implementar.

### 8.2 Benchmark obligatorio (M3)

- ≥ 200 fotos etiquetadas de plantas de interior/suculentas comunes, con variedad de luz, ángulo y calidad.
- Métricas por proveedor: top-1, top-3, tasa de "especie en catálogo", latencia p50/p95, costo por 1000.
- Salida: `docs/benchmarks/id-providers.md` con la tabla y la regla de enrutamiento elegida.

### 8.3 Costos y cuotas

- Pl@ntNet: gratis hasta 500 identificaciones/día para uso comercial (exige cuenta y atribución); sobre ese volumen requiere contrato Pro (precio publicado ≈ €1000/año por 200 000 identificaciones).
- Plant.id: ≈ €0.05 por crédito (menos con volumen); 1 crédito por identificación.
- El servidor lleva un contador diario por proveedor y un **interruptor de corte** (`kill_switch.fallback`, `kill_switch.identify`) configurable sin publicar versión.

---

## 9. Clima

### 9.1 Contrato interno

```ts
interface WeatherProvider {
  getDaily(cell: { lat: number; lon: number }, opts: { pastDays: number; forecastDays: number }):
    Promise<{ days: DayWeather[]; fetchedAt: string; attribution: string }>;
}
```

### 9.2 Implementaciones

- `OpenMeteoProvider` (por defecto, **plan comercial**): variables diarias `temperature_2m_max`, `temperature_2m_min`, `precipitation_sum`, `et0_fao_evapotranspiration`; `past_days` para reconstruir desde el último riego (máx. según documentación vigente); `forecast_days` 7–16. Clave solo en el servidor. Atribución CC BY 4.0 visible en "Acerca de".
- `WeatherKitProvider` (opcional): REST con JWT desde el servidor; no entrega histórico ni ET0 (se usa Hargreaves y persistencia). Incluye 500 000 llamadas/mes con el Apple Developer Program; requiere atribución de Apple Weather.
- `ClimatologyProvider` (offline): normales por `climate_zone` × mes.

### 9.3 Caché y privacidad

- Celdas de 0.1° (~11 km): `cell_key = round(lat,1)+","+round(lon,1)`. TTL 6 h en KV. El costo depende del número de celdas, no de usuarios.
- La app **solo envía coordenadas redondeadas** (nunca la posición exacta ni identificadores).
- Sin conexión: usar último clima en caché (marcar "clima de hace N h"); si no hay, climatología. El plan sigue funcionando.

---

## 10. Notificaciones

- Solo **locales** (`expo-notifications`). Android 13+: pedir `POST_NOTIFICATIONS` en contexto; iOS: autorización explicada antes del prompt del sistema.
- **iOS limita a 64 notificaciones locales pendientes** → diseño por **resumen diario**: máx. 1 notificación por día a la hora elegida: "Hoy toca regar: Echeveria, Pothos y 2 más".
- Programar los próximos 14 días a partir del plan actual; reprogramar al abrir la app, tras cada evento, al refrescar clima y en tarea en segundo plano (mejor esfuerzo).
- Acciones de la notificación (categoría): "Regada ✓", "Aún húmeda (+2 días)", "Posponer 1 día". En M2 abren un sheet rápido en la app; el manejo en segundo plano es mejora posterior.
- Notificaciones `CHECK` usan texto distinto ("Revisa el suelo de…").
- Respetar modo vacaciones y permisos revocados (mostrar aviso en Hoy si están desactivadas).
- **Horario de descanso** configurable (por defecto 22:00–08:00): nada se notifica dentro de él. Con rutina activa, la notificación se envía **solo en días de rutina** (y en el día exacto si una planta no admite desplazamiento).
- Texto de la notificación: título "Ronda de hoy", cuerpo "3 plantas · ≈ 390 ml". Tono sin culpa (sección 19.9).

---

## 11. Internacionalización

- Idiomas v1: `es` (base es-419 con variantes regionales para nombres de medidas), `en`, `pt-BR`. Siguientes: `fr`, `de`, `it`.
- Estructura: `apps/mobile/src/i18n/locales/{es,en,pt-BR}/{common,plants,watering,paywall,settings}.json`. Claves jerárquicas en inglés (`watering.reason.HOT_WEEK`), nunca el texto como clave.
- Plurales/fechas/números con `Intl` e ICU; sin concatenar frases.
- Nombres de especies y medidas por locale desde `packages/catalog` y `packages/shared/units`.
- Herramientas: script `pnpm i18n:check` que falla si falta una clave en algún idioma o sobra una sin uso; pseudo-localización en dev.
- Textos de tienda (título, subtítulo, descripción, capturas) por idioma en `docs/store/`.
- El lema de la marca es la clave `brand.tagline` en `common.json` de cada idioma (es «Tu rutina verde», en «Your green routine», pt-BR «Sua rotina verde»). Se muestra en el idioma del dispositivo; si el idioma no tiene traducción, cae a inglés. El **nombre** no se traduce y sale de `packages/shared/brand.ts` (`APP_NAME`).
- Preparar RTL en layout (usar `start/end`, no `left/right`) aunque no se lance árabe/hebreo en v1.

---

## 12. Monetización técnica

### 12.1 Niveles (valores remotos en `/v1/config`)

| | Gratis | Pro (USD 4.90, pago único) |
|---|---|---|
| Plantas | 3 | Ilimitadas |
| Identificaciones | 3 en total | 25 incluidas de por vida; después, paquetes opcionales (consumible, puede salir en v1.1) |
| Motor de riego, recordatorios, clima | Sí | Sí |
| Calendario 30 días | Sí | Sí |
| Rutina de riego, ronda del día, espacios | Sí | Sí |
| Fotos/seguimiento, widgets, respaldo | No | Sí |

Los números son un punto de partida y se ajustan por config sin publicar versión. Si el benchmark de M3 muestra que Pl@ntNet resuelve la mayoría de los casos (costo ≈ €0.005 por identificación), se puede subir el cupo incluido. No se ofrece cupo mensual recurrente: un pago único no puede financiar un costo que se repite sin límite.

### 12.2 Implementación

- `Entitlements` abstrae la compra: `isPro()`, `purchase()`, `restore()`. RevenueCat como proveedor; un producto **no consumible** `pro_lifetime` (nombre distinto de cualquier suscripción base) y un `entitlement` "pro".
- Android: usar versión del SDK que soporte no consumibles.
- Cuotas de identificación en el **servidor**, ligadas a `install_id` anónimo + atestación (App Attest en iOS, Play Integrity en Android) + estado Pro verificado por webhook de RevenueCat. Sin cuenta de usuario.
- El estado Pro se cachea en el dispositivo (`entitlement_cache`) y se revalida en segundo plano; sin red, la app respeta el último estado conocido.
- Paywall: breve, un solo precio, "pago único, sin suscripción", restaurar visible, nunca bloquea datos existentes.
- Códigos de oferta/promocionales para canal viveros (REQ-PAY-04).

---

## 13. API del backend (`apps/api`)

Todas las respuestas JSON, validadas con `zod` compartido; versión en la ruta (`/v1`).

| Método y ruta | Entrada | Salida |
|---|---|---|
| `POST /v1/identify` | multipart: `image` (≤ 1.5 MB), `lang`; cabeceras `X-Install-Id`, `X-Attest` | `{ candidates:[{scientific_name, score, common_names, catalog_species_id?}], provider, quota:{remaining, resets_at} }` |
| `GET /v1/weather` | `lat`, `lon` (0.1°), `past_days`, `forecast_days` | `{ cell, fetched_at, attribution, days:[{date,tmin,tmax,rain_mm,et0_mm?}] }` |
| `GET /v1/config` | — | `{ tiers, quotas, thresholds, kill_switch, min_app_version }` |
| `POST /v1/webhooks/revenuecat` | evento firmado | 200 (actualiza `entitlements` en D1) |

- Rate limit por IP e `install_id`; tamaño máximo de imagen; tipos MIME permitidos; timeouts con reintento único.
- Las imágenes **no se guardan**: se reenvían al proveedor y se descartan; los logs no incluyen imágenes ni coordenadas exactas.
- Errores tipados: `QUOTA_EXCEEDED`, `ATTEST_FAILED`, `PROVIDER_UNAVAILABLE`, `IMAGE_INVALID`. La app degrada a búsqueda manual.
- Secretos (Pl@ntNet, Plant.id, Open-Meteo, RevenueCat) solo en variables del Worker; jamás en el repositorio ni en la app.

---

## 14. Privacidad, seguridad y legal

- Minimización: sin cuentas; ubicación redondeada; fotos de seguimiento solo en el dispositivo; foto de identificación enviada sin EXIF y sin almacenarse en nuestro servidor.
- Etiquetas de privacidad (App Store) y Data Safety (Google Play) coherentes con lo anterior; incluir `PrivacyInfo.xcprivacy`.
- Cumplimiento a revisar con asesoría legal: GDPR/UK-GDPR, CCPA, política de privacidad y términos en los 3 idiomas. Chile: la Ley 21.719 se publicó el 13-dic-2024 y su entrada en vigencia se aplazó al **15-oct-2027** mediante la Ley 21.855 (23-nov-2026) según Garrigues; verificar la fecha vigente antes del lanzamiento.
- Atribuciones obligatorias en "Acerca de": Open-Meteo (CC BY 4.0), Pl@ntNet (frase indicada en sus términos para uso gratuito), Apple Weather si se usa WeatherKit, créditos de imágenes.
- Descargo: la app orienta cuidados; no sustituye el criterio del usuario ni asesoría profesional; no es diagnóstico de enfermedades.
- Seguridad: HTTPS solamente, validación de entrada con `zod`, sin secretos en el cliente, dependencias auditadas (`pnpm audit` en CI), permisos mínimos (cámara, notificaciones, ubicación aproximada).

---

## 15. Calidad, analítica y operación

### 15.1 Pruebas
- Motor: sección 6.11. UI: pruebas de componentes de flujos críticos (alta de planta, registrar riego, paywall). E2E con Maestro: onboarding → alta manual → riego → calendario (iOS y Android).
- Accesibilidad revisada con VoiceOver/TalkBack en M6.
- Pruebas manuales de notificaciones en dispositivo real (cambio de zona horaria, cambio de hora, reinicio).

### 15.2 Analítica (opt-in, propia, sin identificadores publicitarios)
Eventos: `onboarding_completed`, `plant_added{method}`, `id_requested{provider,score_bucket}`, `id_confirmed{rank}`, `watering_logged{source}`, `feedback_given{type}`, `plan_shift{reason}`, `paywall_viewed`, `purchase_completed`, `restore_completed`, `notification_action{action}`.
KPIs: retención D1/D7/D30; % de plantas con ≥ 2 riegos registrados; conversión gratis→Pro; tasa de aceptación del top-1; proporción de feedback "aún húmeda" por perfil (señal de calibración); crash-free ≥ 99.5 %.

### 15.3 Operación
- Panel mínimo (consulta a D1): identificaciones/día por proveedor, costo estimado, cuotas agotadas, errores.
- Alertas: consumo de Pl@ntNet > 80 % del límite diario, fallos de proveedor > 5 %, costo de respaldo > umbral.

---

## 16. Lanzamiento

Checklist (cada punto con responsable y fecha en el issue de M6):
- [ ] Apple Developer Program; Small Business Program aprobado; Paid Applications Agreement; precio y puntos de precio verificados (D-04).
- [ ] Google Play Console; programa de tarifa de servicio reducida; verificar el requisito vigente de **pruebas cerradas** para cuentas personales nuevas antes de publicar en producción.
- [ ] Producto no consumible `pro_lifetime` creado en ambas tiendas y probado en sandbox.
- [ ] Fichas de tienda ES/EN/PT: título, subtítulo, descripción, palabras clave, 6–8 capturas por idioma, ícono, clasificación de edad.
- [ ] Etiquetas de privacidad / Data Safety / política de privacidad publicada.
- [ ] Contrato Pl@ntNet y claves de producción; atribuciones en la app.
- [ ] Open-Meteo plan comercial activo.
- [ ] Beta cerrada con ≥ 20 usuarios reales durante ≥ 2 semanas; feedback de riego revisado; perfiles recalibrados.
- [ ] Revisión hortícola de las 100 especies más frecuentes (7.4).
- [ ] Nombre **Sedum** (D-15): reservarlo en App Store Connect y Play Console, asegurar dominio y cuentas en redes, y búsqueda de marcas (INAPI en Chile y los países de lanzamiento) con revisión de un abogado de marcas. Es un término botánico genérico: confirmar que se pueda registrar para apps y software.
- [ ] Identificadores permanentes: *bundle identifier* (iOS) y *applicationId* (Android) en notación de dominio inverso. **No se pueden cambiar tras publicar**; fijarlos solo cuando el dominio esté asegurado y registrarlos en `docs/adr/0001-stack.md`.
- [ ] Ficha de tienda con el subtítulo localizado (19.11) y palabras clave de riego/plantas/suculentas en el campo de palabras clave (iOS) y en la descripción corta (Play).
- [ ] Ícono con todas sus variantes (iOS claro/oscuro/teñido, Android adaptable y monocromo) y capturas editoriales ES/EN/PT.
- [ ] Segunda prueba de usabilidad (REQ-UX-11) y revisión de tono de todos los textos.

---

## 17. Roadmap posterior

1. **v1.1**: fotos/seguimiento, widgets, exportar riegos al calendario del sistema.
2. **v1.2**: fertilización, trasplante y poda como recordatorios; diagnóstico de problemas (consumible).
3. **v1.3**: identificación en el dispositivo (modelo Core ML/TFLite) para bajar costos; más idiomas.
4. **v2**: sincronización multi-dispositivo y respaldo en la nube (suscripción opcional baja, porque tiene costo recurrente); plan "familia".
5. **B2B**: tarjetas QR de cuidado para viveros (abre la app con la especie precargada), API del catálogo/motor para tiendas y macetas inteligentes.

---

## 18. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Recomendaciones de riego erróneas (planta muere) | Reseñas negativas | Conservador por diseño (`CHECK`), feedback de 1 toque, revisión hortícola, avisos de perfil estimado |
| Costo de identificación se dispara | Margen negativo | Cuotas en servidor, kill switch, Pl@ntNet primero, benchmark, modelo local futuro |
| Baja precisión de ID en cultivares de suculentas | Frustración | Mostrar 3 candidatos + búsqueda manual; benchmark M3; Plant.id de respaldo |
| Conversión baja del pago único | Ingresos | Freemium con prueba real del motor; códigos para viveros; ajustar límites vía config |
| Límite de 64 notificaciones en iOS | Recordatorios perdidos | Resumen diario, ventana de 14 días, reprogramación frecuente |
| Dependencia de un proveedor de clima | Caída o cambio de precio | Interfaz `WeatherProvider`, climatología offline, adaptador alternativo |
| Cumplimiento de datos | Multas/rechazo en tiendas | Minimización, sin cuentas, revisión legal, etiquetas coherentes |
| Parámetros hortícolas imprecisos | Planes poco útiles | Calibración por planta, tests de sanidad, recalibrar perfiles con telemetría |
| Diseño demasiado nicho aleja a otros usuarios | Menor alcance | Lenguaje neutro, calidez y sobriedad en vez de clichés, pruebas con perfiles distintos |
| Piezas nativas recientes (NativeTabs, widgets Android, glass) con cambios o fallos | Retrasos o bugs de plataforma | Fallbacks documentados, versión de SDK fijada por hito, probar en dispositivos reales antes de cada release |
| El nombre «Sedum» es un término botánico genérico | Marca difícil de registrar o de proteger; nombre ya tomado en las tiendas; la ficha no dice «riego» ni «plantas» y se descubre menos | Verificar disponibilidad y marcas antes de M6 (checklist 16); cargar las búsquedas con el campo de palabras clave (iOS) y la descripción corta/larga (Play); identidad verbal propia (logotipo en Fraunces, ícono de roseta); plan B «Sedum: Riego de Plantas» (D-15) |

---

## 19. Diseño y experiencia (UX/UI)

> Objetivo: una app **elegante, calmada y rapidísima de usar**, que se sienta como un objeto bonito del hogar y no como una herramienta de jardinería. Todo valor visual de esta sección vive en `packages/shared/theme/tokens.ts` (fuente única).

### 19.1 Público y principios

**Público principal (D-12):** profesionales con poco tiempo que aman sus plantas y suculentas y cuidan la estética de su casa. Quieren sentir calma y orgullo, no culpa ni tareas. Es el público de **marketing y de diseño**; la app es usable y agradable para cualquier persona: el lenguaje es neutro en género (en español y portugués evitar formas marcadas: "Te damos la bienvenida", "Listo", "Todo al día") y la feminidad del producto se logra con **calidez, suavidad y cuidado tipográfico**, no con rosados ni emojis.

Principios:
1. **Calma botánica**: espacio en blanco generoso, pocos elementos por pantalla, una acción principal.
2. **Sobriedad elegante** ("lujo silencioso"): paleta natural desaturada, titulares en serif, fotografía de la propia planta como protagonista, esquinas suaves, nada estridente ni gamificado.
3. **Diez segundos al día**: lo importante se ve al abrir; registrar un riego ≤ 2 toques; "Regar todas" en 1.
4. **Sin culpa**: ni rachas, ni "atrasada", ni plantas que "mueren" en pantalla.
5. **Confianza**: siempre una línea con el porqué de cada recomendación y la dosis clara.
6. **Detalle artesanal**: microinteracciones suaves (gota, maceta-medidor) e ilustración botánica original.

### 19.2 Lo que hace la app por quien tiene poco tiempo

| Necesidad | Solución (referencia) |
|---|---|
| "No quiero pensar en cada planta" | Plan automático por clima, maceta y planta (6) |
| "Riego por tandas, no a diario" | **Rutina de días preferidos** dentro de tolerancias seguras (REQ-WAT-08, 6.13) |
| "¿Cuánto me va a tomar?" | **Ronda del día**: N plantas · ml · minutos (REQ-WAT-09) |
| "Solo quiero marcar que ya regué" | **Regar todas** en 1 toque; feedback opcional después |
| "No sé medir ni quiero hacerlo" | Dosis en medidas caseras con calibración propia (6.7) |
| "No quiero configurar 10 cosas" | **Alta rápida** con defaults inteligentes + "Afina el cuidado" (REQ-ONB-02) |
| "Me voy de viaje" | Modo vacaciones + **plan para quien riega por ti** (REQ-PLANT-05, REQ-WAT-10) |
| "No quiero más ruido" | Una notificación al día, días de rutina, horario de descanso (10) |
| "Quiero verla bien" | Fotos protagonistas, tarjeta compartible, widget (v1.1) |

Tiempos objetivo: abrir → registrar un riego ≤ 10 s; alta de planta ≤ 30 s; una ronda de 10 plantas ≈ 6 min.

### 19.3 Color (tokens) — contraste verificado

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `bg` "Lino" | `#F7F4EE` | `#131713` | Fondo de pantalla |
| `surface` "Marfil" | `#FFFFFF` | `#1C221E` | Tarjetas |
| `surface2` "Arena" | `#EFE9DF` | `#252C27` | Chips, fondos secundarios |
| `ink` "Carbón cálido" | `#2A2A26` | `#ECE9E1` | Texto principal |
| `inkMuted` "Piedra" | `#5F5E56` | `#B5B3AA` | Texto secundario |
| `primary` "Salvia" | `#3F5B49` | `#A9C7B0` | Acción principal, selección |
| `primaryOn` | `#FFFFFF` | `#12201A` | Texto sobre `primary` |
| `primarySoft` "Salvia suave" | `#DCE5DB` | `#2B3A30` | Énfasis suave |
| `water` "Rocío" | `#2F6F82` | `#8CC4D4` | Riego, gotas, maceta-medidor |
| `clay` "Arcilla" | `#9A4B34` | `#E3A08A` | "Revisa el suelo" / atención |
| `ochre` "Ocre" | `#8A5F12` | `#E2B65C` | Avisos suaves ("Ya toca") |
| `rose` "Rosa seca" | `#9C3F3F` | `#E39A9A` | Errores |
| `hairline` | `ink` al 8 % | `ink` al 12 % | Bordes finos |

Contraste WCAG calculado el 2026-12-11 (mínimo exigido AA 4.5:1 en texto normal):

| Par | Claro | Oscuro |
|---|---|---|
| `ink` / `bg` | 13.12 | 14.93 |
| `inkMuted` / `bg` | 5.94 | 8.62 |
| `inkMuted` / `surface2` | 5.40 | 6.81 |
| `primaryOn` / `primary` | 7.49 | 9.21 |
| `primary` / `bg` | 6.82 | 9.90 |
| `primary` / `primarySoft` | 5.80 | 6.56 |
| `clay` / `bg` | 5.58 | 8.33 |
| `water` / `bg` | 5.15 | 9.45 |
| `ochre` / `bg` | 5.13 | 9.55 |
| `rose` / `bg` | 5.98 | 8.07 |

- Peor caso de todas las combinaciones texto (`ink`, `inkMuted`, `primary`, `water`, `clay`, `ochre`, `rose`) sobre fondos (`bg`, `surface`, `surface2`): **4.67:1 en claro** (`ochre` sobre `surface2`) y **6.37:1 en oscuro** (`rose` sobre `surface2`). Un primer valor de `clay` (`#A4533B`) fallaba sobre `surface2` (4.48) y se oscureció.
- `pnpm design:contrast` recalcula todos los pares texto/fondo declarados y **falla si alguno baja de 4.5:1** (3:1 para íconos y elementos grandes).
- El color **nunca es el único portador de significado**: `WATER` = gota + "Regar"; `CHECK` = ícono de dedo/ojo + "Revisa el suelo".
- Sin rosados saturados ni degradados llamativos; sin negro puro ni blanco puro en fondos.

### 19.4 Tipografía

- **Títulos**: Fraunces (serif variable, suave). **Interfaz y cuerpo**: DM Sans. Ambas con licencia abierta; **verificar la licencia (SIL OFL) al integrarlas y registrarlas en `credits.json`**. Subconjunto latino + latino extendido (acentos de es/pt). Fallback: fuentes del sistema.
- Fraunces solo a partir de 20 pt (no en texto pequeño). Números de dosis con cifras tabulares.
- Escala (tamaño/interlineado): Display 34/40 · Title 24/30 · Headline 18/24 · Body 16/24 · Callout 14/20 · Caption 12/16. Escala dinámica hasta 200 %.
- Carga con `expo-font` reteniendo el *splash* hasta que estén listas (máx. 1 s; si no, fallback sin saltos, REQ-NFR-09).

### 19.5 Forma, espacio y superficies

- Rejilla de 4 pt; márgenes laterales de 20 pt; separación entre tarjetas de 12–16 pt.
- Radios: tarjetas 24, botones en píldora, hojas modales 28, fotos 20.
- Superficies planas con línea fina (`hairline`); sombra muy suave solo en iOS (y 4, desenfoque 16, 6 % de `ink`); elevación tonal en Android.
- Zonas del pulgar: la acción principal (**Regar todas**, **Agregar planta**) vive en la mitad inferior.
- Áreas táctiles ≥ 44 pt (iOS) / 48 dp (Android).

### 19.6 Iconografía e ilustración

- Íconos de línea de 1.5 px con extremos redondeados; librería con licencia permisiva (p. ej. Phosphor, verificar licencia al integrar) más **glifos propios** por perfil: roseta, cactus, helecho, follaje tropical, colgante, hierba.
- Ilustración botánica de línea fina, **original** (sin banco de imágenes de licencia dudosa), para estados vacíos y onboarding.
- La **foto de la usuaria es la protagonista** de la ficha y de las tarjetas; si no hay foto, ilustración del perfil sobre `primarySoft`.

### 19.7 Movimiento y háptica

- Duración 180–320 ms, resortes suaves y sin rebote exagerado; transiciones compartidas de la foto entre lista y ficha.
- Microinteracciones firma: **gota** al registrar un riego (≤ 600 ms) y **maceta-medidor** (silueta de maceta cuyo nivel baja con la *reserva de agua*, 6.13; texto accesible "reserva alta/media/baja").
- "Reducir movimiento" sustituye todo por fundidos breves. Háptica ligera de éxito al registrar (desactivable).

### 19.8 Pantallas clave

```
HOY
┌───────────────────────────────┐
│ Buenos días                   │  ← saludo por hora (nombre opcional)
│ Hoy: 3 plantas · ≈ 390 ml     │  ← ronda: total y minutos
│ ≈ 3 min                       │
│ SALA                          │
│ [foto] Echeveria  ¾ vaso  ( ✓)│  ← medida casera + ml
│ [foto] Pothos     1 taza  ( ✓)│
│ BALCÓN                        │
│ [foto] Cactus     ¾ vaso  ( ✓)│
│ Próximos: mié 2 · sáb 1       │
│                               │
│   [ Regar todas ✓ ]           │  ← abajo, al alcance del pulgar
└───────────────────────────────┘
```

- **Planta**: foto grande; "Próximo riego: miércoles" + una línea de motivo; tarjeta de dosis (ilustración del vaso con nivel + "≈ 150 ml"); maceta-medidor; historial; fotos; tarjeta "Afina el cuidado".
- **Agregar planta**: cámara abierta al entrar → hasta 3 candidatos → tamaño de maceta con ilustraciones → "¿Cuándo la regaste?" (Hoy / Ayer / Hace unos días / No recuerdo) → espacio → listo.
- **Calendario**: mes limpio con gotas discretas; tocar un día muestra plantas y total.
- **Estado vacío de Hoy**: ilustración y "Hoy tus plantas descansan. Disfruta tu café."

### 19.9 Microcopy y tono (base es-419; en y pt-BR se localizan, no se traducen literal)

Cálido, breve, sin culpa, sin diminutivos infantiles ni exclamaciones en exceso; verbos de cuidado.

| Situación | Texto de ejemplo (es) |
|---|---|
| Nada que hacer hoy | "Hoy tus plantas descansan. Disfruta tu café." |
| Ronda del día | "Ronda de hoy: 3 plantas · ≈ 390 ml" |
| Notificación | "Ya toca: Echeveria, Pothos y 2 más." |
| `CHECK` | "Toca el suelo: si está seco hasta el primer nudillo, riega." |
| Feedback | "¿Cómo estaba el suelo?" → "Aún húmedo" · "Perfecto" · "Muy seco" |
| Planta con retraso | "Esta planta te estaba esperando. Un riego ligero y listo." |
| Rutina | "Movido al domingo para ajustarse a tu rutina." |
| Paywall | "Un solo pago, para siempre. Sin suscripción." |

Reglas: nunca "atrasada", "olvidaste" ni "tu planta morirá"; sin rachas, medallas ni rankings; emojis fuera de la interfaz funcional; textos revisados por una persona nativa de cada idioma antes del lanzamiento.

### 19.10 Accesibilidad con elegancia

- Contraste AA verificado por CI (19.3); estados con ícono + texto; escala de fuente hasta 200 %.
- Etiquetas para lector de pantalla con sentido completo: "Echeveria, regar hoy, 150 mililitros, tres cuartos de vaso".
- Orden de foco lógico; objetivos táctiles amplios; "Reducir movimiento" y "Reducir transparencia" respetados; modo oscuro ("noche de invernadero") con el mismo cuidado que el claro.

### 19.11 Marca y presencia en tiendas

- Ícono: una roseta de suculenta simplificada sobre `Salvia`/`Lino`, sin degradados pesados; variantes iOS (claro, oscuro, teñido; capas) y Android (adaptable + monocromo para íconos temáticos). *Splash* en `Lino`.
- Capturas editoriales por idioma (fondo lino, titulares en serif, fotos reales de plantas con licencia propia).
- **Nombre y lema (D-15):** el nombre es **Sedum** y no se traduce. El lema se muestra siempre en el idioma del usuario:

  | Idioma | Lema / subtítulo | Caracteres |
  |---|---|---|
  | es (es-419 y es-ES, mismo texto) | Tu rutina verde | 15 |
  | en | Your green routine | 18 |
  | pt-BR | Sua rotina verde | 16 |

- **App Store:** nombre «Sedum» (máx. 30) y subtítulo = lema del idioma de la ficha (máx. 30). Una ficha por cada variante regional que se publique.
- **Google Play:** título «Sedum» (máx. 30). Google Play no tiene subtítulo: el lema abre la **descripción corta** (máx. 80), seguido de la propuesta concreta, p. ej. es «Tu rutina verde: cuándo y cuánto regar, sin medir.» (el texto final se escribe y revisa en `docs/store/`).
- **Dentro de la app:** el lema aparece en la pantalla de bienvenida, en *Acerca de* y en las tarjetas para compartir, siempre desde `brand.tagline` (i18n). Nunca va escrito a mano en un componente ni en una imagen sin versión por idioma.
- **Descubrimiento:** ni «Sedum» ni el lema contienen «riego», «plantas» o «suculentas». Esas palabras van en el campo de palabras clave de App Store (100 caracteres, por idioma) y en la descripción corta y larga de Google Play. Si tras el lanzamiento las búsquedas orgánicas son débiles, activar el plan B de D-15 mediante ADR.
- **Verificación pendiente:** disponibilidad del nombre en ambas tiendas, dominio, marcas e identificadores permanentes (checklist 16, riesgo en sección 18).

### 19.12 Proceso de diseño y control de calidad

- Fuente única: `tokens.ts` → se exporta `docs/design/tokens.json` para Figma; no existen estilos fuera de los tokens (REQ-UX-01).
- `/dev/gallery` (REQ-UX-08) muestra todos los componentes en claro/oscuro, escala 100/150/200 % y es/en/pt.
- Revisión visual en cada PR con capturas en: iPhone pequeño, iPhone grande, Android de 360 dp y Android grande.
- Pruebas con ≥ 5 personas del público objetivo en M2 y M6 (REQ-UX-11): alta de planta ≤ 30 s, registrar riego ≤ 10 s, entender la dosis sin ayuda; se registra el resultado en `docs/design/usability-<fecha>.md`.

---

## 20. Fuentes verificadas (2026-12-11)

- Pl@ntNet API (precios, 500/día, atribución): https://my.plantnet.org/pricing · https://my.plantnet.org/terms_of_use
- Plant.id / Kindwise (créditos y precios): https://www.kindwise.com/pricing · https://www.kindwise.com/faq
- Open-Meteo (uso comercial, planes): https://open-meteo.com/en/terms · https://openmeteo.substack.com/p/api-subscriptions-for-commercial
- WeatherKit (500 000 llamadas/mes): https://developer.apple.com/weatherkit/get-started/
- Apple Small Business Program (15 %): https://developer.apple.com/app-store/small-business-program/
- Puntos de precio de Apple (900): https://developer.apple.com/news/?id=dbrszv62
- RevenueCat, compras no consumibles: https://www.revenuecat.com/docs/platform-resources/non-subscriptions
- Expo SDK y New Architecture: https://docs.expo.dev/guides/new-architecture
- Expo SDK 58 (versión, widgets Android, glass): https://expo.dev/changelog/sdk-58
- Expo Router: native tabs (estables en SDK 58): https://docs.expo.dev/router/advanced/native-tabs/ · https://expo.dev/blog/expo-router-sdk-58-even-more-native
- `expo-glass-effect` (solo iOS 26+, comprobar disponibilidad): https://docs.expo.dev/versions/latest/sdk/glass-effect/
- `expo-background-task` (reemplaza a `expo-background-fetch`): https://docs.expo.dev/versions/latest/sdk/background-task
- `expo-widgets` (iOS estable en SDK 56): https://expo.dev/blog/ios-widgets-and-live-activities-in-expo · https://docs.expo.dev/versions/latest/sdk/widgets/
- Precios de competidores (referencia de mercado): fichas en App Store de Planta, PictureThis y Greg.
- Ley 21.719 / Ley 21.855 (Chile): https://www.garrigues.com/node/16427

Los precios y límites de terceros cambian: **reconfirmarlos antes de firmar contratos o fijar el precio final**.
