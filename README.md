# Trayectorias Vitales: guía de despliegue (Vercel + Supabase)

Con esta guía, la app queda publicada en internet **sin pagar por almacenamiento y sin registrar tarjeta**. Cualquier persona puede enviar su historia desde el celular ingresando con Google. El administrador revisa los envíos y publica las historias.

Tiempo estimado: 1 a 2 horas. No necesita programar: solo hay que copiar y pegar.

## Cómo se guarda la información

| Qué | Dónde | Cuánto tiempo |
| --- | --- | --- |
| Datos de la persona, texto de la historia, consentimiento y **firma** | Base de datos | Siempre. Son la prueba de la autorización |
| Fotos y audio **originales** de cada envío | Archivos privados | **7 días.** Una tarea automática los borra cada noche |
| Portada, hasta 6 fotos y video de las historias **publicadas** | Archivos públicos | Mientras la historia esté publicada |

**Importante para el equipo:** dentro de los 7 días siguientes a cada envío, descargue las fotos y el audio desde **Admin** para producir la narrativa digital. La app muestra un aviso con la fecha límite de cada envío.

## Qué necesita antes de empezar

| Qué | Para qué |
| --- | --- |
| Una cuenta de Google (ideal: la institucional) | Crear el acceso con Google y entrar a Supabase |
| Una cuenta de GitHub | Guardar el código y entrar a Supabase y Vercel |
| La cuenta de Vercel (la misma del Metaverso MTIE) | Publicar la app |
| Opcional: una clave de la API de Claude | Revisión con IA de los comentarios. Sin ella, los comentarios que pasan el filtro de palabras quedan pendientes hasta que el administrador los apruebe |

## Límites del plan gratuito de Supabase

- **1 GB de archivos.** Como los originales se borran a los 7 días, alcanza para unas 3.000 fotos por semana, o unas 150 historias con audio de 5 MB.
- **Máximo 50 MB por archivo.** La app limita las fotos y audios a 20 MB y los videos a 50 MB. Los videos más pesados se publican con el enlace de YouTube.
- **El proyecto se pausa tras 7 días sin actividad.** La tarea diaria de limpieza lo mantiene activo. Si alguna vez se pausa, se reactiva en el panel de Supabase con **Restore project**.
- **El correo integrado de Supabase solo llega al equipo del proyecto.** Por eso el ingreso principal es con Google. El ingreso con enlace al correo es opcional y requiere el paso 9.

## Qué hay en la carpeta

| Archivo | Qué es |
| --- | --- |
| `public/index.html`, `public/app.js` | La app: pantallas, consentimiento, galería y panel de administración |
| `public/supabase-config.js` | Aquí se pegan la dirección y la clave pública de Supabase (paso 3) |
| `public/manifest.webmanifest`, `public/sw.js`, íconos | Permiten instalar la app en el celular |
| `supabase.sql` | Crea las tablas, las reglas de seguridad y los depósitos de archivos (paso 2) |
| `api/comentar.js` | Servidor que modera y guarda los comentarios |
| `api/limpieza.js` | Tarea diaria que borra los originales con más de 7 días |
| `vercel.json`, `package.json` | Configuración para Vercel, incluida la tarea diaria |

## Paso 1. Crear el proyecto en Supabase

1. Entre a <https://supabase.com> y toque **Start your project**. Puede entrar con GitHub. No pide tarjeta.
2. Toque **New project**:
   - **Name:** `trayectorias-vitales`
   - **Database Password:** genere una y guárdela en un lugar seguro.
   - **Region:** la más cercana, por ejemplo **South America (São Paulo)** o **East US**.
3. Toque **Create new project** y espere uno o dos minutos.

## Paso 2. Crear la base de datos y las reglas

