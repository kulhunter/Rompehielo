# Rompehielo
Juego online y mazo personalizado para imprimir. Tienda oficial: https://dantagle.cl/rompehielo/.
Demo pública fija: Dan y Jacque (54 cartas). Los PDF de ejemplo en `muestras/` corresponden exactamente a `data/demo.json`.
El usuario elige contexto, nombres y detalles, color e ícono. Mazo base: $9.990 CLP; 54 cartas adicionales: +$5.000; impresión física opcional: +$34.990 con envío incluido en Chile continental, una vez activada la operación.
La versión GitHub Pages es una vista previa; el pago solo ocurre en dantagle.cl y está desactivado hasta que su Worker se despliegue y se valide Flow en sandbox. Las claves y datos privados se almacenan únicamente en Cloudflare, nunca en el repo. La entrega digital se verifica por el backend, no por el retorno del navegador.
Para generar PDF, usa jsPDF ya incluido, `buildPDF(deck,jsPDF,format)`: carta, a4 u oficio (216 × 330 mm). Las páginas alternan tiro/retiro, con giro por borde largo. Recomendamos una prueba de dos páginas al 100%.
Tests: `node --test tests/deck.test.mjs` (Node 24).
