# Sedum

App móvil (iOS + Android) que dice **cuándo y cuánto regar** cada planta. Producto: [`SPECS.md`](SPECS.md). Forma de trabajo: [`CLAUDE.md`](CLAUDE.md).

```bash
pnpm install
pnpm check              # lint + typecheck + tests + i18n:check
pnpm design:contrast
pnpm fixtures:golden    # requiere Python 3
pnpm mobile:dev         # requiere un development build (no Expo Go)
```

Primer development build: `cd apps/mobile && npx expo run:android` (o `run:ios` en macOS), o `eas build --profile development`.

## Probar en el teléfono (Android)

Sedum usa módulos nativos, así que **no funciona en Expo Go**: necesitas un *development build* instalado en el teléfono. Hay que generar uno nuevo cada vez que cambien los módulos nativos (dependencias nativas o `app.config.ts`). Si solo cambió código JS/TS, basta con Metro.

### 1. Generar el development build (EAS, en la nube)

```bash
npx eas-cli login                       # una sola vez, con la cuenta de Expo del proyecto
cd apps/mobile
npx eas-cli build --profile development --platform android
```

El build tarda unos 10–15 min. Al terminar, EAS muestra un enlace al `.apk`. También aparece en expo.dev → proyecto *sedum* → Builds.

### 2. Instalarlo en el teléfono

1. Abre el enlace del `.apk` en el navegador del teléfono, o escanea el QR que muestra EAS.
2. Descárgalo e instálalo. Si Android lo pide, permite «instalar apps de fuentes desconocidas» para el navegador.
3. Si había una versión anterior, instala encima de ella: los datos se conservan.

### 3. Levantar Metro en el computador

```bash
pnpm mobile:dev
```

- El teléfono y el computador deben estar en la **misma red Wi-Fi**.
- Si Windows pregunta por el firewall, permite el acceso a Node.js en redes privadas.

### 4. Conectar la app

1. Abre **Sedum** en el teléfono.
2. Escanea con la cámara el QR que muestra la terminal, o elige el servidor que aparece en la lista («Development servers»).
3. La primera carga tarda un poco, porque Metro empaqueta todo.
4. Si no aparece el servidor:
   - Prueba `pnpm --filter @sedum/mobile exec expo start --dev-client --tunnel`.
   - O conecta el teléfono por USB, con la depuración USB activada, y ejecuta `adb reverse tcp:8081 tcp:8081`.

### 5. Recorrer el flujo sin red (salida verificable de M2)

Con la app ya cargada, **activa el modo avión** y prueba:

1. **Onboarding:**
   - idioma;
   - permiso de notificaciones;
   - zona climática y hemisferio.
2. **Agregar planta:**
   - foto con la cámara o la galería;
   - especie (buscador o «No sé qué es»);
   - maceta, último riego y espacio.
3. **Hoy:**
   - aparece la ronda con su dosis (medida casera y ml);
   - toca «Regada»;
   - con 2 o más plantas, prueba «Regar todas» y luego la hoja «¿Alguna estaba aún húmeda?».
4. **Ficha de la planta:**
   - próximo riego y su motivo, la dosis y el medidor de la maceta;
   - riego en otra fecha;
   - posponer 1 día y «aún húmeda»;
   - «Afina el cuidado» (editar) y archivar.
5. **Mis plantas, Calendario y Ajustes:**
   - grilla de plantas;
   - gotas en los días de riego (al tocar un día se ve el total);
   - rutina de días, hora del aviso y horario de descanso;
   - cambia el idioma y las unidades.
6. **Notificaciones:**
   - pon la hora del aviso un par de minutos más adelante, cierra la app y espera el resumen del día;
   - los botones de la notificación abren una hoja rápida en la app.

> Con el modo avión activo Metro no puede recargar código, pero la app ya cargada sigue funcionando. Esa es justamente la prueba: nada de la app necesita red en M2.

Para empezar de cero (repetir el onboarding): Ajustes del sistema → Apps → Sedum → Almacenamiento → **Borrar datos**.

Para la prueba con usuarias sigue el guion de [`docs/design/usability-plan.md`](docs/design/usability-plan.md).
