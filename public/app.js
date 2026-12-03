import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';

const sb=createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}});
const DIAS_ARCHIVOS=7;   /* días que se guardan las fotos y audios originales de cada envío */


/* ================= CONFIGURACIÓN (personalice aquí) ================= */
const CONFIG={
  institucion:'[Nombre de la institución]',
  nit:'…', direccion:'…', correo:'…', politica:'/privacidad.html',
  whatsapp:'573006974435',   /* número del proyecto (solo se usa en los enlaces, no se muestra) */
  plazoAnios:10, version:'TV-CI-2026-12',
  youtube:'https://www.youtube.com/playlist?list=PLaWId9HCBl1k',   /* lista o canal de YouTube */
  metaverso:'https://multiverso-mtie-vercel-videos.vercel.app/',   /* Metaverso MTIE (dirección pública) */
  youtubeTitulo:'Trayectorias Vitales 2026 · Seminario del Doctorado en Educación'
};
/* ==================================================================== */
const MEDIOS=[
  ['youtube','YouTube','Video público en el canal institucional; otras personas pueden verlo, compartirlo e insertarlo en sus páginas'],
  ['mtie','Metaverso MTIE','Exhibición de la pieza, sus fotos y su nombre en espacios virtuales 3D y con avatares'],
  ['web','Esta app, sitio web y repositorio institucional','Galería de historias, página del proyecto y archivo digital de acceso abierto'],
  ['redes','Redes sociales institucionales','Facebook, Instagram, TikTok, LinkedIn, X y WhatsApp; video completo, fragmentos y fotos'],
  ['eventos','Eventos y presentaciones','Proyección en clases, ferias, exposiciones y congresos'],
  ['academicas','Publicaciones académicas','Libros, artículos, ponencias e informes, impresos o digitales'],
  ['prensa','Radio, televisión y prensa','Emisión o reseña en medios institucionales o aliados']
];
const CATS=['Casa','Logros','Proyectos','Familia','Lugares','Otro'];
const ESTADOS=[['recibida','Recibida'],['revision','En revisión'],['guion','Guion'],['produccion','Narrativa digital'],['publicada','Publicada'],['archivada','Archivada']];
const DECL=['Soy el autor del relato y lo cuento con mis propias palabras.','Las fotografías son mías, o tengo permiso de su autor para entregarlas.','Entiendo que, una vez publicado en internet, otras personas pueden descargar o compartir el contenido, y que la institución no puede controlar esas copias.','Leí este consentimiento, pude hacer preguntas y participo de forma libre y voluntaria.'];
const PREGUNTAS=['¿De dónde viene? ¿Dónde creció y cómo era ese lugar?','¿Quién o qué le ha inspirado en la vida?','¿De qué logros se siente orgulloso?','¿Qué retos ha enfrentado y cómo los superó?','¿Qué ha aprendido que le gustaría compartir?','¿Quiénes son sus afectos más importantes?'];
const WA='https://wa.me/'+CONFIG.whatsapp;
const YT=/^https:\/\/(www\.|m\.)?youtube\.com\//.test(CONFIG.youtube)?CONFIG.youtube:'';
const ICON_YT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg>';
const canalCard=()=>YT?`<div class="card"><h3>Véalas en YouTube</h3><p>Conozca las narrativas digitales de la lista «${esc(CONFIG.youtubeTitulo)}».</p><a class="btn sm" href="${esc(YT)}" target="_blank" rel="noopener">${ICON_YT} Ver en YouTube</a></div>`:'';

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fecha=ts=>ts?new Date(ts).toLocaleDateString('es-CO',{day:'numeric',month:'short',year:'numeric'}):'';
const hoy=()=>{const d=new Date();return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear()};
const view=$('#view');
let me=null,uid=null,isAdmin=false,authReady=false;
let cur='inicio',pubs=[],pubsLoaded=false,envios=[],enviosLoaded=false,miEnvio=null,miEnvioLoaded=false;
let detalle=null,adminTab='envios',adminSel=null;

function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.display='none',3800)}
const ICON={
  pen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4l6 6-11 11H3v-6z"/><path d="M12 6l6 6"/></svg>',
  mic:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  wa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/></svg>'
};

/* ---------- Ruteo ---------- */
const ROUTES=['inicio','contar','historias','metaverso','admin'];
function route(){
  let r=location.hash.slice(1)||'inicio';
  if(!ROUTES.includes(r))r='inicio';
  if(r==='admin'&&!isAdmin)r=authReady?'inicio':r;
  if(r!==cur){cerrarHistoria();adminSel=null}
  cur=r;if(r==='admin'&&isAdmin&&!adminSel)cargarAdmin();
  $$('.tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.go===r?'page':'false'));
  RENDER[r]();
}
$$('.tabs button').forEach(b=>b.addEventListener('click',()=>{cerrarHistoria();adminSel=null;if(location.hash==='#'+b.dataset.go)route();else location.hash=b.dataset.go;window.scrollTo(0,0)}));
addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});

/* ---------- INICIO ---------- */
function renderInicio(){
  view.innerHTML=`
  <section class="hero">
    <img class="hero-img" src="portada.jpg" alt="Logo de Trayectorias Vitales: una mariposa amarilla y una línea punteada sobre un bosque de noche">
    <div class="hero-txt">
      <h1>Su historia tiene mucho valor</h1>
      <p>Cuéntenos, con sus propias palabras, de dónde viene, qué le ha inspirado, sus logros, retos y afectos. Será fácil, divertido y rápido.</p>
      <a class="btn" href="#contar">Contar mi historia</a>
    </div>
  </section>
  <section class="band">
    <h2>Así de sencillo</h2>
    <ol class="steps">
      <li><span class="n">1</span><div><b>Cuente su historia</b><br><span class="muted">Escriba un texto breve (una página) o grabe un audio, como si se lo narrara a un amigo.</span></div></li>
      <li><span class="n">2</span><div><b>Comparta fotografías</b><br><span class="muted">De su casa, sus logros, su familia o los lugares importantes para usted.</span></div></li>
      <li><span class="n">3</span><div><b>Firme el consentimiento</b><br><span class="muted">Usted elige dónde se publica. Nosotros hacemos el resto.</span></div></li>
    </ol>
  </section>
  <section class="band" style="padding-top:0">
    <h3>Ideas para empezar</h3>
    <ul class="chips"><li>De dónde viene</li><li>Qué le ha inspirado</li><li>Logros</li><li>Retos</li><li>Aprendizajes</li><li>Afectos</li></ul>
  </section>
  <section class="band" style="padding-top:0">
    ${ejemplos()}
    ${canalCard()}
    ${MTIE?`<div class="card"><h3>Conozca el Metaverso MTIE</h3><p>Recorra en 3D el laboratorio virtual donde también se exhiben las historias de Trayectorias Vitales.</p><div class="row"><a class="btn sm" href="#metaverso">Conocerlo</a><a class="btn sec sm" href="${esc(MTIE)}" target="_blank" rel="noopener">Entrar ahora</a></div></div>`:''}
    <div class="card">
      <h3>¿Prefiere WhatsApp?</h3>
      <p>Envíenos su audio por WhatsApp y nosotros hacemos el resto. Igual necesitará firmar el consentimiento en esta app.</p>
      <a class="btn sec sm" href="${WA}?text=${encodeURIComponent('Hola, quiero enviar mi audio para Trayectorias Vitales')}" target="_blank" rel="noopener">${ICON.wa} Abrir WhatsApp</a>
    </div>
    <div class="card">
      <h3>¿Conversamos antes?</h3>
      <p>Con gusto le acompañamos en un encuentro virtual o compartiendo un café, como prefiera.</p>
      <a class="btn sec sm" href="${WA}?text=${encodeURIComponent('Hola, me gustaría conversar sobre Trayectorias Vitales antes de contar mi historia')}" target="_blank" rel="noopener">Agendar un café o encuentro</a>
    </div>
    <p class="small muted" style="text-align:center;margin-top:18px"><a href="/privacidad.html">Política de privacidad</a></p>
  </section>`;
}
function ejemplos(){return `
  <details><summary>Ver un ejemplo de texto</summary>
    <p class="small muted">Texto de ejemplo, de una persona ficticia, para que vea la extensión y el estilo.</p>
    <div class="ej"><p>Me llamo Rosa Elena y nací en una vereda de San Gil, entre cafetales y caminos de herradura. Mi mamá me enseñó a leer con las cartas que le escribía mi papá desde Bogotá.</p><p>A los diecisiete años me vine a Bucaramanga a trabajar en una panadería y, por las noches, terminé el bachillerato. Había días en que llegaba a clase con harina en el pelo y sueño en los ojos.</p><p>Lo que más me ha inspirado es ver crecer a mis tres hijos. Hoy tengo mi propia panadería en el barrio, donde trabajan cuatro vecinas. Mi mayor logro no es el negocio: es haber aprendido que nadie sale adelante solo.</p><p>Si tuviera que dejar un mensaje, diría: empiece con lo que tiene, que el camino se va haciendo.</p></div>
  </details>`}

/* ---------- CONTAR: estado del asistente ---------- */
const blank=()=>({step:1,d:{nombre:'',tipo:'CC',numero:'',exp:'',ciudad:'',cel:'',correo:'',comunidad:''},modalidad:'',texto:'',audio:null,audioUrl:'',fotos:[],terceros:false,
  c:{medios:{},credito:'completo',seud:'',ia:false,sens:'',decl:[false,false,false,false],menor:false,rep:{nombre:'',doc:'',par:''},escuchado:false,ciudad:''},firma:'',errs:[],enviando:false,done:null,editar:false});
