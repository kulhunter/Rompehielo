# Flow seguro · Rompehielo

El sitio solicita la compra en `https://api.tikk.cl/rompehielo`. La API fija el precio en 9.990 CLP; crea una orden D1 con el mazo y dos UUID independientes (orden y mazo). Verifica cada callback con `payment/getStatus`, comparando ID, monto y moneda; solo un estado 2 desbloquea el mazo. El retorno del navegador permite consultar el pago, no lo confirma por sí solo.

## Reutilizar el Worker tikk-checkout (recomendado si ya contiene las claves)

1. Ejecuta `schema.sql` en la base D1 que ya está enlazada como `DB`. Es una tabla nueva; no modifica las órdenes de Tikk.
2. Copia `index.mjs` y `deck.mjs` a la fuente de ese Worker conservando la ruta de importación relativa (o ajustándola).
3. Importa `handleRompehielo` desde el módulo; al comienzo del método fetch **antes de la lógica de Tikk**, añade:

```js
const path = new URL(request.url).pathname;
if (path === '/rompehielo' || path.startsWith('/rompehielo/')) {
  return handleRompehielo(request, env);
}
```

4. Conserva los secretos `FLOW_API_KEY`, `FLOW_SECRET_KEY`, el binding `DB` y la configuración del servicio anterior. No copies ni publiques secretos.
5. Prueba con una copia de staging/sandbox y claves sandbox. Cambia el `API_BASE` de config.js para ese entorno y permite `ALLOW_SANDBOX=true` solo en el sitio de prueba. El checkout se habilita con variable **ROMPEHIELO_ENABLED=true**; por defecto queda apagado. No se cambia FLOW_API_BASE del Worker vigente si ese Worker está atendiendo otros productos.
6. Cuando el sandbox funcione, usa las claves de producción con FLOW_API_BASE=https://www.flow.cl/api y habilita ROMPEHIELO_ENABLED en producción. Comprueba el endpoint GET /rompehielo/health (ready: true y sandbox: false). No basta un health verde para validar la API: revisa pago aprobado, rechazado, retorno, link y descarga.

### Alternativa: Worker independiente

Usa wrangler.toml.example como plantilla en el mismo directorio, con tu ID real de D1; ejecuta `wrangler d1 execute tikk-orders --remote --file=schema.sql`. Configura los secretos con `wrangler secret put FLOW_API_KEY` y `wrangler secret put FLOW_SECRET_KEY` (nunca en Git). Despliega con `wrangler deploy`. La ruta más específica api.tikk.cl/rompehielo/* permite conservar otras rutas del Worker Tikk. Necesita configurar DNS/rutas en Cloudflare.

## Operación
* El checkout usa únicamente el precio del servidor (9.990 CLP), sin monto enviado por el navegador.
* El comprador obtiene el enlace de la orden y puede marcarlo. El mazo tiene un enlace independiente que permite juego y PDF. No contiene email ni datos del pago; cualquiera con dicho enlace puede acceder al mazo.
* Esta versión entrega en navegador; no manda correos automáticamente. El email se remite a Flow para el pago; no se almacena en D1.
* Habilita controles contra abuso (rate limiting en /checkout), respaldo de D1 y un mecanismo de atención/recuperación de compras antes de campañas masivas. Define términos, privacidad y políticas comerciales de tu negocio.
* Si se reembolsa una compra fuera de esta API, revoca el mazo de forma administrativa mediante la orden correspondiente; aquí no hay automatización de reembolsos.
