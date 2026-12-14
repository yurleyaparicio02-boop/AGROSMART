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

Otras carpetas de la raíz del repositorio: `docs/` (documentación), `frontend/` y `cultivos-app/` (sin implementar).

---

## Requisitos

1. **Node.js** 18.x o 20.x LTS y `npm`.
2. **Una base MongoDB de prueba.** Ya se probó con MongoDB Atlas (cluster gratuito).
3. **Git.**
4. **Un cliente HTTP** (Thunder Client, Postman o curl).

*Docker no es necesario para lo que funciona hoy.*

---

## Instalación y ejecución

### 1. Clonar el repositorio y cambiar a la rama de entrega
```bash
git clone <URL_DEL_REPOSITORIO>
cd <carpeta-del-repositorio>
git checkout backend
cd backend
```

### 2. Configurar variables de entorno
```bash
cp .env.example .env
```
Edita `.env` con valores **de prueba**. Nunca subas credenciales reales:
```env
PORT=3000
MONGODB_URI=mongodb+srv://<usuario>:<clave>@<cluster>.mongodb.net/agrosmart
JWT_SECRET=<clave_de_prueba>
JWT_REFRESH_SECRET=<clave_de_prueba>
NODE_ENV=development
```
Para una base local, usa `mongodb://localhost:27017/agrosmart`. El archivo `.env` está en `.gitignore`.

### 3. Instalar dependencias y cargar datos de prueba
```bash
npm install
node scripts/seed.js
```

### 4. Iniciar el servidor
```bash
npm run dev
```
El servidor queda en `http://localhost:3000`.

### 5. Verificar
`GET http://localhost:3000/api/health` debe responder:
```json
{ "ok": true, "service": "AgroSmart API", "db": "connected" }
```

**Si la conexión a MongoDB falla** (por ejemplo, si `MONGODB_URI` no empieza por `mongodb://` o `mongodb+srv://`), el servidor sigue activo en modo degradado, muestra el error en la consola y `/api/health` responde 503 con `"db": "disconnected"`. Corrige `MONGODB_URI` y reinicia.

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
