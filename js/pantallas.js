/* Pantallas sobre las fotos de Blender de #dispositivos (17 dic 2026).
   Cada contenedor con data-esq lleva las 4 esquinas del área de pantalla en la foto (sup. izq., sup. der., inf. der., inf. izq.),
   como fracción del ancho y alto de la imagen, y data-r el radio de las esquinas como fracción del ancho (de los JSON de Blender).
   Aquí se calcula la homografía que lleva el rectángulo de .dv__pant (su tamaño de diseño) exactamente a esas 4 esquinas y se aplica
   como matrix3d; se recalcula al cambiar de tamaño. El contenido de pantalla calza en las esquinas a cualquier ancho.
   Además: la imagen quieta de cada demo se carga desde el inicio y queda debajo del iframe, para que la pantalla nunca se vea vacía. */
(function () {
  var cajas = [].slice.call(document.querySelectorAll('#dispositivos [data-esq]'));
  if (!cajas.length) return;
  function matriz(w, h, q) {
    var x0 = q[0], y0 = q[1], x1 = q[2], y1 = q[3], x2 = q[4], y2 = q[5], x3 = q[6], y3 = q[7];
    var dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
    var g = 0, k = 0, den = dx1 * dy2 - dx2 * dy1;
    if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) { g = (dx3 * dy2 - dx2 * dy3) / den; k = (dx1 * dy3 - dx3 * dy1) / den; }
    var a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
    var m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
    return 'matrix3d(' + m.map(function (v) { return +v.toFixed(8); }).join(',') + ')';
  }
  function ajustar() {
    cajas.forEach(function (c) {
      var p = c.querySelector('.dv__pant'); if (!p) return;
      var W = c.clientWidth, H = c.clientHeight, w = p.offsetWidth, h = p.offsetHeight;
      if (!W || !H || !w || !h) return;
      var f = c.getAttribute('data-esq').split(',').map(Number), q = [];
      for (var i = 0; i < 8; i += 2) { q.push(f[i] * W, f[i + 1] * H); }
      p.style.transform = matriz(w, h, q);
      var arriba = Math.hypot(q[2] - q[0], q[3] - q[1]) || 1;
      p.style.setProperty('--rpant', (+c.getAttribute('data-r') * W * w / arriba).toFixed(2) + 'px');
    });
  }
  ajustar();
  if (window.ResizeObserver) { var ro = new ResizeObserver(ajustar); cajas.forEach(function (c) { ro.observe(c); ro.observe(c.querySelector('.dv__pant') || c); }); }
  else addEventListener('resize', ajustar, { passive: true });
  addEventListener('load', ajustar);
  /* imagen quieta debajo de cada demo: se pide cuando la sección se acerca */
  var sec = document.getElementById('dispositivos');
  function quietas() { [].forEach.call(sec.querySelectorAll('.dv__demo-quieto[data-src]'), function (im) { im.src = im.getAttribute('data-src'); im.removeAttribute('data-src'); }); }
  if (sec && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); quietas(); } }, { rootMargin: '1200px 0px' }); io.observe(sec); }
  else if (sec) quietas();
})();
