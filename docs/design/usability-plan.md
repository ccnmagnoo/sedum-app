# Prueba de usabilidad M2 (REQ-UX-11)

**Objetivo.** Comprobar con al menos 5 personas del público objetivo (D-12: personas con 10–30 plantas y poco tiempo) que:

| Métrica | Meta | Cómo se mide |
|---|---|---|
| Agregar una planta | ≤ 30 s | Desde tocar «Agregar planta» hasta volver a Hoy (cronómetro) |
| Registrar un riego | ≤ 10 s | Desde abrir la app en Hoy hasta ver ✓ en la planta |
| Entender la dosis | Sin ayuda | La persona dice con sus palabras cuánto regar (medida casera o ml) |

**Quién la hace:** el dueño del proyecto o alguien que no haya diseñado la app. **Dónde:** el teléfono de la persona o un Android de prueba con el build de desarrollo. **Duración:** unos 20 min por persona.

## Preparación

1. Instala el build de desarrollo y borra los datos de la app (Ajustes del sistema → Apps → Sedum → Almacenamiento → Borrar datos), así cada sesión empieza en el onboarding.
2. Ten a mano una planta real o una foto de una suculenta.
3. Ten una hoja de registro (tabla al final) y un cronómetro.
4. Pide permiso para tomar notas. No grabes la pantalla ni la cara sin consentimiento escrito, y no guardes datos personales en la hoja: usa P1…P5.

## Guion

Lee en voz alta, sin explicar la app:

> «Vamos a probar la app, no a ti. No hay respuestas incorrectas. Piensa en voz alta: di lo que buscas y lo que esperas que pase. Si te trabas, no te voy a ayudar enseguida, porque justo eso es lo que queremos ver.»

### Tarea 1: primer uso (sin cronómetro)
> «Abre la app y prepárala como lo harías en casa.»

Observa si entiende el permiso de notificaciones y si elige bien la zona climática y el hemisferio. Anota cualquier duda.

### Tarea 2: agregar una planta (cronometrada, meta ≤ 30 s)
> «Agrega esta planta. La regaste ayer, más o menos.»

Empieza a cronometrar al tocar «Agregar planta» y detente al volver a Hoy. Anota si usa la búsqueda o «No sé qué es», y si duda con la maceta.

### Tarea 3: entender la dosis (sin ayuda)
> «Abre la planta. ¿Cuándo le toca y cuánta agua le darías?»

Se cumple si dice la fecha y una cantidad correcta (medida casera o ml) sin que nadie le ayude. Anota cómo lo dice.

### Tarea 4: registrar un riego (cronometrada, meta ≤ 10 s)
Prepara una planta que toque hoy (agrega una con «No recuerdo» la última vez que se regó). Vuelve a Hoy y cierra la app.
> «Acabas de regar esa planta. Anótalo en la app.»

Cronometra desde que abre la app hasta ver ✓.

### Tarea 5: ronda completa
Agrega 2 plantas más que toquen hoy.
> «Regaste todas las de hoy, pero una seguía húmeda. Anótalo.»

Observa si encuentra «Regar todas» y la hoja «¿Alguna estaba aún húmeda?».

### Tarea 6: rutina
> «Solo puedes regar sábados y miércoles. Configúralo.»

### Tarea 7: calendario
> «¿Qué días de la próxima semana te tocará regar?»

### Cierre (preguntas abiertas)
1. ¿Qué fue lo más fácil y lo más confuso?
2. ¿Hubo algún texto que te hiciera sentir regañada o regañado? (tono, SPECS 19.9)
3. Del 1 al 5, ¿cuánto confías en la cantidad de agua que te sugiere?
4. ¿La usarías la próxima semana? ¿Por qué?

## Hoja de registro

| P | T2 alta (s) | T3 dosis entendida (sí/no) | T4 riego (s) | T5 encontró «Regar todas» | T6 rutina ok | Confianza 1–5 | Problemas observados |
|---|---|---|---|---|---|---|---|
| P1 | | | | | | | |
| P2 | | | | | | | |
| P3 | | | | | | | |
| P4 | | | | | | | |
| P5 | | | | | | | |

## Criterio de salida

- **Aprobado:** al menos 4 de 5 personas cumplen cada meta.
- **Si no se cumple:** cada problema observado se registra como issue con la etiqueta `ux-m2`, con la tarea, la cita textual y la propuesta de cambio. Antes de cerrar M2 se corrigen los problemas que afectan a 2 o más personas.
- Resume los resultados en `docs/design/usability-m2-results.md`, sin nombres ni datos personales.
