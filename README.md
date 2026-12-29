# Rompehielo
Juego online y mazo personalizado para imprimir. Tienda oficial: https://dantagle.cl/rompehielo/.
Demo pública fija: Dan y Jacque (54 cartas). Los PDF de ejemplo en `muestras/` corresponden exactamente a `data/demo.json`.
El usuario elige contexto, nombres y detalles, color e ícono. Mazo base: $9.990 CLP; 54 cartas adicionales: +$5.000; impresión física opcional: +$20.000 con envío incluido en Chile continental, una vez activada la operación.
La versión GitHub Pages es una vista previa; el pago solo ocurre en dantagle.cl y está desactivado hasta que su Worker se despliegue y se valide Flow en sandbox. Las claves y datos privados se almacenan únicamente en Cloudflare, nunca en el repo. La entrega digital se verifica por el backend, no por el retorno del navegador.
Para generar PDF, usa jsPDF ya incluido, `buildPDF(deck,jsPDF,format)`: carta, a4 u oficio (216 × 330 mm). Las páginas alternan tiro/retiro, con giro por borde largo. Recomendamos una prueba de dos páginas al 100%.
Tests: `node --test tests/deck.test.mjs` (Node 24).

### Personalización del retiro
Editor guiado de cinco etapas: personas, historia, estilo, arte y revelación. El cliente puede usar símbolos, diseñar un avatar por participante (hasta 12), o recortar una fotografía JPG/PNG/WebP optimizada localmente a JPEG cuadrado. Las opciones de diseño se validan y cifran con el mazo; los avatares se renderizan con las mismas capas vectoriales en el juego y en PDF. Las ilustraciones de Dan y Jacque son de ejemplo, no retratos generados por IA a partir de sus fotos. Las fotos no salen del navegador antes de iniciar una orden y no se almacenan en GitHub; el comprador debe tener permiso para compartirlas. Los pedidos previos con retiro clásico siguen compatibles. Los precios totales son $9.990 / $14.990 digitales, y $29.990 / $34.990 físicos con despacho continental incluido.

### Juego y vista de impresión
El juego de prueba y las ediciones adquiridas comparten un tutorial de tres pasos. El encabezado y botón de avance muestran el turno actual y el siguiente. El PDF tiene un visor de hojas Carta/A4/Oficio, con la misma geometría y espejo de tiro/retiro que el generador. Las primeras dos páginas de cada PDF público son imágenes rasterizadas del propio archivo; para el resto, la vista HTML replica la composición y el PDF exacto puede abrirse o descargarse. El producto físico se presenta mediante una simulación 3D de la edición Dan y Jacque, con las texturas de sus cartas y un QR que codifica el enlace público de prueba. No representa una fotografía de un pedido real.
