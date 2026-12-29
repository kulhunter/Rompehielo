# ROMPEHIELO — Tu historia. Tu juego.

Producto de 9.990 CLP: mazo de 54 cartas personalizadas, juego digital compartible y PDF A4 en 12 páginas (6 hojas dúplex, 9 cartas por lado, tamaño 63 × 88 mm). Personalización de contexto, profundidad, nombres, recuerdos/sueños, nombre de edición, color e icono. El retiro siempre es idéntico; tanto pregunta como repregunta van en el tiro.

## Sitio

* `index.html`: tienda y personalizador, vista previa, pago y juego digital pagado.
* `juego-gratis.html`: la experiencia anterior con motor conversacional; acceso libre.
* `index-v2.html`: versión experimental anterior, preservada.
* `data/questions.json`: banco existente de 1.050 preguntas de 14 contextos.
* `deck.mjs`: formato validado y generador compartido.
* `pdf.js`: PDF vectorial 54 cartas con marcas de corte y registro centrado.
* `vendor/jspdf.umd.min.js`: jsPDF 4.2.1 (MIT, licencia junto al archivo), servido localmente.
* `workers/rompehielo/`: API de Flow y persistencia D1; [instrucciones de despliegue](workers/rompehielo/README.md).

GitHub Pages despliega la rama main automáticamente. El backend se despliega por separado en Cloudflare; no comprometer credenciales al repo. La tienda muestra una vista previa aun sin backend, pero deja el pago deshabilitado.

## Pruebas

Usa Node 22+ y `npm test`. Para abrir localmente ejecuta `python3 -m http.server 8080`.

## Impresión

A4 vertical, escala real 100%, dúplex, borde largo. Imprime primero las páginas 1 y 2 como prueba, verifica alineación de tu impresora y recorta usando marcas. Usa papel/cartulina permitido por tu impresora. Las tolerancias de registro dependen del equipo. No ajustar a página.

Código MIT; preguntas originales de Rompehielo.
