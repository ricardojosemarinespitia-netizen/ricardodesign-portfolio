/* Servicios v5 (17 dic 2026): cuatro tarjetas iguales; cada una trae su póster en el HTML y aquí solo se le agrega el video.
   Fuentes según el ancho real: celular (< 768 px) = *-movil (960x720, 4:3, a todo el ancho y sin texto encima);
   tarjeta pequeña = *-720; tarjeta grande o pantalla densa = el de 1280. El video se pide al acercarse, suena solo con la mitad
   de la tarjeta a la vista y se pausa al salir o con la pestaña oculta. Sin bucle propio de rAF (el video lleva su reloj).
   Quieto (reducido, ?estatico, ahorro de datos, celular con poca memoria o sin IntersectionObserver): solo póster. */
!function(){
  var S=document.getElementById('servicios');if(!S)return;
  var H=document.documentElement,cn=navigator.connection,dm=navigator.deviceMemory;
  var M=[].slice.call(S.querySelectorAll('.svc__media[data-n]'));if(!M.length)return;
  var B='assets/web/servicios3d/',V='?v=5';
  var Q=matchMedia('(prefers-reduced-motion: reduce)').matches||H.classList.contains('quieto')||/[?&]estatico/.test(location.search)||!!(cn&&cn.saveData)||/(^|-)2g$/.test((cn&&cn.effectiveType)||'')||(H.classList.contains('ligero')&&dm&&dm<=2)||!('IntersectionObserver' in window);
  if(window.RDCAP)RDCAP.estado('servicios',Q?'póster (modo quieto)':'póster (video al llegar a la vista)');
  if(Q)return;
  var movil=matchMedia('(max-width:767px)');

  function sufijo(m){
    if(movil.matches)return '-movil';
    return m.clientWidth*(window.devicePixelRatio||1)>760?'':'-720';
  }
  function armar(m){
    if(m._v)return m._v;
    var v=document.createElement('video'),suf=sufijo(m);
    v.muted=true;v.loop=true;v.playsInline=true;v.preload='none';v.setAttribute('muted','');v.setAttribute('playsinline','');
    v.setAttribute('aria-hidden','true');v.tabIndex=-1;v.disablePictureInPicture=true;
    v.width=960;v.height=suf==='-movil'?720:540;
    [['mp4','video/mp4'],['webm','video/webm']].forEach(function(t){var s=document.createElement('source');s.src=B+m.getAttribute('data-n')+suf+'.'+t[0]+V;s.type=t[1];v.appendChild(s)});
    v.addEventListener('playing',function(){v.classList.add('vivo');if(window.RDCAP)RDCAP.estado('servicios','video')});
    m.appendChild(v);m._v=v;v.load();return v;
  }
  function sonar(m){var v=armar(m),r=v.play();if(r&&r.catch)r.catch(function(){})}
  function parar(m){if(m._v&&!m._v.paused)m._v.pause()}

  /* cerca: se prepara el video (sin reproducir) una pantalla antes; a la vista (50 %): suena */
  var cerca=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){armar(e.target);cerca.unobserve(e.target)}})},{rootMargin:'60% 0px'});
  var vista=new IntersectionObserver(function(en){en.forEach(function(e){var m=e.target;m._ver=e.isIntersecting;if(m._ver&&!document.hidden)sonar(m);else parar(m)})},{threshold:.5});
  M.forEach(function(m){cerca.observe(m);vista.observe(m)});
  document.addEventListener('visibilitychange',function(){M.forEach(function(m){if(document.hidden)parar(m);else if(m._ver)sonar(m)})});
}();
