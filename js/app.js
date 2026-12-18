"use strict";

// ---------- Constantes ----------
const CLAVE_DATOS = "lol-champion-pool-v1";
const CLAVE_INICIAL = "lol-champion-pool-inicializado";
const ROLES = ["Todos", "Top", "Jungla", "Mid", "ADC", "Support"];
const NIVELES = {
  main: { texto: "Main", color: "var(--oro)", orden: 0 },
  comodo: { texto: "Cómodo", color: "var(--verde)", orden: 1 },
  practica: { texto: "Aprendiendo", color: "var(--mute)", orden: 2 },
};
const POOL_INICIAL = ["Sett", "Mordekaiser", "K'Sante", "Jax", "Garen", "Kayle"];

// ---------- Estado ----------
let campeones = [];
let filtro = "Todos";
let idEditando = null;

const $ = (id) => document.getElementById(id);

// Crea un elemento con texto (textContent evita inyectar HTML)
function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

// ---------- Almacenamiento (localStorage) ----------
function cargar() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_DATOS));
    if (Array.isArray(guardado)) return guardado;
  } catch (e) { /* datos corruptos: empezamos de cero */ }
  return [];
}

function guardar() {
  try {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(campeones));
  } catch (e) {
    alert("No se ha podido guardar en este navegador.");
  }
}

function nuevoId() {
  return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Primera vez que se abre la app: carga el top pool de partida
function inicializar() {
  campeones = cargar();
  if (!localStorage.getItem(CLAVE_INICIAL)) {
    if (campeones.length === 0) {
      campeones = POOL_INICIAL.map((nombre) => ({
        id: nuevoId(), nombre, rol: "Top", nivel: "comodo",
        build: "", plan: "", bien: "", mal: "", v: 0, d: 0,
      }));
      guardar();
    }
    localStorage.setItem(CLAVE_INICIAL, "1");
  }
}

// ---------- Render ----------
function pintar() {
  pintarFiltros();
  pintarLista();
  $("resumen").textContent = campeones.length + (campeones.length === 1 ? " campeón en tu pool" : " campeones en tu pool");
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
      : "Tu pool está vacío. Añade tu primer campeón."));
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
  bV.addEventListener("click", () => { c.v++; guardar(); pintar(); });
  bD.addEventListener("click", () => { c.d++; guardar(); pintar(); });
  bE.addEventListener("click", () => abrirFormulario(c));
  bB.addEventListener("click", () => {
    if (confirm("¿Borrar a " + c.nombre + " de tu pool?")) {
      campeones = campeones.filter((x) => x.id !== c.id);
      guardar(); pintar();
    }
  });
  fila.append(bV, bD, crear("span", "espacio"), bE, bB);
  tarjeta.append(fila);
  return tarjeta;
}

// ---------- Formulario ----------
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
  if (existente) Object.assign(existente, datos);
  else campeones.push({ id: nuevoId(), v: 0, d: 0, ...datos });
  guardar();
  $("panel-form").hidden = true;
  pintar();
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
      campeones = datos.map((c) => ({
        id: nuevoId(), nombre: String(c.nombre), rol: ROLES.includes(c.rol) ? c.rol : "Top",
        nivel: NIVELES[c.nivel] ? c.nivel : "comodo", build: String(c.build || ""), plan: String(c.plan || ""),
        bien: String(c.bien || ""), mal: String(c.mal || ""), v: Number(c.v) || 0, d: Number(c.d) || 0,
      }));
      guardar(); pintar();
    } catch (e) {
      alert("El archivo no es una copia válida de tu champion pool.");
    }
  };
  lector.readAsText(archivo);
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

inicializar();
pintar();
