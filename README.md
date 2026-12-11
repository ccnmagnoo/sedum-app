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