let S=blank();
try{const b=JSON.parse(localStorage.getItem('tv-borrador')||'null');if(b){Object.assign(S.d,b.d||{});S.texto=b.texto||'';S.modalidad=b.modalidad==='audio'?'':(b.modalidad||'');if(b.c){Object.assign(S.c,b.c);S.c.decl=[false,false,false,false]}}}catch(e){}
let tB;function borrador(){clearTimeout(tB);tB=setTimeout(()=>{try{localStorage.setItem('tv-borrador',JSON.stringify({d:S.d,texto:S.texto,modalidad:S.modalidad,c:{medios:S.c.medios,credito:S.c.credito,seud:S.c.seud,ia:S.c.ia,sens:S.c.sens,ciudad:S.c.ciudad}}))}catch(e){}},500)}
const getP=p=>p.split('.').reduce((o,k)=>o?.[k],S);
function setP(p,v){const ks=p.split('.');let o=S;for(let i=0;i<ks.length-1;i++)o=o[ks[i]];o[ks[ks.length-1]]=v}
function bind(root){
  $$('[data-b]',root).forEach(el=>{
    const p=el.dataset.b,v=getP(p);
    if(el.type==='checkbox')el.checked=!!v;else if(el.type==='radio')el.checked=v===el.value;else el.value=v??'';
    const ev=(el.type==='checkbox'||el.type==='radio'||el.tagName==='SELECT')?'change':'input';
    el.addEventListener(ev,()=>{setP(p,el.type==='checkbox'?el.checked:el.value);borrador();if(el.dataset.re!==undefined)renderContar();else if(p==='texto')contar()});
  });
}
const palabras=t=>(t.trim().match(/\S+/g)||[]).length;
function contar(){const n=palabras(S.texto),e=$('#cnt');if(e)e.textContent=n+' palabras'+(n<60?' · escriba al menos 60':n>500?' · intente resumir a una página':' · ¡va muy bien!')}

function renderContar(){
  if(!authReady){view.innerHTML=`<section class="band"><p class="muted">Cargando…</p></section>`;return}
  if(!uid){return renderIngreso()}
  if(S.done){return renderGracias()}
  if(!miEnvioLoaded){view.innerHTML=`<section class="band"><p class="muted">Revisando si ya envió su historia…</p></section>`;return}
  if(miEnvio&&!S.editar){return renderMiEstado()}
  const T=['Sus datos','Su historia','Sus fotografías','Consentimiento','Revisar y enviar'];
  view.innerHTML=`<section class="band">
    <div class="prog"><span>Paso ${S.step} de 5</span><span class="bar"><i style="width:${S.step*20}%"></i></span></div>
    <h2>${T[S.step-1]}</h2>
    <div id="paso"></div>
    ${S.errs.length?`<div class="err" role="alert">Revise antes de continuar:<ul>${S.errs.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`:''}
    <div class="nav2">${S.step>1?'<button class="btn sec" id="atras">Atrás</button>':''}${S.step<5?'<button class="btn" id="sig">Continuar</button>':`<button class="btn" id="enviar" ${S.enviando?'disabled':''}>Enviar mi historia</button>`}</div>
    <div id="subida"></div>
  </section>`;
  const P=$('#paso');P.innerHTML=[paso1,paso2,paso3,paso4,paso5][S.step-1]();bind(P);
  [null,null,wire3,wire4,null][S.step-1]?.(P);if(S.step===2)wire2(P);
  $('#atras')?.addEventListener('click',()=>{S.errs=[];S.step--;renderContar();scrollTo(0,0)});
  $('#sig')?.addEventListener('click',()=>{S.errs=validar(S.step);if(!S.errs.length){S.step++;scrollTo(0,0)}renderContar();if(S.errs.length)$('.err')?.scrollIntoView({block:'center'})});
  $('#enviar')?.addEventListener('click',enviar);
}
function paso1(){return `
  <p class="muted">Así sabremos cómo darle crédito y cómo contactarle. Los campos con <span class="req">*</span> son obligatorios.</p>
  <label class="f" for="f-nom">Nombres y apellidos <span class="req">*</span></label><input id="f-nom" type="text" autocomplete="name" data-b="d.nombre">
  <label class="f" for="f-tipo">Tipo de documento</label><select id="f-tipo" data-b="d.tipo"><option value="CC">Cédula de ciudadanía</option><option value="TI">Tarjeta de identidad</option><option value="CE">Cédula de extranjería</option><option value="PPT">Permiso por protección temporal</option><option value="PA">Pasaporte</option></select>
  <label class="f" for="f-num">Número de documento <span class="req">*</span></label><input id="f-num" type="text" inputmode="numeric" data-b="d.numero">
  <label class="f" for="f-exp">Lugar de expedición</label><input id="f-exp" type="text" data-b="d.exp">
  <label class="f" for="f-ciu">Ciudad de residencia <span class="req">*</span></label><input id="f-ciu" type="text" autocomplete="address-level2" data-b="d.ciudad">
  <label class="f" for="f-cel">Celular / WhatsApp <span class="req">*</span></label><input id="f-cel" type="tel" autocomplete="tel" inputmode="tel" data-b="d.cel">
  <label class="f" for="f-mail">Correo electrónico <small>(opcional)</small></label><input id="f-mail" type="email" autocomplete="email" data-b="d.correo">
  <label class="f" for="f-com">Comunidad, programa o vínculo con la institución</label><input id="f-com" type="text" data-b="d.comunidad">`}
function paso2(){
  const m=S.modalidad;
  return `<p class="muted">Elija cómo prefiere contarla. No tiene que ser escritor: basta con contarla como si se la narrara a un amigo.</p>
  <div class="pick" role="group" aria-label="Cómo contar su historia">
    <button data-m="texto" aria-pressed="${m==='texto'}">${ICON.pen}Escribir un texto</button>
    <button data-m="audio" aria-pressed="${m==='audio'}">${ICON.mic}Subir o grabar un audio</button>
    <button data-m="whatsapp" aria-pressed="${m==='whatsapp'}">${ICON.wa}Enviar audio por WhatsApp</button>
  </div>
  <details style="margin-top:14px"><summary>Preguntas que le pueden ayudar</summary><ul>${PREGUNTAS.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></details>
  ${m==='texto'?`<label class="f" for="f-txt">Su historia <small>(una página, unas 250 a 450 palabras)</small></label>
    <textarea id="f-txt" data-b="texto" placeholder="Me llamo… y nací en…"></textarea>
    <p class="small muted" id="cnt" aria-live="polite"></p>${ejemplos().split('</details>')[0]}</details>`:''}
  ${m==='audio'?`<p style="margin-top:14px">Puede grabar ahora con la grabadora de su celular o elegir un audio que ya tenga, también uno de WhatsApp. Tamaño máximo: 20 MB (unos 20 minutos).</p>
    <label class="drop">${S.audio?'Cambiar audio':'Elegir o grabar audio'}<input type="file" id="f-aud" accept="audio/*,.opus,.ogg,.m4a,.mp3,.aac,.wav,.amr,.webm"></label>
    ${S.audio?`<div class="card" style="margin-top:12px"><b>${esc(S.audio.name)}</b> <span class="muted small">${(S.audio.size/1048576).toFixed(1)} MB</span><audio controls src="${S.audioUrl}" style="width:100%;margin-top:8px"></audio></div>`:''}`:''}
  ${m==='whatsapp'?`<div class="card" style="margin-top:14px"><p>Toque el botón para abrir el chat del proyecto y envíe su audio. Indique su nombre completo para que podamos unirlo a este registro.</p><a class="btn" href="${WA}?text=${encodeURIComponent('Hola, envío mi audio para Trayectorias Vitales. Mi nombre es '+(S.d.nombre||''))}" target="_blank" rel="noopener">${ICON.wa} Abrir WhatsApp</a><p class="small muted" style="margin-top:10px">Después continúe aquí para subir sus fotos y firmar el consentimiento.</p></div>`:''}`}
function wire2(P){
  $$('[data-m]',P).forEach(b=>b.addEventListener('click',()=>{S.modalidad=b.dataset.m;borrador();renderContar()}));
  contar();
  $('#f-aud',P)?.addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;if(f.size>20*1048576){toast('El audio supera 20 MB. Envíelo por WhatsApp.');return}if(S.audioUrl)URL.revokeObjectURL(S.audioUrl);S.audio=f;S.audioUrl=URL.createObjectURL(f);renderContar()});
}
function paso3(){return `<p class="muted">Las imágenes le darán vida a su narrativa: su casa, sus logros, sus proyectos, su familia o los lugares importantes. Suba entre 1 y 15.</p>
  <label class="drop">Agregar fotografías<input type="file" id="f-fot" accept="image/*" multiple></label>
  <p class="small muted">${S.fotos.length} de 15 fotos</p>
  <div class="thumbs">${S.fotos.map((f,i)=>`<div class="thumb"><img src="${f.url}" alt="Foto ${i+1}"><div>
    <label class="sr" for="fc${i}">Categoría de la foto ${i+1}</label><select id="fc${i}" data-fi="${i}" data-k="cat">${CATS.map(c=>`<option ${c===f.cat?'selected':''}>${c}</option>`).join('')}</select>
    <label class="sr" for="fp${i}">Descripción de la foto ${i+1}</label><input id="fp${i}" type="text" data-fi="${i}" data-k="pie" placeholder="¿Qué muestra? (opcional)" value="${esc(f.pie)}" style="margin-top:6px" maxlength="140">
    <button class="linkbtn x" data-del="${i}">Quitar foto</button></div></div>`).join('')}</div>
  <label class="chk"><input type="checkbox" data-b="terceros"><span>En mis fotos aparecen otras personas reconocibles. <span class="muted small">El equipo le enviará el Anexo A para que firmen su autorización; si no la dan, se difumina su rostro o no se usa la foto.</span></span></label>`}
