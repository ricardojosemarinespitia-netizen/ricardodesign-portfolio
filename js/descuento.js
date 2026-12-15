/* descuento.js — inscripción con 10 % de descuento (cierre del home).
   Sin dependencias, sin red, sin almacenamiento: valida y reenvía nombre y correo al WhatsApp del estudio. */
(function(){
  var s=document.getElementById('descuento');if(!s)return;
  var tg=s.querySelector('.desc__tg'),cuerpo=s.querySelector('.desc__cuerpo'),f=s.querySelector('form'),
      ok=s.querySelector('.desc__listo'),enl=s.querySelector('.desc__wa'),go=s.querySelector('.desc__go'),
      mq=matchMedia('(min-width:901px)'),WA='https://wa.me/573227403983?text=';

  /* Móvil: plegada; escritorio: siempre abierta. El estado inicial lo fija CSS (html.js), aquí solo la semántica. */
  var u=false;
  function abrir(v){s.classList.toggle('abierta',v);tg.setAttribute('aria-expanded',v)}
  function modo(){
    if(mq.matches){tg.disabled=true;abrir(true)}
    else{tg.disabled=false;abrir(u)}
  }
  tg.addEventListener('click',function(){if(!mq.matches){u=!u;abrir(u)}});
  function irA(){if(location.hash==='#descuento'&&!mq.matches){u=true;abrir(true)}}
  addEventListener('hashchange',irA);
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#descuento"]');if(a&&!mq.matches){u=true;abrir(true)}});
  (mq.addEventListener?mq.addEventListener('change',modo):mq.addListener(modo));
  modo();irA();

  var n=f.elements.nombre,c=f.elements.correo,k=f.elements.acepto,b=f.elements.web;
  var RE=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function err(el,msg){
    var e=document.getElementById(el.getAttribute('data-e'));
    e.textContent=msg||'';
    if(msg){el.setAttribute('aria-invalid','true')}else{el.removeAttribute('aria-invalid')}
    return !msg;
  }
  function vNombre(){var v=n.value.replace(/\s+/g,' ').trim();return err(n,v.length<2?'Escribe tu nombre.':'')}
  function vCorreo(){var v=c.value.trim();return err(c,!v?'Escribe tu correo.':(RE.test(v)?'':'Revisa tu correo: debe verse como nombre@dominio.com.'))}
  function vAcepto(){return err(k,k.checked?'':'Marca la casilla para aceptar el tratamiento de tus datos.')}
  n.addEventListener('blur',function(){if(n.value)vNombre()});
  c.addEventListener('blur',function(){if(c.value)vCorreo()});
  [n,c,k].forEach(function(el){el.addEventListener('input',function(){if(el.getAttribute('aria-invalid'))(el===n?vNombre:el===c?vCorreo:vAcepto)()});});
  k.addEventListener('change',function(){if(k.getAttribute('aria-invalid'))vAcepto()});

  f.addEventListener('submit',function(ev){
    ev.preventDefault();
    var a=vNombre(),d=vCorreo(),e=vAcepto();
    if(!(a&&d&&e)){(!a?n:!d?c:k).focus();return}
    if(b&&b.value)return;                       /* honeypot lleno: es un bot, no se envía nada */
    var nom=n.value.replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,80),
        cor=c.value.trim().slice(0,120),
        msg='Hola Ricardo, quiero mi 10 % de descuento. Nombre: '+nom+' Correo: '+cor,
        url=WA+encodeURIComponent(msg);
    go.disabled=true;go.setAttribute('aria-busy','true');go.querySelector('.desc__gt').textContent='Abriendo WhatsApp…';
    enl.href=url;
    f.hidden=true;ok.hidden=false;ok.focus();
    enl.click();                               /* mismo gesto del usuario: el <a> real abre WhatsApp, también en el navegador de Instagram/Facebook */
  });
})();

/* ===== Botón flotante del descuento ("Inscríbete: 10 % de descuento") =====
   Se crea aquí (etapa 2 de la carga, tras el primer pintado). Aparece a los ~6 s o al bajar más de un pliegue; se oculta sobre #contacto
   (donde está la tarjeta) y con el menú abierto; la × lo quita toda la sesión (sessionStorage con try/catch). Enlaza a #descuento. */
