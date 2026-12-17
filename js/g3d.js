/* Giro continuo por video (17 dic 2026): la misma fluidez del rd en vivo, en celular y computador.
   Cada video es un bucle a 60 fps (rd: vuelta de 360° en 960 cuadros, 16 s; objetos: vaivén de 480 cuadros, 8 s), color premultiplicado arriba y máscara
   de alfa abajo (H.264, lo decodifica cualquier navegador). Un contexto WebGL1 mínimo recompone color + alfa en un <canvas>
   transparente al ritmo de los cuadros del video (requestVideoFrameCallback; si no existe, requestAnimationFrame).
   Objetos de la garantía: vaivén de ±32° hecho con los cuadros reales de Blender (hojas gira72) e intermedios por flujo óptico
   (scripts/garantia-video.py).
   rd: cuadros del mismo motor rd3d (misma geometría, material y luz), para equipos donde el 3D en vivo no corre.
   API: window.G3V({src, cw, ch, ao, padre, cuadro(cv, t), alVivir(), alFallar(e)}) -> {cv, play(), pause()} o null sin WebGL.
   cw x ch = tamaño del color; ao = fila donde empieza el alfa. */
(function () {
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 r;' +
    'void main(){vec2 q=vec2(v.x,(1.-v.y)*r.x);vec3 c=texture2D(t,q).rgb;float a=texture2D(t,vec2(q.x,q.y+r.y)).r;' +
    'a=clamp((a-.03)/.94,0.,1.);gl_FragColor=vec4(min(c,vec3(a)),a);}';
  window.G3V = function (o) {
    var cv = document.createElement('canvas'), gl, op = { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    cv.width = o.cw; cv.height = o.ch; cv.setAttribute('aria-hidden', 'true');
    try { gl = cv.getContext('webgl', op) || cv.getContext('experimental-webgl', op); } catch (e) {}
    if (!gl) return null;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var aP = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    var H = o.H || (o.ao + o.ch);
    gl.uniform2f(gl.getUniformLocation(pr, 'r'), o.ch / H, o.ao / H);
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.viewport(0, 0, o.cw, o.ch); gl.clearColor(0, 0, 0, 0);

    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.loop = true; v.preload = 'auto'; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.disablePictureInPicture = true; v.setAttribute('disableremoteplayback', '');
    v.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1';
    var on = false, vivo = false, muerto = false, rq = 0, ult = -1, usaV = 'requestVideoFrameCallback' in v;
    function fallar(e) { if (muerto) return; muerto = true; on = false; try { v.pause(); } catch (x) {} if (o.alFallar) o.alFallar(e); }
    function pinta() {
      if (muerto || v.readyState < 2) return;
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); } catch (e) { fallar(e); return; }
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (o.cuadro) o.cuadro(cv, v.currentTime);
      if (!vivo) { vivo = true; if (o.alVivir) o.alVivir(); }
    }
    function bucleV() { if (!on) { rq = 0; return; } pinta(); rq = v.requestVideoFrameCallback(bucleV); }
    function bucleR() { if (!on) { rq = 0; return; } if (v.currentTime !== ult) { ult = v.currentTime; pinta(); } rq = requestAnimationFrame(bucleR); }
    v.addEventListener('error', function () { fallar(v.error); });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fallar('contexto'); });
    (o.padre || document.body).appendChild(v);
    v.src = o.src;
    return {
      cv: cv, video: v,
      play: function () {
        if (on || muerto) return; on = true;
        var p = v.play(); if (p && p.catch) p.catch(function (e) { if (on) fallar(e); });
        if (!rq) { if (usaV) rq = v.requestVideoFrameCallback(bucleV); else rq = requestAnimationFrame(bucleR); }
        if (v.readyState >= 2) pinta();
      },
      pause: function () { on = false; try { v.pause(); } catch (e) {} },
      vivo: function () { return vivo; }
    };
  };
})();