function wire3(P){
  $('#f-fot',P).addEventListener('change',e=>{const fs=[...e.target.files];let n=0;for(const f of fs){if(S.fotos.length>=15){toast('Máximo 15 fotografías.');break}if(!/^image\//.test(f.type)&&!/\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name))continue;S.fotos.push({file:f,url:URL.createObjectURL(f),cat:'Familia',pie:''});n++}renderContar()});
  $$('[data-fi]',P).forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{S.fotos[+el.dataset.fi][el.dataset.k]=el.value}));
  $$('[data-del]',P).forEach(b=>b.addEventListener('click',()=>{const f=S.fotos.splice(+b.dataset.del,1)[0];URL.revokeObjectURL(f.url);renderContar()}));
}
function paso4(){const C=CONFIG;return `
  <p>Con este consentimiento usted autoriza, de forma libre, voluntaria y gratuita, a <b>${esc(C.institucion)}</b> a usar su relato, su voz, su imagen y sus fotografías para producir y difundir su narrativa digital. Usted elige los medios y puede cambiar de opinión en cualquier momento.</p>
  <details><summary>1. Sobre el proyecto y el responsable</summary><p>Trayectorias Vitales reconoce y comparte historias de vida de la comunidad. Con su texto o audio y sus fotografías, el equipo escribe un guion y produce una narrativa digital (video con su voz o una locución, sus imágenes y música).</p><p class="small">Responsable: ${esc(C.institucion)}, NIT ${esc(C.nit)}, ${esc(C.direccion)}, correo ${esc(C.correo)}, <a href="${WA}" target="_blank" rel="noopener">WhatsApp del proyecto</a>.</p></details>
  <details><summary>2. Qué puede hacer la institución con su material</summary><ol><li>Transcribir su audio y editar su texto para escribir el guion, sin cambiar el sentido de lo que usted contó.</li><li>Producir la narrativa digital: montaje, locución, música, subtítulos y traducción.</li><li>Publicar la pieza final y fragmentos de ella, solo en los medios que usted marque con «Sí».</li><li>Conservar el material en el archivo del proyecto con fines de memoria, docencia e investigación.</li></ol><p>Es una <b>licencia gratuita y no exclusiva</b>: usted sigue siendo el autor y dueño de su historia.</p></details>
  <details><summary>3. Condiciones de la licencia</summary><ul><li><b>Sin fines de lucro.</b> No se venderá ni se usará en publicidad comercial; otro uso requiere nueva autorización escrita.</li><li><b>Territorio y plazo.</b> Mundial, por ${C.plazoAnios} años desde la firma, salvo que la revoque antes.</li><li><b>Medios nuevos.</b> No cubre medios distintos a los de la lista; para otros se le pedirá permiso de nuevo.</li><li><b>Crédito y respeto.</b> Su nombre aparecerá como usted lo indique. Nada se editará de forma que altere su historia o afecte su honra.</li><li><b>Gratuidad.</b> No recibe pago ni paga nada por participar.</li></ul></details>
  <details><summary>4. Sus datos personales y sus derechos</summary><p>Según la Ley 1581 de 2012 y el Decreto 1377 de 2013, usted autoriza de manera previa, expresa e informada el tratamiento de sus datos de identificación y contacto, su relato, su imagen y su voz, solo para las finalidades de este documento.</p><p>Plataformas como YouTube y algunas redes guardan la información en servidores fuera de Colombia; al autorizarlas, acepta esa transferencia.</p><p>Usted puede conocer, actualizar y rectificar sus datos; pedir prueba de esta autorización; saber cómo se han usado; revocarla o pedir que se borren; consultarlos gratis y quejarse ante la Superintendencia de Industria y Comercio. Escriba a ${esc(C.correo)} o al <a href="${WA}" target="_blank" rel="noopener">WhatsApp del proyecto</a>. Las consultas se responden en máximo 10 días hábiles y los reclamos en máximo 15. Política de tratamiento: <a href="${esc(C.politica)}" target="_blank" rel="noopener">ver política de privacidad</a>.</p></details>
  <details><summary>5. Menores de edad y cómo retirar su autorización</summary><p>Si el participante es menor de 18 años, firma su madre, padre o representante legal, después de escuchar su opinión. Prima el interés superior del menor: no se publican datos que permitan ubicarlo.</p><p>Puede revocar la autorización, total o parcialmente, por los canales anteriores. En 15 días hábiles la institución retirará la pieza de sus canales propios. Los usos ya hechos no se pueden deshacer, y la institución no controla las copias que terceros hayan hecho en internet. Participar es voluntario y retirarse no tiene consecuencias.</p></details>

  <h3 style="margin-top:22px">¿Dónde autoriza publicar su historia?</h3>
  <p class="small muted">Marque Sí o No en cada medio.</p>
  ${MEDIOS.map(([k,n,d])=>`<div class="medio"><div><b>${n}</b><span>${d}</span></div><div class="seg" role="radiogroup" aria-label="${n}"><label>Sí<input type="radio" name="m-${k}" value="si" data-b="c.medios.${k}"></label><label>No<input type="radio" name="m-${k}" value="no" data-b="c.medios.${k}"></label></div></div>`).join('')}

  <h3 style="margin-top:22px">¿Cómo desea aparecer en los créditos?</h3>
  <label class="chk"><input type="radio" name="cred" value="completo" data-b="c.credito" data-re><span>Con mi nombre completo</span></label>
  <label class="chk"><input type="radio" name="cred" value="pila" data-b="c.credito" data-re><span>Solo con mi nombre de pila</span></label>
  <label class="chk"><input type="radio" name="cred" value="seud" data-b="c.credito" data-re><span>Con un seudónimo</span></label>
  ${S.c.credito==='seud'?'<label class="f" for="f-seud">Seudónimo</label><input id="f-seud" type="text" data-b="c.seud" maxlength="60">':''}

  <h3 style="margin-top:22px">Datos sensibles</h3>
  <p class="small">Su imagen y su voz son datos biométricos, y su historia puede incluir información sobre salud, creencias u origen. La ley los considera sensibles y <b>usted no está obligado a autorizar su tratamiento</b>.</p>
  <div class="seg" role="radiogroup" aria-label="Autoriza datos sensibles"><label>Sí autorizo<input type="radio" name="sens" value="si" data-b="c.sens"></label><label>No autorizo<input type="radio" name="sens" value="no" data-b="c.sens"></label></div>
  ${S.c.sens==='no'?'<p class="small muted" style="margin-top:8px">Entendido. El equipo le contactará para acordar cómo producir su pieza sin su imagen o su voz (por ejemplo, con locución y fotos de lugares).</p>':''}

  <h3 style="margin-top:22px">Inteligencia artificial</h3>
  <p class="small">Se pueden usar herramientas de transcripción automática. Su voz y su imagen no se usarán para crear voces, rostros o avatares generados por inteligencia artificial, salvo que lo autorice aquí.</p>
  <label class="chk"><input type="checkbox" data-b="c.ia"><span>Sí autorizo crear un avatar o voz sintética a partir de mi imagen o mi voz para el metaverso MTIE.</span></label>

  <h3 style="margin-top:22px">Declaraciones</h3>
  ${DECL.map((t,i)=>`<label class="chk"><input type="checkbox" data-b="c.decl.${i}"><span>${t}</span></label>`).join('')}

  <h3 style="margin-top:22px">¿El participante es menor de edad?</h3>
  <label class="chk"><input type="checkbox" data-b="c.menor" data-re><span>Sí, el participante tiene menos de 18 años.</span></label>
  ${S.c.menor?`<div class="card"><p class="small">Firma la madre, el padre o el representante legal.</p>
    <label class="f" for="r-n">Nombre del representante legal</label><input id="r-n" type="text" data-b="c.rep.nombre">
    <label class="f" for="r-d">Documento</label><input id="r-d" type="text" data-b="c.rep.doc">
    <label class="f" for="r-p">Parentesco</label><input id="r-p" type="text" data-b="c.rep.par">
    <label class="chk"><input type="checkbox" data-b="c.escuchado"><span>Se escuchó la opinión del menor y está de acuerdo con participar.</span></label></div>`:''}

  <h3 style="margin-top:22px">Firma</h3>
  <label class="f" for="f-cf">Ciudad de firma</label><input id="f-cf" type="text" data-b="c.ciudad">
  <p class="small muted" style="margin-top:12px">Fecha: ${hoy()}. Firme con el dedo dentro del recuadro${S.c.menor?' (firma el representante legal)':''}. La firma electrónica tiene la misma validez que la manuscrita (Ley 527 de 1999).</p>
  <div class="firma"><canvas id="pad" aria-label="Área de firma"></canvas><span class="lin"></span><span class="ph">Firme aquí</span></div>
  <button class="linkbtn" id="borrar-firma">Borrar firma</button>`}
function wire4(P){
  const cv=$('#pad',P),box=cv.parentElement,ctx=cv.getContext('2d');let draw=false,trazos=0;
  const r=box.getBoundingClientRect(),dpr=window.devicePixelRatio||1;cv.width=r.width*dpr;cv.height=r.height*dpr;ctx.scale(dpr,dpr);
  ctx.lineWidth=2.6;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#1b1030';
  if(S.firma){const im=new Image();im.onload=()=>ctx.drawImage(im,0,0,r.width,r.height);im.src=S.firma}
  const pos=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  cv.addEventListener('pointerdown',e=>{draw=true;cv.setPointerCapture(e.pointerId);const[x,y]=pos(e);ctx.beginPath();ctx.moveTo(x,y);trazos++});
  cv.addEventListener('pointermove',e=>{if(!draw)return;const[x,y]=pos(e);ctx.lineTo(x,y);ctx.stroke()});
  const fin=()=>{if(!draw)return;draw=false;S.firma=cv.toDataURL('image/png')};
  cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);
  $('#borrar-firma',P).addEventListener('click',()=>{ctx.clearRect(0,0,cv.width,cv.height);S.firma=''});
}
function paso5(){const d=S.d,c=S.c;return `
  <p class="muted">Revise que todo esté bien. Puede volver atrás para corregir.</p>
  <div class="card"><h3>Sus datos</h3><dl class="kv"><dt>Nombre</dt><dd>${esc(d.nombre)}</dd><dt>Documento</dt><dd>${esc(d.tipo)} ${esc(d.numero)}</dd><dt>Ciudad</dt><dd>${esc(d.ciudad)}</dd><dt>Celular</dt><dd>${esc(d.cel)}</dd>${d.correo?`<dt>Correo</dt><dd>${esc(d.correo)}</dd>`:''}</dl></div>
  <div class="card"><h3>Su historia</h3><p>${S.modalidad==='texto'?esc(palabras(S.texto))+' palabras escritas':S.modalidad==='audio'?'Audio: '+esc(S.audio?.name):'Enviará el audio por WhatsApp'}</p><p>${S.fotos.length} fotografía${S.fotos.length===1?'':'s'}</p></div>
  <div class="card"><h3>Consentimiento</h3><p class="small">Medios autorizados: ${esc(MEDIOS.filter(m=>c.medios[m[0]]==='si').map(m=>m[1]).join(', ')||'ninguno')}</p><p class="small">Crédito: ${c.credito==='completo'?'nombre completo':c.credito==='pila'?'nombre de pila':'seudónimo «'+esc(c.seud)+'»'} · Datos sensibles: ${c.sens==='si'?'autorizados':'no autorizados'}</p>${S.firma?`<img src="${S.firma}" alt="Su firma" style="width:100%;max-width:280px;background:#fff;border-radius:10px">`:''}</div>`}

function validar(n){
  const e=[],d=S.d,c=S.c;
  if(n===1){if(d.nombre.trim().length<5)e.push('Escriba su nombre completo.');if(!/^[A-Za-z0-9.-]{4,}$/.test(d.numero.trim()))e.push('Escriba un número de documento válido.');if(!d.ciudad.trim())e.push('Escriba su ciudad de residencia.');if((d.cel.match(/\d/g)||[]).length<7)e.push('Escriba un número de celular válido.');if(d.correo&&!/^\S+@\S+\.\S+$/.test(d.correo))e.push('Revise el correo electrónico.')}
  if(n===2){if(!S.modalidad)e.push('Elija cómo quiere contar su historia.');if(S.modalidad==='texto'&&palabras(S.texto)<60)e.push('Su texto necesita al menos 60 palabras.');if(S.modalidad==='audio'&&!S.audio)e.push('Elija o grabe su audio.')}
  if(n===3){if(!S.fotos.length)e.push('Agregue al menos una fotografía.')}
  if(n===4){const f=MEDIOS.filter(m=>!c.medios[m[0]]);if(f.length)e.push('Marque Sí o No en: '+f.map(m=>m[1]).join(', ')+'.');if(c.credito==='seud'&&!c.seud.trim())e.push('Escriba su seudónimo.');if(!c.sens)e.push('Indique si autoriza el tratamiento de datos sensibles.');if(c.decl.some(x=>!x))e.push('Marque todas las declaraciones.');if(c.menor&&(!c.rep.nombre.trim()||!c.rep.doc.trim()||!c.rep.par.trim()))e.push('Complete los datos del representante legal.');if(c.menor&&!c.escuchado)e.push('Confirme que se escuchó la opinión del menor.');if(!c.ciudad.trim())e.push('Escriba la ciudad de firma.');if(!S.firma)e.push('Firme dentro del recuadro.')}
  return e;
}

/* ---------- Ingreso ---------- */
function renderIngreso(){
  view.innerHTML=`<section class="band"><h2>Contar mi historia</h2>
  <p>Para guardar su historia de forma segura, primero ingrese. Solo toma un momento.</p>
  <button class="btn wide" id="g-in">Ingresar con Google</button>
  <div class="card" style="margin-top:18px"><h3>O reciba un enlace en su correo</h3><p class="small muted">Le enviamos un enlace; ábralo en este mismo celular y navegador para quedar dentro, sin contraseña.</p>
  <label class="f" for="in-mail">Su correo electrónico</label><input id="in-mail" type="email" autocomplete="email">
  <button class="btn sec wide" id="mail-in" style="margin-top:12px">Enviarme el enlace</button><div id="in-msg"></div></div>
  <p class="small muted">¿Prefiere no crear cuenta? <a href="${WA}" target="_blank" rel="noopener">Envíenos su audio por WhatsApp</a>.</p></section>`;
  const destino=()=>{try{localStorage.setItem('tv-next',location.hash.slice(1)||'contar')}catch(e){}};
  $('#g-in').addEventListener('click',async()=>{destino();const{error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});if(error)toast('No se pudo ingresar con Google. Intente con su correo.')});
  $('#mail-in').addEventListener('click',async()=>{const m=$('#in-mail').value.trim(),box=$('#in-msg');if(!/^\S+@\S+\.\S+$/.test(m)){box.innerHTML='<div class="err">Escriba un correo válido.</div>';return}
    destino();const b=$('#mail-in');b.disabled=true;
    const{error}=await sb.auth.signInWithOtp({email:m,options:{emailRedirectTo:location.origin+'/'}});b.disabled=false;
    box.innerHTML=error?'<div class="err">No se pudo enviar el enlace. Intente más tarde o ingrese con Google.</div>':`<div class="okbox" style="margin-top:12px">Le enviamos un enlace a <b>${esc(m)}</b>. Ábralo desde este mismo celular. Si no lo ve, revise el correo no deseado.</div>`});
}