(function(){
  var K='rd_dflo_x';
  try{if(sessionStorage.getItem(K))return}catch(e){}
  var meta=document.getElementById('contacto'),tarj=document.getElementById('descuento');
  if(!meta||!tarj||!document.body)return;
  var d=document,w=d.createElement('div');
  w.className='dflo';
  w.innerHTML='<div class="dflo__in"><a class="dflo__a" href="#descuento" aria-label="Empieza con 10 % de descuento. Ir al formulario"><span>Empieza con</span><b>10&nbsp;% de descuento</b></a>'+
    '<button type="button" class="dflo__x" aria-label="Cerrar aviso de descuento"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
  d.body.appendChild(w);
  var listo=false,pasado=false,enMeta=false,menu=false,cerrado=false;
  /* 'pasado': no sale hasta dejar atrás la sección Trabajos (#casos, la segunda de la página); así no compite con el inicio ni con los trabajos */
  function pintar(){var v=listo&&pasado&&!enMeta&&!menu&&!cerrado;w.classList.toggle('dflo--ver',v);d.documentElement.classList.toggle('dflo-on',v)}  /* dflo-on: en móvil el botón de WhatsApp se apila encima */
  setTimeout(function(){listo=true;pintar()},6000);
  var trab=d.getElementById('casos');
  function medir(){var p=trab?trab.getBoundingClientRect().bottom<innerHeight*.5:scrollY>innerHeight*.3;if(!listo&&scrollY>innerHeight*1.1)listo=true;if(p!==pasado||listo)pasado=p;pintar()}
  addEventListener('scroll',medir,{passive:true});medir();
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){enMeta=es[es.length-1].isIntersecting;pintar()},{threshold:0}).observe(meta);
  }
  var panel=d.getElementById('panel'),bm=d.querySelector('.nav__menu');
  function leerMenu(){menu=!!(panel&&panel.classList.contains('abierto'))||!!(bm&&bm.getAttribute('aria-expanded')==='true');pintar()}
  if(panel&&window.MutationObserver){new MutationObserver(leerMenu).observe(panel,{attributes:true,attributeFilter:['class']});leerMenu()}
  w.querySelector('.dflo__x').addEventListener('click',function(){
    cerrado=true;pintar();
    try{sessionStorage.setItem(K,'1')}catch(e){}
    setTimeout(function(){if(w.parentNode)w.parentNode.removeChild(w)},700);
  });
})();

/* ===== Botón flotante de WhatsApp (.wflo) — REGLA DE RICARDO (2026-12-15): nunca desaparece =====
   El <a> está en index.html y siempre es visible (css/descuento.css). Aquí solo se calcula cuánto sube (--wa-sube) cuando algo fijo
   ocupa su esquina: píldora del descuento, aviso o panel de cookies. No volver a agregar condiciones que lo oculten. */
(function(){
  var w=document.querySelector('.wflo');if(!w)return;
  var d=document,h=d.documentElement,t1,t2;
  function colocar(){
    var alto=w.offsetHeight,izq=w.offsetLeft,abajo=w.offsetTop+alto,sube=0;
    [].forEach.call(d.querySelectorAll('.dflo.dflo--ver .dflo__in,.ck.ck--ver,.ck-n.ck--ver,.ck-m.ck--ver .ck-m__c'),function(o){
      var r=o.getBoundingClientRect();
      if(r.height&&r.right>izq-8&&r.left<izq+alto+8&&r.bottom>abajo-alto)sube=Math.max(sube,abajo-r.top+10);
    });
    sube=Math.max(0,Math.min(sube,abajo-alto-8));
    w.style.setProperty('--wa-sube',Math.round(sube)+'px');
  }
  function pedir(){clearTimeout(t1);clearTimeout(t2);t1=setTimeout(colocar,30);t2=setTimeout(colocar,700)}  /* la segunda medida, cuando terminó la entrada del aviso */
  if(window.MutationObserver)new MutationObserver(pedir).observe(h,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',pedir);d.addEventListener('click',pedir);pedir();
})();
