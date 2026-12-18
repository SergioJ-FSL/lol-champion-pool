import * as nube from "./nube.js";

// ---------- Constantes ----------
const CLAVE_DATOS = "lol-champion-pool-v1";
const ROLES = ["Todos", "Top", "Jungla", "Mid", "ADC", "Support"];
const NIVELES = {
  main: { texto: "Main", color: "var(--oro)", orden: 0 },
  comodo: { texto: "Cómodo", color: "var(--verde)", orden: 1 },
  practica: { texto: "Aprendiendo", color: "var(--mute)", orden: 2 },
};

// ---------- Estado ----------
let campeones = [];
let filtro = "Todos";
let idEditando = null;
let uid = null;            // null = modo local; con valor = sesión iniciada
let emailUsuario = "";
let cancelarSuscripcion = null;
let primeraCarga = true;

const $ = (id) => document.getElementById(id);

// Crea un elemento con texto (textContent evita inyectar HTML)
function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

// ---------- Almacenamiento local ----------
function cargarLocal() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_DATOS));
    if (Array.isArray(guardado)) return guardado;
  } catch (e) { /* datos corruptos: empezamos de cero */ }
  return [];
}

function guardarLocal() {
  try {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(campeones));
  } catch (e) {
    alert("No se ha podido guardar en este navegador.");
  }
}