/* ---------- Envío ---------- */
async function subirPriv(blob,type,path){const{error}=await sb.storage.from('envios').upload(path,blob,{contentType:type,upsert:false});if(error)throw error;return{path}}
async function subirPub(blob,type,path){const{error}=await sb.storage.from('publicas').upload(path,blob,{contentType:type,upsert:false});if(error)throw error;return{path,url:sb.storage.from('publicas').getPublicUrl(path).data.publicUrl}}
async function comprimir(file){const url=URL.createObjectURL(file);try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));const cv=document.createElement('canvas');cv.width=Math.round(img.naturalWidth*k);cv.height=Math.round(img.naturalHeight*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);return await new Promise((res,rej)=>cv.toBlob(b=>b?res(b):rej(new Error('blob')),'image/jpeg',.82))}finally{URL.revokeObjectURL(url)}}
const EXT={'audio/ogg':'ogg','audio/mp4':'m4a','audio/mpeg':'mp3','audio/aac':'aac','audio/wav':'wav','audio/amr':'amr','audio/webm':'webm','audio/x-m4a':'m4a'};
const mimeAudio=f=>f.type||({opus:'audio/ogg',ogg:'audio/ogg',m4a:'audio/mp4',mp3:'audio/mpeg',aac:'audio/aac',wav:'audio/wav',amr:'audio/amr',webm:'audio/webm'}[(f.name.split('.').pop()||'').toLowerCase()]||'audio/mpeg');
async function enviar(){
  S.errs=[1,2,3,4].flatMap(validar);if(S.errs.length){renderContar();return}
  S.enviando=true;renderContar();
  const total=1+S.fotos.length+(S.modalidad==='audio'?1:0);let hecho=0;const ts=Date.now(),base=uid+'/'+ts+'-';
  const prog=t=>{const el=$('#subida');if(el)el.innerHTML=`<div class="card" style="margin-top:14px" aria-live="polite"><b>${esc(t)}</b><div class="bar" style="margin-top:8px"><i style="width:${Math.round(hecho/total*100)}%"></i></div><p class="small muted" style="margin:8px 0 0">No cierre la app mientras se envía.</p></div>`};
  try{
    const fotos=[];
    for(const [i,f] of S.fotos.entries()){prog(`Subiendo foto ${i+1} de ${S.fotos.length}…`);let b;try{b=await comprimir(f.file)}catch(e){throw{code:'foto',message:`La foto ${i+1} no se pudo leer. Use fotos en formato JPG o PNG.`}}const r=await subirPriv(b,'image/jpeg',`${base}foto${i+1}.jpg`);fotos.push({...r,cat:f.cat,pie:f.pie.slice(0,140)});hecho++}
    let audio=null;
    if(S.modalidad==='audio'){prog('Subiendo su audio… puede tardar unos minutos');const mime=mimeAudio(S.audio);const r=await subirPriv(S.audio,mime,`${base}audio.${EXT[mime]||'audio'}`);audio={...r,mime,nombre:S.audio.name.slice(0,120),bytes:S.audio.size};hecho++}
    prog('Guardando su registro y su consentimiento…');
    const rad='TV-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
    const c=S.c,ahora=Date.now();
    const row={uid,radicado:rad,creado:ahora,actualizado:ahora,estado:'recibida',nota:'',d:{...S.d},modalidad:S.modalidad,texto:S.modalidad==='texto'?S.texto.slice(0,20000):'',audio,fotos,terceros:!!S.terceros,
      archivos_hasta:ahora+DIAS_ARCHIVOS*864e5,archivos_borrados:false,
      consentimiento:{version:CONFIG.version,fecha:hoy(),ts:ahora,ciudad:c.ciudad,medios:Object.fromEntries(MEDIOS.map(m=>[m[0],c.medios[m[0]]==='si'])),credito:c.credito,seud:c.seud,ia:!!c.ia,sensibles:c.sens==='si',declaraciones:true,menor:!!c.menor,rep:c.menor?{...c.rep}:null,escuchado:!!c.escuchado,firma:S.firma,plazoAnios:CONFIG.plazoAnios,institucion:CONFIG.institucion,correoCuenta:me?.email||''}};
    const{error}=await sb.from('envios').upsert(row);if(error)throw error;hecho++;
    S.fotos.forEach(f=>URL.revokeObjectURL(f.url));
    try{localStorage.removeItem('tv-borrador')}catch(e){}
    miEnvio={...row,id:uid};
    const done={radicado:rad};S=blank();S.done=done;renderContar();scrollTo(0,0);
  }catch(e){
    console.error(e);S.enviando=false;
    const t=String(e?.message||e?.statusCode||'');
    const m=e?.code==='foto'?e.message:/exceeded|too large|413/i.test(t)?'Un archivo es demasiado grande (máximo 20 MB).':/row-level|policy|403|401|JWT/i.test(t)?'No tiene permiso para enviar. Cierre sesión, vuelva a ingresar e intente de nuevo.':'No se pudo enviar. Revise su conexión e intente de nuevo.';
    S.errs=[m,'Detalle técnico: '+(e?.message||e?.error||e?.statusCode||String(e))];renderContar();
  }
}

