# Dantagle checkout · Flow / Cloudflare (v2)

V2 cubre MISIÓN y los seis imprimibles. GitHub Pages sirve las vistas previas; Worker, D1, R2 y Browser Run sirven pedidos, pago y archivos privados. **La API está cerrada por defecto a cobros. No se ha probado una compra real.** No copiar claves a GitHub, a código HTML, a chats ni a capturas. Si se compartieron antes, revocarlas y generar otras en Flow.

## Instalación y pruebas (sandbox primero)

1. Cloudflare > Workers & Pages > dantagle-checkout. Crear **D1** `dantagle-orders-v2-sandbox` y **R2 privado** `dantagle-files-v2-sandbox`. Desactivar URL pública r2.dev y dominios públicos del bucket. No reutilizar base/bucket de producción ni habilitar almacenamiento público.
2. En el repo, añadir los ID reales en `wrangler.toml` (descomentar D1 `DB` y R2 `FILES`). Los bindings `BROWSER` (Browser Run), `WRITE_LIMIT`, `READ_LIMIT` y `CALLBACK_LIMIT` ya están declarados. Añadir al nivel superior del TOML: `routes = [{ pattern = "dantagle.cl/api/checkout/*", zone_name = "dantagle.cl" }]`. Se requiere DNS proxied (nube naranja). Mantener endpoints workers.dev y preview apagados.
3. El Worker utiliza varios módulos, así que **no pegar sólo index.mjs en el editor**. Clonar el repo y ejecutar desde workers/dantagle-checkout:
   ```sh
   npx wrangler login
   npx wrangler secret put FLOW_API_KEY
   npx wrangler secret put FLOW_SECRET_KEY
   # Generar dos claves independientes; guardar de forma segura fuera de Git.
   # Secreto de 32 bytes, 64 caracteres hexadecimales, introducir por stdin:
   openssl rand -hex 32 | npx wrangler secret put DATA_ENCRYPTION_KEY
   openssl rand -hex 32 | npx wrangler secret put RATE_LIMIT_KEY
   npx wrangler deploy
   ```
   Usar claves específicas de Flow sandbox para esta fase. No perder DATA_ENCRYPTION_KEY: sin ella no se descifran los pedidos existentes. La rotación requiere un procedimiento de migración de cifrado, no sobrescribir arbitrariamente. Si usar Git integration, configurar build root del repositorio para que se incluya `taller/print.js` y deploy command `npx wrangler deploy --config workers/dantagle-checkout/wrangler.toml`.
4. Confirmar `GET https://dantagle.cl/api/checkout/v1/config?product=invitacion`: debe responder JSON, enabled:false, amount:9900. Verificar que la ruta no sirva HTML estático. Confirmar que los bindings estén en el entorno apropiado. Cambiar sólo `CHECKOUT_ENABLED` a true con FLOW_MODE=sandbox y PRODUCTION_APPROVED=false. Si se usa Wrangler, editar [vars] y desplegar (keep_vars=false evita configuración no reproducible). Probar pedido completo en Flow sandbox, retorno, recuperación de sesión, descarga de cada tipo, PDF de 2/7/8/10 hojas y enlace revocado. Revisar cuotas Browser Run y R2.
5. Antes de producción, usar D1/R2 separados y claves Flow de producción. No habilitar PRODUCTION_APPROVED ni CHECKOUT_ENABLED en producción hasta cerrar las comprobaciones de abajo. No hacer un cargo real para una prueba sin autorización.

## API
- GET /config?product=<slug>: precio fijado por el servidor, estado disponibilidad.
- POST /session: crea cookie __Host-dan_session, Secure, HttpOnly, SameSite=Lax, 30 días, hash en D1.
- POST /orders: product, receipt (32 bytes aleatorios en hex), email, gift, consent. Sesión requerida. Se deduplican recibos y pedidos pendientes por sesión/producto.
- POST /status: product, orderId opcional. Autoriza por sesión/orden. No admite receipt como sustituto de sesión.
- POST /recover: receipt, product. Sesión requerida. Transfiere sólo ese pedido y rota el código de recuperación.
- POST /share: orderId, action=rotate|revoke. Sólo propietario de compra pagada y vigente.
- POST /gift: giftId. Enlace por posesión de token; sólo pagado, vigente y no revocado. Los imprimibles no entregan datos de personalización por este endpoint.
- POST /download: giftId. Verifica el pago y el token, genera el PDF con Browser Run usando el mismo diseño y recursos de integridad comprobada, lo guarda en R2 privado y lo devuelve como adjunto. Revalida autorización antes de entregar. No genera URLs públicas. Reutiliza PDF ya generado.
- POST /confirmation y /return: Flow form token; se verifica getStatus firmado, monto, moneda, ID local y Flow order. Token por hash, no se confía en el retorno del navegador.
El API no admite CORS cross-origin, exige Origin exacto en POST de navegador y limita cuerpo de solicitudes en streaming. No registra secretos ni datos personales. No guardar recibos ni datos de tarjetas en el navegador. Flow recibe el correo para gestionar el pago; el Worker no lo persiste.