1. En el menú izquierdo abra **SQL Editor → New query**.
2. Abra el archivo `supabase.sql`, copie **todo** su contenido, péguelo y toque **Run**. Debe decir *Success*.
3. **Nombre a los administradores.** En una consulta nueva, escriba esta línea con el correo real, en minúsculas, y toque **Run**:
   ```sql
   insert into public.admins (email) values ('coordinacion@universidad.edu.co');
   ```
   Repita con cada administrador. Cada uno debe ingresar a la app con ese mismo correo de Google.

El archivo `supabase.sql` se puede ejecutar varias veces sin error: si algo ya existe, lo rehace.

## Paso 3. Copiar la dirección y las claves

1. Abra **Project Settings** (engranaje) → **API** (puede aparecer como **Data API** y **API Keys**).
2. Copie estos tres valores:
   - **Project URL**, por ejemplo `https://abcdefgh.supabase.co`
   - **anon public** o **Publishable key**: es pública
   - **service_role** o **Secret key**: es **secreta**, solo va en Vercel
3. Abra `public/supabase-config.js` y pegue la **Project URL** y la clave **anon/publishable**. **Nunca** pegue ahí la clave secreta.

## Paso 4. Activar el ingreso con Google

Primero se crea un permiso en Google y luego se conecta a Supabase.

**En Google Cloud:**

1. Entre a <https://console.cloud.google.com> con la cuenta institucional y cree un proyecto llamado `trayectorias-vitales`.
2. Abra **APIs y servicios → Pantalla de consentimiento de OAuth** (o **Google Auth Platform**) y elija el tipo **Externo**:
   - **Nombre de la app:** Trayectorias Vitales
   - **Correo de asistencia:** el suyo
   - Logo opcional: `icon-192.png`
   - Guarde.
3. Publique la app con **Publicar app → En producción**, para que cualquier persona pueda ingresar.
4. Abra **Credenciales → Crear credenciales → ID de cliente de OAuth**. Elija el tipo **Aplicación web**.
5. En **URI de redireccionamiento autorizados**, agregue `https://SU-PROYECTO.supabase.co/auth/v1/callback`. Use su Project URL del paso 3, seguida de `/auth/v1/callback`.
6. Toque **Crear** y copie el **ID de cliente** y el **Secreto del cliente**.

**En Supabase:**

7. Abra **Authentication → Sign In / Providers → Google**, actívelo, pegue el ID de cliente y el secreto, y toque **Save**.

## Paso 5. Subir el código a GitHub

1. Entre a <https://github.com/new>.
2. Nombre del repositorio: `trayectorias-vitales`. Márquelo **Private** y toque **Create repository**.
3. Toque **uploading an existing file** y arrastre **todo el contenido** de la carpeta descomprimida: las carpetas `api` y `public` y los demás archivos. La carpeta en sí no se sube.
4. Toque **Commit changes**.

## Paso 6. Publicar en Vercel

1. Entre a <https://vercel.com/new> con la cuenta del Metaverso MTIE.
2. En **Import Git Repository**, elija `trayectorias-vitales`.
3. En **Framework Preset**, elija **Other**.
4. Abra **Environment Variables** y agregue:
   - `SUPABASE_URL`: la Project URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: la clave **secreta** (service_role o Secret key).
   - `CRON_SECRET`: una frase larga inventada, por ejemplo `mariposa-amarilla-2026-trayectorias`. Protege la tarea diaria.
   - `ANTHROPIC_API_KEY` (opcional): la clave de la API de Claude.
5. Toque **Deploy**. Vercel le da una dirección, por ejemplo `trayectorias-vitales.vercel.app`.

La tarea diaria de limpieza se activa sola, porque ya está configurada en `vercel.json`. Corre una vez al día, cerca de las 4 a. m. hora de Colombia.

## Paso 7. Autorizar la dirección de la app en Supabase

Sin este paso, el ingreso no regresa a la app.

1. En Supabase abra **Authentication → URL Configuration**.
2. En **Site URL**, escriba la dirección de Vercel completa, por ejemplo `https://trayectorias-vitales.vercel.app`.
3. En **Redirect URLs**, agregue `https://trayectorias-vitales.vercel.app/**` y toque **Save**.