function renderGracias(){
  view.innerHTML=`<section class="band"><div class="okbox"><h2>¡Gracias por compartir su historia!</h2><p>La recibimos con mucho cariño. Estamos seguros de que disfrutará el proceso.</p><p>Su número de radicado es <b>${esc(S.done.radicado)}</b>. Guárdelo por si necesita consultarnos.</p></div>
  <div class="card" style="margin-top:14px"><h3>¿Qué sigue?</h3><p>El equipo revisará su material, escribirá el guion y producirá su narrativa digital. Le contactaremos por WhatsApp antes de publicar.</p><a class="btn sec sm" href="${WA}" target="_blank" rel="noopener">${ICON.wa} Escribirnos</a></div>
  <button class="btn wide" id="ver">Ver el estado de mi historia</button></section>`;
  $('#ver').addEventListener('click',()=>{S.done=null;renderContar()});
}
function renderMiEstado(){
  const e=miEnvio,i=ESTADOS.findIndex(x=>x[0]===e.estado);
  view.innerHTML=`<section class="band"><h2>Su historia</h2>
  <div class="card"><p>Radicado <b>${esc(e.radicado)}</b> · enviado el ${esc(fecha(e.creado))}</p>
  <ol class="steps">${ESTADOS.slice(0,5).map(([k,n],j)=>`<li><span class="n" style="${j>i?'background:var(--line);color:var(--muted)':''}">${j<i?'✓':j+1}</span><div style="padding-top:10px"><b>${n}</b>${j===i?' <span class="tag ok">Actual</span>':''}</div></li>`).join('')}</ol></div>
  <p class="muted">Si necesita cambiar algo, <a href="${WA}?text=${encodeURIComponent('Hola, necesito cambiar algo de mi historia. Mi radicado es '+(e.radicado||''))}" target="_blank" rel="noopener">escríbanos por WhatsApp</a> indicando su radicado.</p>
  ${e.estado==='recibida'?'<button class="btn sec wide" id="nueva">Reemplazar mi envío con una nueva versión</button>':''}</section>`;
  $('#nueva')?.addEventListener('click',()=>{S.editar=true;S.step=1;renderContar()});
}


/* ---------- Datos ---------- */
const okUrl=u=>typeof u==='string'&&/^https:\/\//.test(u)?u:'';
const okFirma=u=>typeof u==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(u)?u:'';
async function cargarPubs(){
  const{data,error}=await sb.from('publicadas').select('*').order('publicado',{ascending:false});
  pubs=error?pubs:(data||[]);pubsLoaded=true;
  if(cur==='historias'){if(detalle)renderDetalle();else renderHistorias()}
  if(cur==='admin'&&!adminSel)renderAdmin();
}

/* ---------- HISTORIAS ---------- */
function renderHistorias(){
  if(detalle){return renderDetalle()}
  view.innerHTML=`<section class="band"><h2>Historias</h2><p class="muted">Trayectorias de nuestra comunidad, contadas con sus propias palabras.</p>${YT?`<p><a class="btn sec sm" href="${esc(YT)}" target="_blank" rel="noopener">${ICON_YT} Ver todas en YouTube</a></p>`:''}
  <div class="list">${!pubsLoaded?'<p class="muted">Cargando…</p>':pubs.length?pubs.map(p=>`<button class="story" data-id="${esc(p.id)}">${okUrl(p.portada)?`<img src="${esc(p.portada)}" alt="" loading="lazy">`:'<span class="ph"></span>'}<div><h3>${esc(p.titulo)}</h3><span class="muted small">${esc(p.autor)}</span><br><span class="muted small">${esc(fecha(p.publicado))}</span></div></button>`).join(''):'<div class="card"><p>Aún no hay historias publicadas. ¡La suya puede ser la primera!</p><a class="btn sm" href="#contar">Contar mi historia</a></div>'}</div></section>`;
  $$('.story').forEach(b=>b.addEventListener('click',()=>abrirHistoria(b.dataset.id)));
}
let comsHist=[];
async function cargarComs(id){
  const{data}=await sb.from('comentarios').select('*').eq('story',id).order('at');
  comsHist=(data||[]).filter(c=>c.status==='ok'||(c.uid===uid&&c.status==='pendiente'));pintarComs();
}
function abrirHistoria(id){detalle=id;comsHist=[];renderHistorias();scrollTo(0,0);cargarComs(id)}
function cerrarHistoria(){detalle=null}
function renderDetalle(){
  const p=pubs.find(x=>x.id===detalle);if(!p){cerrarHistoria();return renderHistorias()}
  const yt=typeof p.youtube==='string'&&/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(p.youtube)?p.youtube:'';
  const vid=okUrl(p.video?.url),por=okUrl(p.portada);
  view.innerHTML=`<section class="band">
  <button class="linkbtn" id="volver" style="font-size:16px">← Todas las historias</button>
  <h2>${esc(p.titulo)}</h2><p class="muted">${esc(p.autor)} · ${esc(fecha(p.publicado))}</p>
  ${vid?`<video controls preload="metadata" src="${esc(vid)}" ${por?`poster="${esc(por)}"`:''}></video>`:por?`<img src="${esc(por)}" alt="" style="width:100%;border-radius:14px">`:''}
  ${yt||(MTIE&&p.medios?.mtie)?`<div class="row" style="margin-top:12px">${yt?`<a class="btn sec sm" href="${esc(yt)}" target="_blank" rel="noopener">Ver en YouTube</a>`:''}${MTIE&&p.medios?.mtie?`<a class="btn sec sm" href="${esc(MTIE)}" target="_blank" rel="noopener">Verla en el Metaverso MTIE</a>`:''}</div>`:''}
  ${p.resumen?`<p style="margin-top:14px;font-size:19px;font-family:var(--fuente-titulos)">${esc(p.resumen)}</p>`:''}
  ${p.texto?`<div style="white-space:pre-wrap">${esc(p.texto)}</div>`:''}
  ${(p.fotos||[]).filter(f=>okUrl(f.url)).length?`<h3 style="margin-top:20px">Fotografías</h3><div class="gal" id="gal" tabindex="0" aria-label="Galería">${p.fotos.filter(f=>okUrl(f.url)).map(f=>`<figure><img src="${esc(f.url)}" alt="${esc(f.pie||'Fotografía de la historia')}" loading="lazy">${f.pie?`<figcaption>${esc(f.pie)}</figcaption>`:''}</figure>`).join('')}</div><div class="row"><button class="btn sec sm" id="gp">Anterior</button><button class="btn sec sm" id="gn">Siguiente</button></div>`:''}
  <h3 style="margin-top:24px">Comentarios</h3>
  <div id="coms"><p class="muted small">Cargando comentarios…</p></div>
  ${uid?`<label class="f" for="f-com">Deje un mensaje para ${esc(p.autor)}</label><textarea id="f-com" maxlength="500" style="min-height:110px" placeholder="Escriba un comentario respetuoso…"></textarea>
  <div class="row" style="justify-content:space-between;margin-top:8px"><span class="small muted" id="ccnt">0/500</span><button class="btn sm" id="pubcom">Publicar comentario</button></div>
  <p class="small muted">Los comentarios se revisan automáticamente. Los irrespetuosos, ofensivos o con datos personales se bloquean.</p><div id="comerr"></div>`:`<p class="small muted">Para comentar, <a href="#contar">ingrese</a> con su cuenta.</p>`}
  </section>`;
  $('#volver').addEventListener('click',()=>{cerrarHistoria();renderHistorias();scrollTo(0,0)});
  const g=$('#gal');if(g){const mv=d=>{const w=g.firstElementChild?.getBoundingClientRect().width||g.clientWidth;g.scrollBy({left:d*(w+10),behavior:'smooth'})};$('#gp').addEventListener('click',()=>mv(-1));$('#gn').addEventListener('click',()=>mv(1));g.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')mv(-1);if(e.key==='ArrowRight')mv(1)})}
  const ta=$('#f-com');ta?.addEventListener('input',()=>$('#ccnt').textContent=ta.value.length+'/500');
  $('#pubcom')?.addEventListener('click',async()=>{const b=$('#pubcom');b.disabled=true;b.textContent='Revisando…';const r=await comentar(p.id,ta.value);b.disabled=false;b.textContent='Publicar comentario';const box=$('#comerr');
    if(r.error){box.innerHTML=`<div class="err" role="alert">${esc(r.error)}</div>`;return}
    box.innerHTML='';ta.value='';$('#ccnt').textContent='0/500';toast(r.status==='ok'?'¡Gracias! Su comentario fue publicado.':'Gracias. Su comentario quedó en revisión.');cargarComs(p.id)});
  if(comsHist.length)pintarComs();
}
function pintarComs(){
  const box=$('#coms');if(!box||!detalle)return;
  const list=comsHist;
  box.innerHTML=list.length?list.map(c=>`<div class="com"><div class="meta"><b>${esc(c.nombre||'Participante')}</b><span>${esc(fecha(c.at))}</span>${c.status==='pendiente'?'<span class="tag warn">En revisión</span>':''}${uid&&c.uid!==uid?`<button class="linkbtn" data-rep="${esc(c.id)}">Reportar</button>`:''}</div><p>${esc(c.text)}</p></div>`).join(''):'<p class="muted small">Sea el primero en dejar un mensaje.</p>';
  $$('[data-rep]',box).forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;const{error}=await sb.from('reportes').insert({cid:b.dataset.rep,story:detalle,uid,at:Date.now()});if(error){b.disabled=false;toast('No se pudo enviar el reporte.')}else{b.textContent='Reportado';toast('Gracias. El equipo revisará este comentario.')}}));
}

