# Mi champion pool · LoL

Aplicación web para guardar y organizar tu champion pool de League of Legends: campeones por rol, nivel de dominio, runas y build, plan de juego, matchups y registro de victorias y derrotas.

Es una web estática (HTML, CSS y JavaScript sin proceso de compilación). Funciona de dos maneras:

- **Sin cuenta**: los datos se guardan en el `localStorage` del navegador.
- **Con cuenta** (Firebase): inicias sesión con correo o Google y tu pool se sincroniza entre el PC, el móvil y cualquier otro equipo.

## Estructura

```
index.html
css/style.css
js/app.js               lógica de la app
js/nube.js              cuentas y sincronización (Firebase)
js/firebase-config.js   TU configuración de Firebase (hay que rellenarla)
firestore.rules         reglas de seguridad de la base de datos
```

## 1. Configurar Firebase (una sola vez, plan gratuito)

1. Entra en <https://console.firebase.google.com> y crea un proyecto.
2. En **Configuración del proyecto → Tus apps**, añade una app **Web** (`</>`). Copia el objeto `firebaseConfig` que te muestra.
3. Pega `apiKey`, `authDomain`, `projectId` y `appId` en `js/firebase-config.js`. Estos valores no son secretos.
4. **Authentication → Sign-in method**: activa **Correo electrónico/contraseña** y, si quieres, **Google**.
5. **Firestore Database → Crear base de datos** (modo producción, la región que prefieras, por ejemplo `eur3`).
6. En la pestaña **Reglas** de Firestore, pega el contenido de `firestore.rules` y pulsa **Publicar**. Estas reglas hacen que cada usuario solo pueda leer y escribir sus propios datos.
7. **Authentication → Configuración → Dominios autorizados**: añade `TU-USUARIO.github.io`. `localhost` ya viene autorizado.

## 2. Probarla en local

Como usa módulos de JavaScript, no funciona abriendo `index.html` con doble clic. Arranca un servidor local en la carpeta del proyecto:

```
python -m http.server 8000
```

y abre <http://localhost:8000>. (También sirve la extensión Live Server de VS Code.)

## 3. Publicarla con GitHub Pages

1. Sube el proyecto a un repositorio en la rama `main`.
2. **Settings → Pages → Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En un minuto estará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Uso

- Pulsa **Iniciar sesión**, crea tu cuenta y entra desde cualquier dispositivo con el mismo correo.
- Si tu cuenta está vacía y ya tenías datos en ese navegador, la app te ofrece subirlos.
- Los cambios se ven en tiempo real en todos los dispositivos con la sesión abierta.
- **Exportar** e **Importar** siguen funcionando como copia de seguridad. Con la sesión iniciada, importar sustituye el pool de tu cuenta.
- Si no rellenas `firebase-config.js`, la app funciona igual pero solo en modo local y no muestra el botón de iniciar sesión.
