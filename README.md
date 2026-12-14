# AgroSmart

Plataforma multi-finca para la administración, el control operativo y la trazabilidad de explotaciones agrícolas: cultivos, riego, inventarios, cosecha y comercialización.

> **Estado real:** el proyecto está en desarrollo. Hoy el backend ofrece ingreso de usuarios, creación y consulta de fincas, asignación de usuarios a fincas con un rol y separación de datos por finca. Todo lo demás está en diseño. Ver [Estado actual](#estado-actual-del-proyecto).

**Rama de entrega:** `backend`

---

## Descripción: ¿Qué problema resuelve?

En las explotaciones agrícolas tradicionales, la información operativa (riegos, fertilizaciones, siembras, análisis de suelo, consumo de insumos, producción y ventas) suele llevarse en cuadernos, hojas de cálculo aisladas o registros informales. Esto provoca:

* **Pérdida de trazabilidad agronómica:** es difícil conocer el historial real de labores por parcela y cultivo.
* **Descontrol de inventarios:** sobreuso o falta de insumos y semillas.
* **Desorden multi-finca:** falta de aislamiento entre fincas cuando una persona gestiona varias con distintas responsabilidades.
* **Baja conectividad:** dependencia de internet en zonas rurales con señal intermitente.
* **Cálculos financieros propensos a error:** liquidaciones, facturas y nómina manuales.

**AgroSmart** busca centralizar estos procesos, garantizando el aislamiento de datos por finca. La separación por finca es lo que se construye primero.

## Objetivo general

Desarrollar una solución web modular y multi-finca para administrar y auditar los procesos operativos, agronómicos, de inventario y comerciales de una explotación agrícola, con integridad de datos y trazabilidad desde la preparación del terreno hasta la comercialización.

---

## Estado actual del proyecto

**Fase:** Etapa 1 en curso (base multi-finca y seguridad).

### Funciona hoy (backend, rama `backend`)

| Función | Ruta | Resultado |
| :--- | :--- | :--- |
| Estado del servidor y de la base de datos | `GET /api/health` | 200 con `db: connected`; 503 con `db: disconnected` si falla la conexión |
| Inicio de sesión | `POST /api/auth/login` | 200 con token JWT; 401 si las credenciales son incorrectas |
| Crear finca | `POST /api/fincas` | 201; quien la crea queda asignado como AdminFinca |
| Consultar una finca | `GET /api/fincas/:id` | 401 sin token; 403 si el usuario no pertenece a la finca |

Además:
* Las contraseñas se guardan con hash bcrypt.
* Un usuario puede estar asignado a una finca con un rol (colección `usuariofincas`).
* `scripts/seed.js` carga usuarios, fincas y asignaciones de prueba.

Las evidencias con capturas están en [`docs/Evidencias_Backend_AgroSmart.docx`](docs/Evidencias_Backend_AgroSmart.docx).

### Próximas etapas

* [ ] Terrenos y siembras (parcelas, cultivos, siembras).
* [ ] Inventario (insumos, semillas, maquinaria).
* [ ] Cosechas y producción.
* [ ] Costos, ventas, facturas y nómina.
* [ ] Reportes y trazabilidad.
* [ ] Resto de la gestión de usuarios y permisos (RF-001 a RF-003): recuperación de contraseña, administración completa de usuarios y roles.
* [ ] Frontend (Vue 3).
* [ ] Despliegue de pruebas.

### Diseño ya documentado (no implica que esté construido)

* Requisitos y SRS: `docs/SRS/`, `docs/requisitos.md`
* Reglas de negocio: `docs/reglas-de-negocio.md`
* Matriz de roles y permisos: `docs/roles-y-permisos.md`
* Decisiones de arquitectura: `docs/decisiones.md`

---

## Tecnologías

**En uso en el backend:** Node.js, Express, MongoDB (MongoDB Atlas) con Mongoose, JSON Web Tokens, bcrypt y nodemon.

**Previstas en el diseño, aún sin verificar su uso en el código:** Zod (validación), helmet, express-rate-limit y cors (seguridad), Swagger/OpenAPI, pdfkit y exceljs (reportes), nodemailer, Docker Compose con *Replica Set*, Vue 3 con Vite y Pinia (frontend) y despliegue en Render.

---

## Estructura de carpetas

Estructura actual del backend (parcial):

```text
backend/
├── package.json
├── .env.example            # Plantilla de variables de entorno
├── scripts/
│   └── seed.js             # Carga datos de prueba (usuarios, fincas y asignaciones)
├── src/
│   ├── app.js              # Configuración de Express y rutas
│   ├── server.js           # Conexión a MongoDB e inicio del servidor
│   ├── modules/            # Módulos del dominio (hoy: usuarios, parcelas)
│   ├── routes/
│   ├── services/
│   ├── utils/
│   └── validations/
└── test/
    └── auth-fincas.test.js # Pruebas de ingreso y permisos por finca
```

Otras carpetas de la raíz del repositorio: `docs/` (documentación), `frontend/` (interfaz Vue 3 + Vite con login y paneles por rol) y `cultivos-app/` (`docker-compose.yml` local).

---

## Requisitos

1. **Node.js:** Versión `20.19.0` o superior y `npm`.
2. **Base de datos MongoDB:** MongoDB Atlas (cluster gratuito) o MongoDB local con Docker (`docker compose -f .\cultivos-app\docker-compose.yml up -d`).
3. **Git.**
4. **Cliente HTTP:** Thunder Client, Postman o curl.

---

## Instalación y ejecución

### 1. Clonar el repositorio y cambiar a la rama de entrega
```powershell
git clone <URL_DEL_REPOSITORIO>
cd AGROSMART
git checkout Backend
cd Backend
```

### 2. Configurar variables de entorno
Crea el archivo `.env` a partir de la plantilla si todavía no existe:
```powershell
Copy-Item .env.example .env
```
Edita `Backend/.env` con tu URI de MongoDB y un `JWT_SECRET` aleatorio y seguro (no uses claves de ejemplo en producción ni subas `.env` al repositorio):
```env
PORT=3000
MONGODB_URI=mongodb+srv://<usuario>:<clave>@<cluster>.mongodb.net/agrosmart
JWT_SECRET=<clave_de_prueba>
JWT_REFRESH_SECRET=<clave_de_prueba>
NODE_ENV=development
```
Para una base local, usa `mongodb://localhost:27017/agrosmart`. El archivo `.env` está en `.gitignore`.

### 3. Instalar dependencias, inicializar roles y ejecutar el servidor
```powershell
npm install
npm run init-roles
npm run dev
```
El servidor quedará escuchando en `http://localhost:3000`.

### 4. Verificar
`GET http://localhost:3000/api/health` debe responder:
```json
{ "ok": true, "service": "AgroSmart API", "db": "connected" }
```

**Si la conexión a MongoDB falla** (por ejemplo, si `MONGODB_URI` no empieza por `mongodb://` o `mongodb+srv://`), el servidor sigue activo en modo degradado, muestra el error en la consola y `/api/health` responde 503 con `"db": "disconnected"`. Corrige `MONGODB_URI` y reinicia.

### Autenticación y fincas

Ejecuta `npm run init-roles` una vez en cada base de datos antes de usar las rutas protegidas. Crea los roles base ausentes sin modificar roles existentes. Las asignaciones de `Backend` conservan sus campos `usuario`, `finca` y `rol`; el nombre del rol debe corresponder a un documento activo en `roles`.

Los tokens emitidos antes de esta integración no incluyen una sesión revocable y dejan de ser válidos; los usuarios deben iniciar sesión nuevamente.

El proyecto incluye `npm run seed` para datos de prueba, pero **elimina todos los usuarios, fincas y asignaciones existentes**. No lo ejecutes sobre una base de datos compartida o con datos que deban conservarse.

1. `POST /api/auth/login` con `{"email":"usuario@ejemplo.com","password":"<contraseña>"}` devuelve `accessToken` y `fincas` asignadas y activas, y establece una cookie de renovación.
2. `POST /api/auth/seleccionar-finca`, con `Authorization: Bearer <accessToken>` y `{"fincaId":"<id>"}`, valida la asignación y devuelve otro `accessToken` con el contexto autorizado.
3. `GET /api/fincas/<id>`, con el token del paso anterior, consulta la finca seleccionada si el rol activo tiene el permiso `{ modulo: "fincas", accion: "R" }`. Sin sesión válida responde `401`; sin asignación, contexto o permiso válido responde `403`. Los clientes anteriores deben actualizarse para seleccionar la finca antes de consultar su detalle.
4. `POST /api/auth/refresh`, con la cookie y la cabecera `X-AgroSmart-Request: 1`, rota la cookie y devuelve un nuevo `accessToken`. Si el contexto deja de ser válido, devuelve `fincaId: null` y se debe seleccionar una finca nuevamente.
5. `POST /api/auth/logout`, con la misma cookie y cabecera, revoca la sesión y borra la cookie. Los tokens de acceso de esa sesión dejan de funcionar inmediatamente. Si la cookie falta o ya no corresponde a una sesión, responde `401`.

El correo de registro admite hasta 50 caracteres y la contraseña entre 6 caracteres y 72 bytes UTF-8. Las contraseñas anteriores que superen 72 bytes deben cambiarse antes de poder iniciar sesión; aún no existe una ruta de restablecimiento.

Los tokens de acceso duran 15 minutos y las sesiones tienen una duración máxima de siete días desde el ingreso. La cookie es `HttpOnly`, `SameSite=Strict` y `Secure`, salvo en `NODE_ENV=development` o `test`. Los clientes deben conservarla y enviar la cabecera indicada; cualquier configuración de CORS con credenciales debe permitir únicamente orígenes confiables.

El inicio de sesión permite 10 intentos por IP cada 15 minutos, con contador en memoria local: para varios procesos se requiere un almacenamiento compartido y configurar de forma segura los proxies del despliegue. La comprobación de permisos se aplica al detalle y las asignaciones de fincas: crear requiere `C` y actualizar requiere `U` en `usuarios-fincas`. Las futuras rutas deberán declarar sus propios permisos. La administración de roles y la auditoría aún no están implementadas.

### Pruebas automatizadas

Desde `Backend`, con MongoDB local disponible en el puerto 27017:

```powershell
npm test
```

Las pruebas crean y eliminan una base de datos temporal con nombre aleatorio. Para usar otro servidor de pruebas, define `TEST_MONGODB_URI`; utiliza únicamente un servidor donde esté permitido crear y eliminar bases de datos de prueba. La base configurada por `MONGODB_URI` no se utiliza.

---

## Usuarios de prueba (creados por el seed)

| Usuario | Contraseña | Finca y rol |
| :--- | :--- | :--- |
| `admin@agrosmart.test` | `Password123*` | SuperAdmin |
| `carlos@agrosmart.test` | `Password123*` | Finca El Mirador, AdminFinca |
| `ana@agrosmart.test` | `Password123*` | Finca La Esperanza, Agrónomo |

Son datos de prueba. No uses estas contraseñas en ningún entorno real.

---

## Cómo probar

Para las rutas protegidas, envía la cabecera `Authorization: Bearer <token>`.

**1. Ingreso correcto**
```
POST /api/auth/login
{ "email": "carlos@agrosmart.test", "password": "Password123*" }
→ 200 { "ok": true, "message": "Inicio de sesión exitoso", "token": "<jwt>" }
```

**2. Ingreso incorrecto**
```
POST /api/auth/login
{ "email": "carlos@agrosmart.test", "password": "ClaveIncorrecta123" }
→ 401 { "ok": false, "message": "Credenciales inválidas" }
```

**3. Consulta de finca sin sesión**
```
GET /api/fincas/:id
→ 401 { "ok": false, "message": "Acceso denegado: token de sesión no proporcionado" }
```

**4. Consulta de una finca a la que el usuario no pertenece** (por ejemplo, Carlos sobre Finca La Esperanza)
```
GET /api/fincas/:id
→ 403 { "ok": false, "message": "Acceso denegado: no perteneces a esta finca" }
```

**5. Consulta de la finca asignada** (por ejemplo, Carlos sobre Finca El Mirador)
```
GET /api/fincas/:id
→ 200 con los datos de la finca
```

**Pruebas automatizadas:** el archivo `test/auth-fincas.test.js` cubre el ingreso y los permisos por finca. Ver [Siguientes pasos](#siguientes-pasos).

---

## Permisos y asignaciones

* Todas las rutas de fincas exigen sesión.
* Un usuario solo puede consultar las fincas a las que está asignado.
* Quien crea una finca queda asignado como AdminFinca.
* Las asignaciones usuario–finca–rol se crean hoy de dos formas: automáticamente al crear una finca (el creador queda como AdminFinca, probado con el SuperAdmin) y con el script `scripts/seed.js` para los datos de prueba.
* La ruta para asignar usuarios adicionales a una finca está prevista como siguiente paso.

---

## Siguientes pasos

| Actividad | Estado | Siguiente paso |
| :--- | :--- | :--- |
| Pruebas automatizadas (`test/auth-fincas.test.js`) | Archivo de pruebas creado | Ejecutarlas y documentar el comando y su resultado |
| Ruta para asignar usuarios adicionales a una finca | Previsto | Implementarla y definir qué rol puede usarla |
| Módulos del SRS (terrenos y siembras, inventario, cosechas, costos, reportes, trazabilidad) | Previsto | Construirlos en las siguientes etapas |