/* ---------- Comentarios (la moderación ocurre en el servidor: /api/comentar) ---------- */
async function comentar(story,text){
  text=(text||'').trim();
  if(text.length<2)return{error:'Escriba su comentario.'};
  if(text.length>500)return{error:'El comentario puede tener máximo 500 caracteres.'};
  try{
    const{data:{session}}=await sb.auth.getSession();if(!session)return{error:'Ingrese de nuevo para comentar.'};
    const r=await fetch('/api/comentar',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({story,text})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)return{error:j.error||'No se pudo publicar. Intente de nuevo.'};
    return{status:j.status};
  }catch(e){return{error:'No se pudo publicar. Revise su conexión.'}}
}

/* ---------- ADMIN ---------- */
let pendientes=[],reportes=[],reportados={};
async function cargarAdmin(){
  if(!isAdmin)return;
  const[e,c,r]=await Promise.all([sb.from('envios').select('*').order('creado',{ascending:false}),sb.from('comentarios').select('*').eq('status','pendiente'),sb.from('reportes').select('*')]);
  envios=(e.data||[]).map(x=>({...x,id:x.uid}));enviosLoaded=true;pendientes=c.data||[];reportes=r.data||[];
  const ids=[...new Set(reportes.map(x=>x.cid))];reportados={};
  if(ids.length){const{data}=await sb.from('comentarios').select('*').in('id',ids);for(const x of data||[])reportados[x.id]=x}
  if(cur==='admin'&&!adminSel)renderAdmin();
}
function renderAdmin(){
  if(!authReady){view.innerHTML='<section class="band"><p class="muted">Cargando…</p></section>';return}
  if(!isAdmin){location.hash='inicio';return}
  if(adminSel)return renderEnvio();
  const pend=pendientesComs();
  view.innerHTML=`<section class="band"><h2>Administración</h2><p class="muted small">Solo los administradores ven esta sección y pueden publicar.</p>
  <div class="row" style="justify-content:space-between"><div class="subtabs" role="group">${[['envios','Envíos ('+envios.length+')'],['pub','Publicadas ('+pubs.length+')'],['coms','Comentarios ('+pend.length+')']].map(([k,n])=>`<button data-t="${k}" aria-pressed="${adminTab===k}">${n}</button>`).join('')}</div><button class="linkbtn" id="recargar">Actualizar</button></div>
  <div id="adm"></div></section>`;
  $$('[data-t]').forEach(b=>b.addEventListener('click',()=>{adminTab=b.dataset.t;renderAdmin()}));
  $('#recargar').addEventListener('click',()=>{cargarAdmin();cargarPubs();toast('Actualizando…')});
  const A=$('#adm'),hoyMs=Date.now();
  if(adminTab==='envios'){
    A.innerHTML=!enviosLoaded?'<p class="muted">Cargando envíos…</p>':envios.length?`<div class="list">${envios.map(e=>{const dias=Math.ceil(((e.archivos_hasta||0)-hoyMs)/864e5);return `<button class="story" style="grid-template-columns:1fr" data-e="${esc(e.id)}"><div style="padding:14px"><h3>${esc(e.d?.nombre||'Sin nombre')}</h3><span class="small muted">${esc(e.radicado)} · ${esc(fecha(e.creado))} · ${e.modalidad==='texto'?'Texto':e.modalidad==='audio'?'Audio':'WhatsApp'} · ${(e.fotos||[]).length} fotos</span><br>${tagEstado(e.estado)}${!e.consentimiento?.firma?' <span class="tag bad">Sin firma</span>':''}${e.terceros?' <span class="tag warn">Terceros en fotos</span>':''}${e.archivos_borrados?' <span class="tag">Archivos borrados</span>':dias<=2?` <span class="tag bad">Archivos: ${dias<=0?'se borran hoy':'quedan '+dias+' día'+(dias>1?'s':'')}</span>`:''}</div></button>`}).join('')}</div>`:'<div class="card"><p>Aún no hay envíos.</p></div>';
    $$('[data-e]',A).forEach(b=>b.addEventListener('click',()=>{adminSel=b.dataset.e;renderAdmin();scrollTo(0,0)}));
  }
  if(adminTab==='pub'){
    A.innerHTML=pubs.length?pubs.map(p=>`<div class="card"><b>${esc(p.titulo)}</b><br><span class="small muted">${esc(p.autor)} · ${esc(fecha(p.publicado))}</span><div class="row" style="margin-top:10px"><button class="btn sec sm" data-ver="${esc(p.id)}">Ver</button><button class="btn danger sm" data-des="${esc(p.id)}">Despublicar</button></div></div>`).join(''):'<div class="card"><p>No hay historias publicadas.</p></div>';
    $$('[data-ver]',A).forEach(b=>b.addEventListener('click',()=>{location.hash='historias';setTimeout(()=>abrirHistoria(b.dataset.ver),0)}));
    $$('[data-des]',A).forEach(b=>b.addEventListener('click',async()=>{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Seguro? Toque de nuevo';return}b.disabled=true;
      const p=pubs.find(x=>x.id===b.dataset.des);const{error}=await sb.from('publicadas').delete().eq('id',b.dataset.des);
      if(error){toast('No se pudo despublicar.');b.disabled=false;return}
      const paths=[...(p?.fotos||[]).map(f=>f.path),p?.video?.path].filter(Boolean);if(paths.length)await sb.storage.from('publicas').remove(paths);
      if(p?.envio){const e=envios.find(x=>x.id===p.envio);if(e?.estado==='publicada')await sb.from('envios').update({estado:'produccion',actualizado:Date.now()}).eq('uid',p.envio)}
      toast('Historia despublicada.');cargarPubs();cargarAdmin()}));
  }
  if(adminTab==='coms'){
    A.innerHTML=pend.length?pend.map(c=>`<div class="card"><div class="meta small muted"><b>${esc(c.nombre||'Participante')}</b> en «${esc(pubs.find(p=>p.id===c.story)?.titulo||'historia')}» · ${esc(fecha(c.at))} ${c.status==='pendiente'?'<span class="tag warn">Pendiente</span>':''}${c.reportes?` <span class="tag bad">${c.reportes} reporte${c.reportes>1?'s':''}</span>`:''}</div><p style="white-space:pre-wrap;margin:8px 0">${esc(c.text)}</p><div class="row"><button class="btn sm" data-ap="${esc(c.id)}">Aprobar</button><button class="btn danger sm" data-oc="${esc(c.id)}">Ocultar</button></div></div>`).join(''):'<div class="card"><p>No hay comentarios pendientes ni reportados.</p></div>';
    const act=st=>async b=>{const cid=b.dataset.ap||b.dataset.oc;b.disabled=true;
      const{error}=await sb.from('comentarios').update({status:st,revisado:true}).eq('id',cid);
      if(error){toast('No se pudo guardar.');b.disabled=false;return}
      await sb.from('reportes').delete().eq('cid',cid);
      toast(st==='ok'?'Comentario aprobado.':'Comentario ocultado.');cargarAdmin()};
    $$('[data-ap]',A).forEach(b=>b.addEventListener('click',()=>act('ok')(b)));$$('[data-oc]',A).forEach(b=>b.addEventListener('click',()=>act('oculto')(b)));
  }
}
function pendientesComs(){
  const n={};for(const r of reportes)n[r.cid]=(n[r.cid]||0)+1;
  const out=pendientes.map(c=>({...c,reportes:n[c.id]||0}));
  for(const id in n){const c=reportados[id];if(c&&c.status==='ok'&&!out.some(o=>o.id===id))out.push({...c,reportes:n[id]})}
  return out.sort((a,b)=>b.at-a.at);
}
const tagEstado=s=>{const n=(ESTADOS.find(x=>x[0]===s)||[s,s])[1];return `<span class="tag ${s==='publicada'?'ok':s==='archivada'?'':'warn'}">${esc(n)}</span>`};
async function firmadas(paths){
  const ok=paths.filter(Boolean);if(!ok.length)return{};
  const{data}=await sb.storage.from('envios').createSignedUrls(ok,3600);
  const m={};for(const x of data||[])if(x.signedUrl)m[x.path]=x.signedUrl;return m;
}
async function renderEnvio(){
  const e=envios.find(x=>x.id===adminSel);if(!e){adminSel=null;return renderAdmin()}
  view.innerHTML='<section class="band"><p class="muted">Cargando envío…</p></section>';
  const U=e.archivos_borrados?{}:await firmadas([...(e.fotos||[]).map(f=>f.path),e.audio?.path]);
  if(adminSel!==e.id)return;
  const c=e.consentimiento||{},m=c.medios||{},d=e.d||{};
  const credito=c.credito==='seud'?(c.seud||'Seudónimo'):c.credito==='pila'?(d.nombre||'').split(' ')[0]:d.nombre;
  const firma=okFirma(c.firma),aud=U[e.audio?.path]||'';
  const plazo=e.archivos_borrados?`<div class="banner">Las fotos y el audio originales ya se borraron (pasaron ${DIAS_ARCHIVOS} días). El consentimiento, la firma y el texto se conservan.</div>`:`<div class="banner"><b>Descargue las fotos y el audio antes del ${esc(fecha(e.archivos_hasta))}.</b> Ese día se borran automáticamente. El consentimiento, la firma y el texto se conservan.</div>`;
  view.innerHTML=`<section class="band">
  <button class="linkbtn" id="volver" style="font-size:16px">← Envíos</button>
  <h2>${esc(d.nombre)}</h2><p class="muted">${esc(e.radicado)} · ${esc(fecha(e.creado))} ${tagEstado(e.estado)}</p>
  ${plazo}
  <div class="card"><h3>Datos</h3><dl class="kv"><dt>Documento</dt><dd>${esc(d.tipo)} ${esc(d.numero)} ${d.exp?'de '+esc(d.exp):''}</dd><dt>Ciudad</dt><dd>${esc(d.ciudad)}</dd><dt>Celular</dt><dd>${esc(d.cel)}</dd><dt>Correo</dt><dd>${esc(d.correo||c.correoCuenta||'—')}</dd><dt>Comunidad</dt><dd>${esc(d.comunidad||'—')}</dd></dl>
  ${d.cel?`<a class="btn sec sm" style="margin-top:10px" href="https://wa.me/57${esc(String(d.cel).replace(/\D/g,'').replace(/^57(?=\d{10}$)/,''))}" target="_blank" rel="noopener">${ICON.wa} Escribirle</a>`:''}</div>
  <div class="card"><h3>Consentimiento</h3>
  ${MEDIOS.map(([k,n])=>`<div class="medio" style="padding:6px 0"><span style="color:inherit">${n}</span>${m[k]?'<span class="tag ok">Sí</span>':'<span class="tag bad">No</span>'}</div>`).join('')}
  <dl class="kv" style="margin-top:10px"><dt>Crédito</dt><dd>${esc(credito)}</dd><dt>Datos sensibles</dt><dd>${c.sensibles?'Autorizados':'No autorizados'}</dd><dt>Avatar o voz IA</dt><dd>${c.ia?'Autorizado':'No autorizado'}</dd><dt>Menor de edad</dt><dd>${c.menor?'Sí. Representante: '+esc(c.rep?.nombre)+' ('+esc(c.rep?.par)+'), doc. '+esc(c.rep?.doc)+(c.escuchado?' · opinión escuchada':''):'No'}</dd><dt>Terceros en fotos</dt><dd>${e.terceros?'Sí: enviar Anexo A':'No'}</dd><dt>Firmado</dt><dd>${esc(c.ciudad)}, ${esc(c.fecha)} · versión ${esc(c.version)} · ${esc(c.plazoAnios)} años</dd></dl>
  ${firma?`<img src="${firma}" alt="Firma" style="width:100%;max-width:300px;background:#fff;border-radius:10px;margin-top:8px">`:'<p class="tag bad">Sin firma</p>'}</div>
  <div class="card"><h3>Historia</h3>${e.modalidad==='texto'?`<div style="white-space:pre-wrap">${esc(e.texto)}</div><button class="btn sec sm" id="cp-txt" style="margin-top:10px">Copiar texto</button>`:e.modalidad==='audio'&&e.audio?(aud?`<p class="small muted">${esc(e.audio.nombre)} · ${(e.audio.bytes/1048576).toFixed(1)} MB</p><audio controls preload="none" src="${esc(aud)}" style="width:100%"></audio><a class="btn sec sm" href="${esc(aud)}" target="_blank" rel="noopener" style="margin-top:8px">Abrir o descargar audio</a>`:'<p class="muted">El audio ya no está disponible.</p>'):'<p>El audio llega por WhatsApp. Únalo usando el radicado.</p>'}</div>
  <div class="card"><h3>Fotografías (${(e.fotos||[]).length})</h3>${e.archivos_borrados?'<p class="muted">Las fotos originales ya se borraron.</p>':`<div class="photos">${(e.fotos||[]).filter(f=>U[f.path]).map((f,i)=>`<figure style="margin:0"><a href="${esc(U[f.path])}" target="_blank" rel="noopener"><img src="${esc(U[f.path])}" alt="${esc(f.pie||'Foto '+(i+1))}" loading="lazy"></a><figcaption class="small muted">${esc(f.cat)}${f.pie?': '+esc(f.pie):''}</figcaption></figure>`).join('')}</div><p class="small muted">Toque una foto para abrirla en tamaño completo y descargarla.</p>`}</div>
  <div class="card"><h3>Estado del proceso</h3><label class="f" for="a-est">Estado</label><select id="a-est">${ESTADOS.map(([k,n])=>`<option value="${k}" ${k===e.estado?'selected':''}>${n}</option>`).join('')}</select>
  <label class="f" for="a-nota">Nota interna</label><textarea id="a-nota" style="min-height:90px">${esc(e.nota||'')}</textarea><button class="btn sm" id="a-guardar" style="margin-top:10px">Guardar</button></div>
  <div class="card"><h3>Publicar en la galería</h3>
  ${!m.web?'<div class="err">La persona no autorizó publicar en la app ni en el sitio web. No se puede publicar aquí.</div>':`
  <label class="f" for="p-tit">Título</label><input id="p-tit" type="text" maxlength="90" value="${esc('La trayectoria de '+(credito||''))}">
  <label class="f" for="p-aut">Crédito</label><input id="p-aut" type="text" maxlength="80" value="${esc(credito)}">
  <label class="f" for="p-res">Frase de presentación</label><input id="p-res" type="text" maxlength="200" placeholder="Una frase que invite a ver la historia">
  <label class="f" for="p-txt">Texto <small>(opcional)</small></label><textarea id="p-txt" style="min-height:140px">${esc((e.texto||'').slice(0,3000))}</textarea>
  <label class="f" for="p-vid">Video de la narrativa digital <small>(MP4 o WebM, máx. 50 MB; si pesa más, use YouTube)</small></label><input id="p-vid" type="file" accept="video/mp4,video/webm">
  <label class="f" for="p-yt">Enlace de YouTube <small>${m.youtube?'(opcional)':'(no autorizado por la persona)'}</small></label><input id="p-yt" type="url" placeholder="https://youtu.be/…" ${m.youtube?'':'disabled'}>
  ${e.archivos_borrados?'<p class="small muted">Las fotos originales ya se borraron: publique con el video o el enlace de YouTube.</p>':`<p class="f">Fotos a publicar <small>(máx. 6; la primera marcada será la portada; se guardan copias permanentes)</small></p><div class="photos">${(e.fotos||[]).map((f,i)=>U[f.path]?`<label><img src="${esc(U[f.path])}" alt="${esc(f.pie||'Foto '+(i+1))}"><input type="checkbox" data-pf="${i}" ${i<3?'checked':''} aria-label="Publicar foto ${i+1}"></label>`:'').join('')}</div>`}
  <div id="p-err"></div><button class="btn wide" id="publicar" style="margin-top:14px">Publicar historia</button>
  <p class="small muted">Antes de publicar, confirme con la persona el resultado final.${e.terceros?' Verifique que el Anexo A esté firmado.':''}</p>`}</div>
  <details class="card" style="padding:0 16px"><summary>Modificar la historia</summary>
  <p class="small muted">Corrija datos o el texto. El consentimiento y la firma no se modifican: son la prueba de la autorización.</p>
  <label class="f" for="m-nom">Nombres y apellidos</label><input id="m-nom" type="text" value="${esc(d.nombre)}">
  <label class="f" for="m-tipo">Tipo de documento</label><select id="m-tipo">${['CC','TI','CE','PPT','PA'].map(t=>`<option ${t===d.tipo?'selected':''}>${t}</option>`).join('')}</select>
  <label class="f" for="m-num">Número de documento</label><input id="m-num" type="text" value="${esc(d.numero)}">
  <label class="f" for="m-exp">Lugar de expedición</label><input id="m-exp" type="text" value="${esc(d.exp||'')}">
  <label class="f" for="m-ciu">Ciudad</label><input id="m-ciu" type="text" value="${esc(d.ciudad)}">
  <label class="f" for="m-cel">Celular</label><input id="m-cel" type="tel" value="${esc(d.cel)}">
  <label class="f" for="m-mail">Correo</label><input id="m-mail" type="email" value="${esc(d.correo||'')}">
  <label class="f" for="m-com">Comunidad o programa</label><input id="m-com" type="text" value="${esc(d.comunidad||'')}">
  <label class="f" for="m-txt">Texto de la historia <small>${e.modalidad==='texto'?'':'(puede pegar aquí la transcripción del audio)'}</small></label><textarea id="m-txt" style="min-height:200px">${esc(e.texto||'')}</textarea>
  <button class="btn sm" id="m-guardar" style="margin:12px 0 16px">Guardar cambios</button></details>
  <div class="card" style="border:1px solid var(--bad)"><h3>Eliminar historia</h3><p class="small">Borra el registro, el consentimiento con la firma, el texto, las fotos y el audio. <b>No se puede deshacer.</b> Después, la persona podrá enviar una historia nueva con el mismo correo. Úselo para envíos de prueba, para que la persona empiece de nuevo o cuando revoque su autorización.</p><button class="btn danger sm" id="a-borrar">Eliminar esta historia</button></div>
  </section>`;
  $('#volver').addEventListener('click',()=>{adminSel=null;renderAdmin();scrollTo(0,0)});
  $('#a-guardar').addEventListener('click',async()=>{const{error}=await sb.from('envios').update({estado:$('#a-est').value,nota:$('#a-nota').value.slice(0,4000),actualizado:Date.now()}).eq('uid',e.id);toast(error?'No se pudo guardar.':'Guardado.');if(!error){Object.assign(e,{estado:$('#a-est').value,nota:$('#a-nota').value})}});
  $('#cp-txt')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(e.texto);toast('Texto copiado.')}catch(x){toast('No se pudo copiar.')}});
  $('#publicar')?.addEventListener('click',()=>publicar(e,credito,U));
  $('#m-guardar').addEventListener('click',async()=>{const b=$('#m-guardar');
    const nd={...d,nombre:$('#m-nom').value.trim(),tipo:$('#m-tipo').value,numero:$('#m-num').value.trim(),exp:$('#m-exp').value.trim(),ciudad:$('#m-ciu').value.trim(),cel:$('#m-cel').value.trim(),correo:$('#m-mail').value.trim(),comunidad:$('#m-com').value.trim()};
    if(nd.nombre.length<3){toast('Escriba el nombre.');return}
    b.disabled=true;const texto=$('#m-txt').value.slice(0,20000);
    const{error}=await sb.from('envios').update({d:nd,texto,actualizado:Date.now()}).eq('uid',e.id);b.disabled=false;
    if(error){toast('No se pudo guardar.');return}
    Object.assign(e,{d:nd,texto});toast('Cambios guardados.');renderEnvio()});
  $('#a-borrar').addEventListener('click',async()=>{const b=$('#a-borrar');
    if(e.pub&&pubs.some(p=>p.id===e.pub)){toast('Esta historia está publicada. Primero despublíquela en Admin → Publicadas.');return}
    if(b.dataset.ok!=='1'){b.dataset.ok='1';b.textContent='¿Seguro? Se borra todo. Toque de nuevo';return}
    b.disabled=true;b.textContent='Eliminando…';
    const paths=[...(e.fotos||[]).map(f=>f.path),e.audio?.path].filter(Boolean);
    if(paths.length&&!e.archivos_borrados)await sb.storage.from('envios').remove(paths);
    const{error}=await sb.from('envios').delete().eq('uid',e.id);
    if(error){b.disabled=false;b.textContent='Eliminar esta historia';toast('No se pudo eliminar.');return}
    toast('Historia eliminada.');adminSel=null;envios=envios.filter(x=>x.id!==e.id);renderAdmin();cargarAdmin()});
}
async function publicar(e,credito,U){
  const err=m=>{$('#p-err').innerHTML=`<div class="err" role="alert">${esc(m)}</div>`};
  const m=e.consentimiento?.medios||{};if(!m.web)return err('Sin autorización para publicar en la app.');
  if(!e.consentimiento?.firma)return err('El consentimiento no tiene firma.');
  const titulo=$('#p-tit').value.trim(),autor=$('#p-aut').value.trim(),yt=$('#p-yt').value.trim(),vid=$('#p-vid').files[0];
  if(titulo.length<4)return err('Escriba un título.');
  if(yt&&!m.youtube)return err('La persona no autorizó YouTube.');
  if(yt&&!/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/\S+$/.test(yt))return err('El enlace debe ser de YouTube y empezar por https://');
  if(vid&&!/^video\/(mp4|webm)$/.test(vid.type))return err('El video debe ser MP4 o WebM.');
  if(vid&&vid.size>50*1048576)return err('El video supera 50 MB. Súbalo a YouTube y pegue el enlace.');
  const sel=$$('[data-pf]').filter(x=>x.checked).map(x=>e.fotos[+x.dataset.pf]).filter(f=>U[f?.path]);
  if(sel.length>6)return err('Elija máximo 6 fotos.');
  if(!vid&&!yt&&!sel.length)return err('Agregue un video, un enlace de YouTube o al menos una foto.');
  const b=$('#publicar');b.disabled=true;$('#p-err').innerHTML='';const ts=Date.now(),base=`${e.id}/${ts}-`;
  try{
    let video=null;if(vid){b.textContent='Subiendo video…';const r=await subirPub(vid,vid.type,`${base}video.${vid.type.split('/')[1]}`);video={...r,mime:vid.type}}
    const fotos=[];for(const [i,f] of sel.entries()){b.textContent=`Guardando foto ${i+1} de ${sel.length}…`;const bl=await (await fetch(U[f.path])).blob();const r=await subirPub(bl,'image/jpeg',`${base}foto${i+1}.jpg`);fotos.push({...r,pie:f.pie||''})}
    b.textContent='Publicando…';
    const{data,error}=await sb.from('publicadas').insert({titulo,autor:autor||credito||'Participante',resumen:$('#p-res').value.trim().slice(0,200),texto:$('#p-txt').value.slice(0,6000),video,youtube:yt||'',portada:fotos[0]?.url||'',fotos,envio:e.id,publicado:Date.now(),medios:m}).select('id').single();
    if(error)throw error;
    await sb.from('envios').update({estado:'publicada',pub:data.id,actualizado:Date.now()}).eq('uid',e.id);
    toast('¡Historia publicada!');adminSel=null;adminTab='pub';await Promise.all([cargarPubs(),cargarAdmin()]);renderAdmin();
  }catch(x){console.error(x);b.disabled=false;b.textContent='Publicar historia';err('No se pudo publicar. Intente de nuevo.')}
}

