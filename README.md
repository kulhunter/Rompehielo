# ROMPEHIELO — Tu historia. Tu juego.

Producto de $9.990 CLP: mazo de 54 cartas personalizadas, juego digital compartible y PDF A4 de 12 páginas (6 hojas dúplex, 9 cartas por lado, formato 63 × 88 mm). Nombre, ícono y color de edición, contexto, profundidad, nombres y recuerdos. El retiro es idéntico en todas las cartas.

## Sitio comercial
**https://dantagle.cl/rompehielo/** — la versión canónica, en [kulhunter/dantagle](https://github.com/kulhunter/dantagle/tree/main/rompehielo).

La versión de GitHub Pages de este repositorio conserva el personalizador y la experiencia gratuita original (`juego-gratis.html`), pero deriva la compra a Dantagle.cl porque el checkout se protege con una sesión del mismo origen. Los mazos autorizados se entregan por el mismo sistema de Flow de Dantagle, nunca por un enlace de Tikk. La antigua implementación independiente de Worker fue retirada del árbol activo para evitar desplegar accidentalmente una ruta incorrecta.

## Implementación
- `index.html`, `shop.js`, `shop.css`: tienda y personalizador.
- `deck.mjs`: formato de mazo compartido y validado en servidor.
- `pdf.js`: PDF vectorial a partir del mazo autorizado.
- `data/questions.json`: banco original de 1.050 preguntas.
- `vendor/jspdf.umd.min.js`: jsPDF 4.2.1 bajo licencia MIT.
- `api/checkout/v1` en dantagle.cl: integración central en `kulhunter/dantagle/workers/dantagle-checkout`. El producto tiene una compuerta propia deshabilitada por defecto hasta validar Flow.
- Cambios de frontend se sincronizan en ambos repositorios; prueba `node --test tests/deck.test.mjs`. Las pruebas de pago viven en el checkout de Dantagle.

## Impresión
A4 vertical, escala 100%, dúplex por borde largo. Haz una prueba de registro con las dos primeras páginas antes de imprimir todo. Usa cartulina compatible con tu impresora.