## Operación y seguridad pendientes antes de cobrar
- En Cloudflare, aplicar regla de cabeceras HTTP a las páginas de productos (frame-ancestors 'none' en CSP, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy no-referrer, Permissions-Policy camera=(), microphone=(), geolocation=(), HSTS tras comprobar HTTPS). Las páginas ya tienen una CSP meta restrictiva contra scripts externos; frame-ancestors requiere cabecera HTTP. El API ya emite esas cabeceras.
- No almacenar/registrar cuerpos POST, cookies o fragmentos de enlaces. Crear regla WAF de rate limiting para /api/checkout/* según tráfico real; excluir falsos positivos de callbacks legítimos. Los rate limits Worker son aproximados por ubicación, no garantía contra toda red distribuida. Limitar costes y activar alertas de cuotas.
- El home aún carga scripts externos de Tailwind, Lucide y Analytics. Como comparte origen con el checkout, migrarlos a assets propios/controlados (o aislar el checkout en otro origen con política de acceso) antes de habilitar producción. La corrección XSS del diagnóstico y CSP de productos no eliminan ese riesgo de cadena de suministro.
- Verificar otros archivos/páginas del sitio que compartan origen; no confiar en la cookie HttpOnly contra JavaScript malicioso del mismo origen.
- El código previo usaba la tabla orders y datos en claro. **V2 no toca ni migra automáticamente esa tabla.** Antes de desplegar, comprobar si existen pedidos/ventas v1; si existen, exportar y conciliar directamente en Flow y migrar/entregar individualmente de forma segura. No destruirlos. No cobrar otra vez para recuperar un pedido. Borrar la tabla antigua sólo después de reconciliar y cumplir las obligaciones de conservación aplicables.
- Conciliar create_uncertain y pendientes en el panel Flow sin crear un segundo pago. No se automatizaron reembolsos/contracargos: gestionar en Flow, registrar la orden afectada y marcar su estado revoked en D1, borrar su PDF de R2 si corresponde. Nunca revocar por un callback sin verificar.
- Verificar cron diario y retención; borra contenido de pedidos pagados/revocados vencidos y rechazados/cancelados de más de 30 días (hasta 100 por ejecución). Pendientes e inciertos requieren reconciliación. Confirmar políticas de R2/D1/backups y gestionar solicitudes de borrado.
- Los templates y las muestras son públicos (GitHub Pages). La descarga oficial está protegida; esto no es DRM y no impide recrear un diseño público ni compartir un archivo ya descargado. No hay cobro ni email automático de entrega mientras no se habilite/valide Flow.

## Pruebas locales/CI
`node --test workers/dantagle-checkout/test.mjs taller/test.mjs` (Node 24). SQLite, Flow, R2 y Browser Run simulados; comprueba auth/IDOR, duplicados, firmado, monto, revocación, expiración, cifrado, formatos y plantillas escapadas. Prueba render de navegador en Cloudflare sandbox antes de lanzamiento.
El CSS del PDF está fijado en print-style.mjs, junto con SHA-256 de los assets públicos. Regenerar módulo después de un cambio de CSS o assets y volver a ejecutar tests.

## Experiencias digitales (Nuestra aventura / Ábrelo cuando)
The catalog now includes `aventura` (CLP 19,900) and `abrelo-cuando` (CLP 9,900). Their recipient links are canonical product URLs with a private, unguessable fragment. The fragment prevents the share token from appearing in HTTP request URLs; the API receives it in a POST body and verifies paid status and expiry on every access. Checkout uses the existing D1 encrypted order schema. Personal content is not committed to GitHub. Photo (490,000 encoded characters) and optional brief audio (181,000 encoded characters) are validated before storage. No PDF rendering is used for these products. Production payment remains disabled until Cloudflare is configured and tested. Confirm sandbox checkout, both return paths, persistent share links, media playback and revoked link behavior before enabling production.


## Rompehielo (9.990 CLP)
La interfaz canónica es https://dantagle.cl/rompehielo/ y usa el mismo checkout de Dantagle, sin rutas ni recursos Tikk. El mazo de 54 o 108 cartas se valida y cifra en el pedido; /gift devuelve exclusivamente el mazo tras pago verificado. El navegador genera el PDF dúplex del mismo mazo en Carta (6 por hoja), A4 y Oficio 216 × 330 mm (9 por hoja), cartas de 63 × 88 mm. No se necesita R2 ni Browser Run para Rompehielo; ambos siguen siendo obligatorios para los otros imprimibles que los usan. La privacidad y recuperación (cookie de sesión, código de recuperación y token de regalo en fragmento) son las del checkout existente. La entrega a través del enlace está disponible durante el período publicado por /config; el PDF descargado se conserva localmente.

ROMPEHIELO_ENABLED es una compuerta independiente, desactivada por defecto, también cuando RESCUE_ONLY=true. En el Worker que realmente sirve /api/checkout/v1/*, conservar los bindings, secretos, rutas y configuración vigente de otros productos. No cambiar sus precios, credenciales, modo ni habilitación. El config de Rescate se llama rescate.toml (nombre dantagle-rescate); el general wrangler.toml se llama dantagle-checkout. Verificar en el panel cuál está desplegado antes de actualizar; no crear otro Worker sobre la misma ruta. Probar Rompehielo primero en entorno sandbox separado y verificar pago, callback, retorno, recuperación, PDF, y que los otros productos no cambien. Mantener desactivada la compuerta de Rompehielo en producción hasta finalizar esas pruebas. El código fuente vive también en kulhunter/Rompehielo.


### Rompehielo: demos, ampliación y pedidos físicos
- El ejemplo gratuito **Dan y Jacque** es un mazo fijo; el juego online y los tres PDF públicos corresponden al mismo JSON versionado. Las preguntas de compra se adaptan a nombres, contexto, tono, recuerdos, objetivos y detalles opcionales. El mazo base se conserva intacto al sumar 54 preguntas únicas en la extensión.
- Precios CLP fijados y comprobados por el Worker: 54 digitales $9.990, 108 digitales $14.990; impresión física del mazo completo +$20.000 con despacho incluido en Chile continental (totales $29.990 o $34.990). La dirección, teléfono y correo de despacho se cifran junto al pedido y nunca se devuelven mediante /gift. No se guarda la dirección para pedidos digitales.
- La impresión física requiere **ROMPEHIELO_PRINT_ENABLED=true** y el secreto independiente **ROMPEHIELO_FULFILLMENT_KEY** (64 caracteres hex aleatorios, 32 bytes). Genera la clave en un gestor de contraseñas seguro, conserva allí el valor y cárgalo como secreto de Cloudflare del Worker existente. No la copies al repo, a URLs ni a capturas. No reutilices otras claves. Mantener la opción deshabilitada hasta validar logística, costos, disponibilidad, envío, políticas de entrega y la prueba completa en sandbox.
- Panel privado en https://dantagle.cl/rompehielo/pedidos/ (clave de despacho introducida en formulario, no persiste en navegador). Permite revisar pedidos físicos pagados, descargar el mazo completo en el formato deseado y registrar envío o entrega y seguimiento. El vendedor debe revisar el panel y gestionar producción/envío manualmente; no hay automatización de transporte ni notificación de nuevos pedidos. El comprador ve estado y seguimiento desde su propia recuperación de pedido. El panel no acepta el token del juego como autenticación.
- El panel y la devolución de /gift no exponen datos de despacho a otros compradores. No habilites la impresión antes de comprobar el panel en sandbox y acordar plazos, cobertura y devoluciones. La demo pública tiene licencia de uso personal implícita para prueba; no contiene datos privados de despacho.

### Personalización del retiro
Editor guiado de cinco etapas: personas, historia, estilo, arte y revelación. El cliente puede usar símbolos, diseñar un avatar por participante (hasta 12), o recortar una fotografía JPG/PNG/WebP optimizada localmente a JPEG cuadrado. Las opciones de diseño se validan y cifran con el mazo; los avatares se renderizan con las mismas capas vectoriales en el juego y en PDF. Las ilustraciones de Dan y Jacque son de ejemplo, no retratos generados por IA a partir de sus fotos. Las fotos no salen del navegador antes de iniciar una orden y no se almacenan en GitHub; el comprador debe tener permiso para compartirlas. Los pedidos previos con retiro clásico siguen compatibles. Los precios totales son $9.990 / $14.990 digitales, y $29.990 / $34.990 físicos con despacho continental incluido.