const MTIE=/^https:\/\//.test(CONFIG.metaverso)?CONFIG.metaverso:'';
const ZONAS=[['Trayectorias','Hélice del tiempo: una línea de vida para recorrer las historias',1],['División','Los programas'],['Auditorio','Sustentaciones de tesis'],['Innovación','Taller de prototipos'],['Recursos 360','Domo inmersivo'],['Mundos','Gamificación'],['IA','NOVA'],['Acreditación','Agentes'],['Bienestar','Jardín']];
function renderMetaverso(){
  view.innerHTML=`<section class="band">
  <h2>Metaverso MTIE</h2>
  <p>Un laboratorio virtual en 3D de la Maestría en Tecnología e Innovación Educativa de la Universidad Santo Tomás. Allí también se exhiben las narrativas de Trayectorias Vitales que tienen autorización para este medio.</p>
  ${MTIE?`<a class="btn wide" href="${esc(MTIE)}" target="_blank" rel="noopener">Entrar al Metaverso MTIE</a><p class="small muted" style="margin-top:8px">Se abre en una nueva pestaña. Es una experiencia 3D: funciona mejor con buena conexión.</p>`:''}
  <div class="card" style="margin-top:18px"><h3>Cómo recorrerlo</h3><ol class="steps">
    <li><span class="n">1</span><div style="padding-top:8px">Preséntese con su nombre, su programa y su rol (estudiante, docente, investigador, egresado o invitado).</div></li>
    <li><span class="n">2</span><div style="padding-top:8px"><b>En el celular:</b> siga las indicaciones en pantalla para moverse y mirar a su alrededor.</div></li>
    <li><span class="n">3</span><div style="padding-top:8px"><b>En el computador:</b> camine con las teclas W, A, S, D y arrastre el ratón para mirar.</div></li>
    <li><span class="n">4</span><div style="padding-top:8px"><b>Con gafas Meta Quest:</b> ábralo desde el navegador de las gafas para vivirlo en realidad virtual.</div></li>
  </ol></div>
  <h3 style="margin-top:22px">Sus nueve paisajes</h3>
  <div class="list">${ZONAS.map(([n,d,dest])=>`<div class="card" style="margin:0;${dest?'border:2px solid var(--marca-1)':''}"><b>${n}</b>${dest?' <span class="tag warn">Aquí viven las historias</span>':''}<br><span class="muted small">${d}</span></div>`).join('')}</div>
  <div class="card" style="margin-top:18px"><h3>¿Quiere que su historia esté en el metaverso?</h3><p>Al contar su historia, marque «Sí» en «Metaverso MTIE» dentro del consentimiento.</p><a class="btn sm" href="#contar">Contar mi historia</a></div>
  </section>`;
}
const RENDER={inicio:renderInicio,contar:renderContar,historias:renderHistorias,metaverso:renderMetaverso,admin:renderAdmin};

