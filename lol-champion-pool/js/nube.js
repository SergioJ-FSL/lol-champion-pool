// Cuentas y sincronización con Firebase (Authentication + Firestore).
// Los módulos de Firebase se cargan bajo demanda: si no hay configuración o no hay red,
// la app sigue funcionando en modo local.
import { firebaseConfig } from "./firebase-config.js";

const VERSION = "10.14.1";
const BASE = "https://www.gstatic.com/firebasejs/" + VERSION + "/";

export const nubeConfigurada = !firebaseConfig.apiKey.startsWith("PEGA");

let A, F, auth, db;

export async function iniciarNube(alCambiarUsuario) {
  if (!nubeConfigurada) return false;
  try {
    const [app, autenticacion, firestore] = await Promise.all([
      import(BASE + "firebase-app.js"),
      import(BASE + "firebase-auth.js"),
      import(BASE + "firebase-firestore.js"),
    ]);
    A = autenticacion;
    F = firestore;
    const instancia = app.initializeApp(firebaseConfig);
    auth = A.getAuth(instancia);
    db = F.getFirestore(instancia);
    A.onAuthStateChanged(auth, alCambiarUsuario);
    return true;
  } catch (e) {
    return false;
  }
}

// ---------- Cuenta ----------
export const registrar = (email, clave) => A.createUserWithEmailAndPassword(auth, email, clave);
export const entrar = (email, clave) => A.signInWithEmailAndPassword(auth, email, clave);
export const entrarConGoogle = () => A.signInWithPopup(auth, new A.GoogleAuthProvider());
export const recuperarClave = (email) => A.sendPasswordResetEmail(auth, email);
export const salir = () => A.signOut(auth);

// ---------- Datos: usuarios/{uid}/campeones/{id} ----------
const coleccion = (uid) => F.collection(db, "usuarios", uid, "campeones");
const documento = (uid, id) => F.doc(db, "usuarios", uid, "campeones", id);

export function suscribir(uid, alRecibir, alFallar) {
  return F.onSnapshot(
    coleccion(uid),
    (instantanea) => alRecibir(instantanea.docs.map((d) => ({ ...d.data(), id: d.id }))),
    alFallar
  );
}

export const guardarCampeon = (uid, c) => F.setDoc(documento(uid, c.id), c);
export const borrarCampeon = (uid, id) => F.deleteDoc(documento(uid, id));

// Sustituye todo el pool de la cuenta (una sola operación atómica, máx. 500 campeones)
export async function reemplazarTodo(uid, lista) {
  const actuales = await F.getDocs(coleccion(uid));
  const lote = F.writeBatch(db);
  actuales.forEach((d) => lote.delete(d.ref));
  lista.forEach((c) => lote.set(documento(uid, c.id), c));
  await lote.commit();
}