function nuevoId() {
  return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ---------- Operaciones de datos (local o nube) ----------
async function guardarCampeon(c) {
  if (uid) {
    try { await nube.guardarCampeon(uid, c); }
    catch (e) { alert("No se ha podido guardar en tu cuenta. Revisa la conexión."); }
    return; // la suscripción actualizará la pantalla
  }
  const i = campeones.findIndex((x) => x.id === c.id);
  if (i >= 0) campeones[i] = c; else campeones.push(c);
  guardarLocal();
  pintar();
}

async function borrarCampeon(id) {
  if (uid) {
    try { await nube.borrarCampeon(uid, id); }
    catch (e) { alert("No se ha podido borrar en tu cuenta."); }
    return;
  }
  campeones = campeones.filter((x) => x.id !== id);
  guardarLocal();
  pintar();
}

async function reemplazarTodo(lista) {
  if (uid) {
    try { await nube.reemplazarTodo(uid, lista); }
    catch (e) { alert("No se ha podido actualizar tu cuenta."); }
    return;
  }
  campeones = lista;
  guardarLocal();
  pintar();
}

// ---------- Render ----------
function pintar() {
  pintarFiltros();
  pintarLista();
  const n = campeones.length;
  const total = n + (n === 1 ? " campeón" : " campeones");
  $("resumen").textContent = uid
    ? total + " · sincronizado con " + emailUsuario
    : total + " · guardado solo en este navegador";
}

function pintarFiltros() {
  const nav = $("filtros");
  nav.replaceChildren();
  ROLES.forEach((rol) => {
    const total = rol === "Todos" ? campeones.length : campeones.filter((c) => c.rol === rol).length;
    const b = crear("button", null, rol + " (" + total + ")");
    b.type = "button";
    b.setAttribute("aria-pressed", String(rol === filtro));
    b.addEventListener("click", () => { filtro = rol; pintar(); });
    nav.append(b);
  });
}

function pintarLista() {
  const lista = $("lista");
  lista.replaceChildren();
  const visibles = campeones
    .filter((c) => filtro === "Todos" || c.rol === filtro)
    .sort((a, b) => NIVELES[a.nivel].orden - NIVELES[b.nivel].orden || a.nombre.localeCompare(b.nombre));

  if (visibles.length === 0) {
    lista.append(crear("div", "vacio", campeones.length
      ? "No tienes campeones en este rol. Añade uno con el botón de arriba."
      : "Tu pool está vacío. Añade tu primer campeón o importa una copia."));
    return;
  }
  visibles.forEach((c) => lista.append(crearTarjeta(c)));
}

function crearTarjeta(c) {
  const nivel = NIVELES[c.nivel] || NIVELES.practica;
  const tarjeta = crear("article", "card");
  tarjeta.style.setProperty("--nivel", nivel.color);
  tarjeta.append(crear("h2", null, c.nombre));

  const meta = crear("div", "meta");
  meta.append(crear("span", null, c.rol), crear("span", "nivel", nivel.texto));
  const partidas = c.v + c.d;
  if (partidas > 0) {
    meta.append(crear("span", "wr", c.v + "V " + c.d + "D · " + Math.round((100 * c.v) / partidas) + "%"));
  }
  tarjeta.append(meta);

  const dl = crear("dl");
  [["Runas y build", c.build, ""], ["Plan de juego", c.plan, ""],
   ["Le va bien contra", c.bien, "bien"], ["Sufre contra", c.mal, "mal"]].forEach(([titulo, valor, clase]) => {
    if (valor) dl.append(crear("dt", null, titulo), crear("dd", clase, valor));
  });
  tarjeta.append(dl);

  const fila = crear("div", "registro");
  const bV = crear("button", null, "+ Victoria");
  const bD = crear("button", null, "+ Derrota");
  const bE = crear("button", null, "Editar");
  const bB = crear("button", null, "Borrar");
  [bV, bD, bE, bB].forEach((b) => { b.type = "button"; });
  bV.addEventListener("click", () => guardarCampeon({ ...c, v: c.v + 1 }));
  bD.addEventListener("click", () => guardarCampeon({ ...c, d: c.d + 1 }));
  bE.addEventListener("click", () => abrirFormulario(c));
  bB.addEventListener("click", () => {
    if (confirm("¿Borrar a " + c.nombre + " de tu pool?")) borrarCampeon(c.id);
  });
  fila.append(bV, bD, crear("span", "espacio"), bE, bB);
  tarjeta.append(fila);
  return tarjeta;
}

// ---------- Formulario de campeón ----------
function abrirFormulario(c) {
  idEditando = c ? c.id : null;
  $("f-nombre").value = c ? c.nombre : "";
  $("f-rol").value = c ? c.rol : (filtro === "Todos" ? "Top" : filtro);
  $("f-nivel").value = c ? c.nivel : "comodo";
  $("f-build").value = c ? c.build : "";
  $("f-plan").value = c ? c.plan : "";
  $("f-bien").value = c ? c.bien : "";
  $("f-mal").value = c ? c.mal : "";
  $("panel-form").hidden = false;
  $("f-nombre").focus();
}

function guardarFormulario() {
  const nombre = $("f-nombre").value.trim();
  if (!nombre) { $("f-nombre").focus(); return; }
  const datos = {
    nombre, rol: $("f-rol").value, nivel: $("f-nivel").value,
    build: $("f-build").value.trim(), plan: $("f-plan").value.trim(),
    bien: $("f-bien").value.trim(), mal: $("f-mal").value.trim(),
  };
  const existente = campeones.find((c) => c.id === idEditando);
  guardarCampeon(existente ? { ...existente, ...datos } : { id: nuevoId(), v: 0, d: 0, ...datos });
  $("panel-form").hidden = true;
}

// ---------- Exportar / importar copia de seguridad ----------
function exportar() {
  const blob = new Blob([JSON.stringify(campeones, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "champion-pool.json";
  a.click();
  URL.revokeObjectURL(url);
}

function importar(archivo) {
  const lector = new FileReader();
  lector.onload = () => {
    try {
      const datos = JSON.parse(lector.result);
      if (!Array.isArray(datos) || !datos.every((c) => c && typeof c.nombre === "string")) throw new Error();
      if (!confirm("Esto reemplazará tu pool actual por el del archivo. ¿Continuar?")) return;
      reemplazarTodo(datos.map((c) => ({
        id: nuevoId(), nombre: String(c.nombre), rol: ROLES.includes(c.rol) ? c.rol : "Top",
        nivel: NIVELES[c.nivel] ? c.nivel : "comodo", build: String(c.build || ""), plan: String(c.plan || ""),
        bien: String(c.bien || ""), mal: String(c.mal || ""), v: Number(c.v) || 0, d: Number(c.d) || 0,
      })));
    } catch (e) {
      alert("El archivo no es una copia válida de tu champion pool.");
    }
  };
  lector.readAsText(archivo);
}

// ---------- Cuenta ----------
const ERRORES = {
  "auth/invalid-email": "El correo no es válido.",
  "auth/missing-password": "Escribe tu contraseña.",
  "auth/invalid-credential": "Correo o contraseña incorrectos.",
  "auth/user-not-found": "No existe ninguna cuenta con ese correo.",
  "auth/wrong-password": "Correo o contraseña incorrectos.",
  "auth/email-already-in-use": "Ya hay una cuenta con ese correo. Pulsa Entrar.",
  "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
  "auth/popup-closed-by-user": "Has cerrado la ventana de Google antes de terminar.",
  "auth/unauthorized-domain": "Este dominio no está autorizado en Firebase (ver README).",
  "auth/too-many-requests": "Demasiados intentos. Espera un momento.",
  "auth/network-request-failed": "Sin conexión. Inténtalo de nuevo.",
};

function avisoAuth(texto, ok) {
  const p = $("auth-msg");
  p.textContent = texto;
  p.className = ok ? "aviso ok" : "aviso";
}

async function accionAuth(funcion) {
  avisoAuth("", false);
  try {
    await funcion();
    $("panel-auth").hidden = true;
  } catch (e) {
    avisoAuth(ERRORES[e.code] || "No se pudo completar la acción.", false);
  }
}

// Se ejecuta al iniciar o cerrar sesión
function alCambiarUsuario(usuario) {
  if (cancelarSuscripcion) { cancelarSuscripcion(); cancelarSuscripcion = null; }
  if (usuario) {
    uid = usuario.uid;
    emailUsuario = usuario.email || "tu cuenta";
    primeraCarga = true;
    cancelarSuscripcion = nube.suscribir(uid, recibirDeNube, () => {
      $("resumen").textContent = "No se pudo leer tu pool de la nube.";
    });
    $("btn-cuenta").textContent = "Cerrar sesión";
  } else {
    uid = null;
    emailUsuario = "";
    campeones = cargarLocal();
    $("btn-cuenta").textContent = "Iniciar sesión";
    pintar();
  }
}

function recibirDeNube(lista) {
  if (primeraCarga) {
    primeraCarga = false;
    const locales = cargarLocal();
    // Cuenta nueva: ofrece subir lo que ya había en este navegador
    if (lista.length === 0 && locales.length > 0 &&
        confirm("Tu cuenta está vacía. ¿Subir los " + locales.length + " campeones guardados en este navegador?")) {
      nube.reemplazarTodo(uid, locales).catch(() => alert("No se ha podido subir tu pool."));
      return;
    }
  }
  campeones = lista;
  pintar();
}

// ---------- Eventos ----------
$("btn-nuevo").addEventListener("click", () => abrirFormulario(null));
$("btn-cancelar").addEventListener("click", () => { $("panel-form").hidden = true; });
$("btn-guardar").addEventListener("click", guardarFormulario);
$("btn-exportar").addEventListener("click", exportar);
$("btn-importar").addEventListener("click", () => $("archivo").click());
$("archivo").addEventListener("change", (e) => {
  if (e.target.files[0]) importar(e.target.files[0]);
  e.target.value = "";
});

$("btn-cuenta").addEventListener("click", () => {
  if (uid) { nube.salir(); return; }
  avisoAuth("", false);
  $("panel-auth").hidden = false;
  $("a-email").focus();
});
$("btn-cerrar-auth").addEventListener("click", () => { $("panel-auth").hidden = true; });
$("btn-entrar").addEventListener("click", () => accionAuth(() => nube.entrar($("a-email").value.trim(), $("a-clave").value)));
$("btn-registro").addEventListener("click", () => accionAuth(() => nube.registrar($("a-email").value.trim(), $("a-clave").value)));
$("btn-google").addEventListener("click", () => accionAuth(() => nube.entrarConGoogle()));
$("btn-recuperar").addEventListener("click", async () => {
  const email = $("a-email").value.trim();
  if (!email) { avisoAuth("Escribe tu correo y vuelve a pulsar.", false); return; }
  try {
    await nube.recuperarClave(email);
    avisoAuth("Te hemos enviado un correo para restablecer la contraseña.", true);
  } catch (e) {
    avisoAuth(ERRORES[e.code] || "No se pudo enviar el correo.", false);
  }
});

// ---------- Inicio ----------
campeones = cargarLocal();
pintar();
nube.iniciarNube(alCambiarUsuario).then((activa) => {
  if (activa) $("btn-cuenta").hidden = false;
});