/* ---------- Arranque ---------- */
if(YT){const a=$('#yt');a.href=YT;a.innerHTML=ICON_YT;a.hidden=false}
route();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
$('#salir').addEventListener('click',async()=>{await sb.auth.signOut();location.hash='inicio';location.reload()});
cargarPubs();

let ultimoUid;
async function ponerUsuario(u){
  me=u||null;uid=u?.id||null;
  $('#who').textContent=u?((u.user_metadata?.full_name||u.user_metadata?.name||u.email||'').split(/[\s@]/)[0]):'';$('#salir').hidden=!u;
  isAdmin=false;miEnvio=null;miEnvioLoaded=!u;envios=[];enviosLoaded=false;
  if(u){
    if(u.email){const{data}=await sb.from('admins').select('email').eq('email',u.email.toLowerCase()).maybeSingle();isAdmin=!!data}
    const{data:env}=await sb.from('envios').select('*').eq('uid',u.id).maybeSingle();
    miEnvio=env?{...env,id:env.uid}:null;miEnvioLoaded=true;
    if(isAdmin)cargarAdmin();
  }
  $('[data-go=admin]').hidden=!isAdmin;
  authReady=true;
  let next='';try{next=localStorage.getItem('tv-next')||'';localStorage.removeItem('tv-next')}catch(e){}
  if(u&&next&&ROUTES.includes(next)&&location.hash.slice(1)!==next){location.hash=next;return}
  if(detalle)abrirHistoria(detalle);else route();
}
sb.auth.onAuthStateChange((ev,session)=>{
  const u=session?.user||null;
  if(ev==='TOKEN_REFRESHED'||(u?.id||null)===ultimoUid&&authReady)return;
  ultimoUid=u?.id||null;
  setTimeout(()=>ponerUsuario(u),0);   // fuera del callback, como recomienda Supabase
});
