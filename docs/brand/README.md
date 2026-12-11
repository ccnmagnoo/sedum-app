# Marca de Sedum

- **Logo:** roseta de suculenta vista desde arriba, en tres anillos de hojas en tonos salvia sobre Lino (SPECS 19.11). La geometría vive en un solo lugar, [`packages/shared/src/logo.ts`](../../packages/shared/src/logo.ts). De ahí salen el componente `<Logo>` de la app, el ícono de la tienda, las capas adaptables de Android, el splash y el favicon.
- **Regenerar los íconos** después de cambiar la geometría o los colores:

  ```bash
  pnpm --filter @sedum/shared brand:icons
  ```

  Escribe `apps/mobile/assets/*.png` y `docs/brand/mark*.svg`. El cambio se ve en el teléfono solo con un build nuevo, porque los íconos son nativos.
- **Íconos de línea** de espacios y de tipos de planta: [`apps/mobile/src/theme/glyphs.ts`](../../apps/mobile/src/theme/glyphs.ts). Usan una cuadrícula de 24 px, trazo de 1.5 y extremos redondeados (SPECS 19.6). Son dibujos propios, sin set de terceros.
- **Pendiente para iOS:** variantes del ícono en claro, oscuro y teñido, y por capas.