## Paso 8. Probar todo antes de anunciarla

Hágalo desde un celular:

- [ ] Abrir la app: se ven Inicio, Historias y Metaverso.
- [ ] Ingresar con Google con una cuenta que no sea del equipo.
- [ ] Enviar una historia de prueba con texto, otra con audio y otra con fotos y firma.
- [ ] Con el correo de administrador, ver los envíos en **Admin**, abrir las fotos y el audio, y ver el aviso con la fecha de borrado.
- [ ] Publicar un envío y confirmar que se ve en **Historias** sin iniciar sesión.
- [ ] Publicar un comentario amable: debe salir publicado, o en revisión si no hay clave de Claude.
- [ ] Publicar un comentario grosero: debe bloquearse.
- [ ] Reportar un comentario y revisarlo en **Admin → Comentarios**.
- [ ] En Vercel, abrir **Settings → Cron Jobs** y tocar **Run** en `/api/limpieza`. Debe responder `ok`.
- [ ] Instalar la app en la pantalla de inicio (ver abajo).
- [ ] Borrar los envíos de prueba en **Table Editor → envios** y sus archivos en **Storage → envios**.

## Instalar la app en el celular

- **Android (Chrome):** abra la dirección y toque **Instalar app** o el menú ⋮ → **Agregar a pantalla principal**.
- **iPhone (Safari):** abra la dirección, toque **Compartir** y luego **Agregar a pantalla de inicio**.

## Paso 9 (opcional). Ingreso con enlace al correo

Sirve para personas que no tienen cuenta de Google. Supabase necesita un servidor de correo propio para enviar a cualquier dirección. Hay proveedores con plan gratuito, como Brevo o Resend, y también sirve el correo institucional si el área de sistemas le da los datos SMTP.

1. Cree una cuenta en el proveedor y obtenga los datos **SMTP**: servidor, puerto, usuario y contraseña.
2. En Supabase abra **Project Settings → Authentication → SMTP Settings**, active **Enable Custom SMTP** y pegue esos datos.
3. Pruebe el ingreso con correo desde la app.

Mientras no haga este paso, el botón **Enviarme el enlace** solo funcionará para los correos del equipo de Supabase.

## Cambiar datos de la institución, WhatsApp, YouTube o metaverso

Al inicio de `public/app.js` está el bloque `CONFIG`. Ahí se cambian el nombre de la institución, el NIT, el correo, el enlace a la política de datos, el número de WhatsApp, la lista de YouTube y la dirección del metaverso. Edítelo en GitHub con el lápiz y toque **Commit changes**. Vercel publica la nueva versión solo.

Para guardar los originales más o menos tiempo, cambie `DIAS_ARCHIVOS` al inicio de `public/app.js` y `DIAS` en `api/limpieza.js`. Ponga el mismo número en los dos.

Los colores y las fuentes están en el bloque **MARCA** de `public/index.html`.

## Costos y condiciones

- **Supabase (plan Free):** USD 0, sin tarjeta, dentro de los límites de arriba.
- **Vercel (plan Hobby, gratuito):** Vercel lo limita a uso personal y no comercial. Si la institución lo considera uso institucional o comercial, corresponde el plan Pro.
- **Google Cloud (ingreso con Google):** gratuito.
- **API de Claude (opcional):** se cobra por uso. Moderar un comentario cuesta una fracción de centavo.

## Protección de datos

- **Política de tratamiento:** publique la política de tratamiento de datos de la institución, ponga su enlace en `CONFIG.politica` y complete los datos de la institución.
- **Registro ante la SIC:** consulte con el área jurídica si la base de datos debe inscribirse ante la Superintendencia de Industria y Comercio.
- **Quién ve qué:** solo los administradores ven los envíos completos (datos, documento, firma). Cada participante ve únicamente el suyo.
- **Borrado de originales:** el borrado a los 7 días reduce el riesgo, pero el consentimiento y la firma se conservan como prueba de la autorización.
