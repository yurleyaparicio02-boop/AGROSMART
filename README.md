# AgroSmart

Plataforma integral multi-finca para la administración, control operativo y trazabilidad de explotaciones agrícolas, con enfoque especializado en la gestión de cultivos, control de riego, inventarios, cosecha y comercialización.

---

## Descripción: ¿Qué problema resuelve el software?

En las explotaciones agrícolas tradicionales, la información operativa (riegos, fertilizaciones, siembras, análisis de suelo, consumo de insumos, producción y ventas) suele llevarse en cuadernos físicos, hojas de cálculo aisladas o registros informales. Esto provoca:

* **Pérdida de trazabilidad agronómica:** Dificultad para conocer el historial real de labores aplicadas sobre cada parcela y cultivo.
* **Descontrol de inventarios:** Sobreutilización o desabastecimiento de insumos y semillas al no vincular las aplicaciones de campo y las recepciones de compra con el stock real.
* **Vulnerabilidad y desorden multi-finca:** Falta de aislamiento entre distintas unidades productivas cuando un administrador o agrónomo gestiona varias fincas con diferentes niveles de responsabilidad.
* **Interrupciones por baja conectividad:** Dependencia total de internet permanente en zonas rurales donde la señal es intermitente.
* **Cálculos financieros propensos a error:** Liquidaciones manuales de ventas, facturas de compra, devoluciones y nómina de trabajadores de campo.

**AgroSmart** centraliza y automatiza estos procesos bajo una arquitectura cliente-servidor segura, garantizando el aislamiento de datos por finca, el descuento atómico de existencias y la continuidad operativa en entornos rurales.

---

## Objetivo General

Desarrollar una solución web modular y multi-finca que permita administrar, controlar y auditar de manera organizada los procesos operativos, agronómicos, de inventario y comerciales de una explotación agrícola, asegurando la integridad de los datos y la trazabilidad completa desde la preparación del terreno hasta la comercialización de la cosecha.

---

## Tecnologías Utilizadas

### Backend (API REST)
* **Entorno de ejecución:** Node.js (v20 LTS)
* **Framework web:** Express.js
* **Base de datos y ODM:** MongoDB 7 (con soporte de *Replica Set* para transacciones ACID) + Mongoose
* **Validación de esquemas:** Zod (prevención de inyección NoSQL y validación estricta de datos)
* **Autenticación y Seguridad:** JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `helmet`, `express-rate-limit`, `cors`
* **Reportes y Notificaciones:** `pdfkit` (exportación a PDF al vuelo), `exceljs` (exportación a Excel), `nodemailer` (recuperación de contraseñas)
* **Documentación y Pruebas:** Swagger / OpenAPI (`swagger-ui-express`), Jest + Supertest, ESLint

### Frontend (Interfaz de Usuario)
* **Framework:** Vue 3 (Composition API) + Vite
* **Gestión de estado y enrutamiento:** Pinia + Vue Router
* **Cliente HTTP:** Axios (con interceptores para renovación automática de tokens y manejo de errores)

### Infraestructura y Despliegue
* **Entorno local:** Docker + Docker Compose (base de datos MongoDB local)
* **Despliegue de pruebas:** Render (Web Service unificado) + MongoDB Atlas (Cluster M0)

---

## Estructura de Carpetas del Proyecto

```text
cultivos-app/
├── README.md                        # Guía general de instalación y arquitectura
├── docker-compose.yml               # Base de datos MongoDB local con replica set (rs0)
├── .gitignore                       # Exclusión de node_modules, .env y backend/public
├── docs/                            # Documentación técnica y funcional del proyecto
│   ├── SRS/                         # Especificaciones de requerimientos (RF y RNF)
│   ├── decisiones.md                # Registro de decisiones de arquitectura (ADRs)
│   ├── requisitos.md                # Requerimientos funcionales agrupados por módulo
│   ├── reglas-de-negocio.md         # Catálogo centralizado de reglas de negocio
│   ├── roles-y-permisos.md          # Matriz de control de acceso (RBAC)
│   └── modelo-datos/                # Diagrama y diccionario de colecciones Mongoose
├── backend/
│   ├── package.json
│   ├── .env.example                 # Plantilla de variables de entorno
│   ├── public/                      # Compilado de Vue 3 en producción (ignorado en Git)
│   ├── scripts/
│   │   └── seed.js                  # Creación inicial de roles base y usuario SuperAdmin
│   ├── src/
│   │   ├── app.js                   # Configuración de Express, middlewares y rutas
│   │   ├── server.js                # Conexión a MongoDB e inicio del servidor HTTP
│   │   ├── config/                  # Variables de entorno, conexión DB y Swagger
│   │   ├── middlewares/             # Auth JWT, contexto multi-finca, RBAC, Zod, auditoría y errores
│   │   ├── services/                # Servicios compartidos (exportación PDF/Excel, correo)
│   │   ├── utils/                   # Utilidades de respuesta, paginación y errores HTTP
│   │   └── modules/                 # Módulos del dominio (routes, controller, service, schema, model)
│   │       ├── auth/
│   │       ├── fincas/
│   │       ├── roles/
│   │       ├── usuarios/
│   │       ├── empleados/
│   │       ├── parcelas/
│   │       ├── proveedores/
│   │       ├── insumos/
│   │       ├── semillas/
│   │       ├── maquinaria/
│   │       ├── preparaciones/
│   │       ├── analisis-suelo/
│   │       ├── cultivos/
│   │       ├── siembras/
│   │       ├── riegos/
│   │       ├── fertilizaciones/
│   │       ├── plagas/
│   │       ├── sustratos/
│   │       ├── procesos/
│   │       ├── produccion/
│   │       ├── ventas/
│   │       ├── facturas/
│   │       ├── nomina/
│   │       ├── tareas/
│   │       ├── estadisticas/
│   │       └── auditoria/
│   └── tests/                       # Pruebas automatizadas de integración y reglas de negocio
└── frontend/                        # Aplicación cliente Vue 3 + Vite
```

---

## Requisitos para Ejecutar el Proyecto

Antes de instalar el proyecto en tu entorno local, asegúrate de contar con:

1. **Node.js:** Versión `20.19.0` o superior.
2. **Gestor de paquetes:** `npm` (incluido con Node.js).
3. **Docker y Docker Compose:** Necesarios para levantar MongoDB configurado como *Replica Set* (`rs0`), indispensable para ejecutar las transacciones atómicas de inventarios y ventas. *(Opcionalmente, puedes usar una URI de MongoDB Atlas).*
4. **Git:** Para clonar el repositorio y gestionar ramas de trabajo.
5. **Cliente HTTP:** Postman, Thunder Client o navegador web para probar los endpoints y la documentación en Swagger.

---

## Instrucciones de Instalación y Ejecución

### 1. Clonar el repositorio
```powershell
git clone <URL_DEL_REPOSITORIO>
cd AGROSMART
```

### 2. Levantar la base de datos local con Docker
Inicia el contenedor de MongoDB con soporte de transacciones:
```powershell
docker compose -f .\cultivos-app\docker-compose.yml up -d
```

### 3. Configurar variables de entorno del backend
Crea el archivo `.env` a partir de la plantilla si todavía no existe:
```powershell
cd .\Backend
Copy-Item .env.example .env
```
Edita `Backend/.env` con tu URI de MongoDB y un `JWT_SECRET` aleatorio y seguro. No uses las claves de ejemplo en producción ni compartas el archivo `.env`.

### 4. Instalar dependencias y ejecutar el servidor
```powershell
npm install
npm run dev
```
El servidor quedará escuchando en `http://localhost:3000`.
* **Verificación de salud:** `GET http://localhost:3000/api/health`

### Autenticación y fincas

El backend requiere documentos en `usuarios`, `fincas`, `roles` y `usuariosfincas`: el usuario debe estar activo y tener la contraseña almacenada como hash bcrypt; la asignación activa debe referenciar una finca y un rol activos. Actualmente no hay rutas de registro ni carga inicial de estos datos.

Para preparar **solo una base local de desarrollo**, genera un hash bcrypt desde `Backend`:

```powershell
node -e "require('bcryptjs').hash('solo-para-pruebas', 12).then(console.log)"
```

En `mongosh`, conectado a la base local configurada en `MONGODB_URI`, sustituye `<hash-generado>` por el resultado y ejecuta:

```javascript
const usuario = db.usuarios.insertOne({ nombre: 'Prueba', email: 'prueba@example.invalid', password: '<hash-generado>', activo: true });
const finca = db.fincas.insertOne({ nombre: 'Finca de prueba', ubicacion: 'Local', activo: true });
const rol = db.roles.insertOne({ nombre: 'lector', activo: true, permisos: [{ modulo: 'fincas', accion: 'R' }] });
db.usuariosfincas.insertOne({ usuarioId: usuario.insertedId, fincaId: finca.insertedId, rolId: rol.insertedId, activo: true });
```

El correo y la contraseña de ejemplo son exclusivamente para desarrollo. Las asignaciones existentes deben referenciar un documento de `roles` activo; un identificador de rol sin documento no concede acceso.

1. `POST /api/auth/login` con `{"email":"usuario@ejemplo.com","password":"<contraseña>"}` devuelve `accessToken` y `fincas` asignadas y activas, y establece una cookie de renovación.
2. `POST /api/auth/seleccionar-finca`, con `Authorization: Bearer <accessToken>` y `{"fincaId":"<id>"}`, valida la asignación y devuelve otro `accessToken` con el contexto autorizado.
3. `GET /api/fincas/<id>`, con el token del paso anterior, consulta la finca seleccionada si el rol activo tiene el permiso `{ modulo: "fincas", accion: "R" }`. Sin sesión válida responde `401`; sin asignación, contexto o permiso válido responde `403`.
4. `POST /api/auth/refresh`, con la cookie y la cabecera `X-AgroSmart-Request: 1`, rota la cookie y devuelve un nuevo `accessToken`. Si el contexto deja de ser válido, devuelve `fincaId: null` y se debe seleccionar una finca nuevamente.
5. `POST /api/auth/logout`, con la misma cookie y cabecera, revoca la sesión y borra la cookie. Los tokens de acceso de esa sesión dejan de funcionar inmediatamente.

Los tokens de acceso duran 15 minutos y las sesiones tienen una duración máxima de siete días desde el ingreso. La cookie es `HttpOnly`, `SameSite=Strict` y `Secure`, salvo en `NODE_ENV=development` o `test`. Los clientes deben conservarla y enviar la cabecera indicada; si se habilita CORS, deben permitirse únicamente orígenes confiables.

El inicio de sesión permite 10 intentos por IP cada 15 minutos, con contador en memoria local: para varios procesos se requiere un almacenamiento compartido y configurar de forma segura los proxies del despliegue. La comprobación de permisos está aplicada a la ruta de finca disponible; las futuras rutas deberán declarar sus propios permisos. Todavía no están implementados registro, administración de roles ni auditoría.

### Pruebas automatizadas

Desde `Backend`, con MongoDB local disponible en el puerto 27017:

```powershell
npm test
```

Las pruebas crean y eliminan una base de datos temporal con nombre aleatorio. Para usar otro servidor de pruebas, define `TEST_MONGODB_URI`; utiliza únicamente un servidor donde esté permitido crear y eliminar bases de datos de prueba. La base configurada por `MONGODB_URI` no se utiliza.

---

## Integrantes del Equipo

Programa: **Tecnólogo en Análisis y Desarrollo de Software — SENA**

| Nombre Completo | Rol Inicial Asignado | Usuario GitHub |
| :--- | :--- | :--- |
| *[Nombre Integrante 1]* | Base de datos, modelos Mongoose y migraciones | `@usuario1` |
| *[Nombre Integrante 2]* | Seguridad, autenticación JWT y middlewares RBAC | `@usuario2` |
| *[Nombre Integrante 3]* | Servicios, reglas de negocio y transacciones | `@usuario3` |
| *[Nombre Integrante 4]* | Rutas, controladores, validaciones Zod y Swagger | `@usuario4` |
| *[Nombre Integrante 5]* | Pruebas automatizadas (Jest/Supertest) y despliegue | `@usuario5` |

*(Los roles técnicos rotan al finalizar cada etapa de desarrollo según la metodología de trabajo del equipo).*

---

## Estado Actual del Proyecto

**Fase actual:** **Etapa 0 (Preparación y Arquitectura) completada / Iniciando Etapa 1 (Base Multi-Finca y Seguridad).**

* [x] **Análisis y depuración del SRS:** Requerimientos funcionales (107 originales + 14 nuevos) y no funcionales rectificados y priorizados.
* [x] **Documentación de arquitectura:** Decisiones técnicas (`docs/decisiones.md`), reglas de negocio (`docs/reglas-de-negocio.md`) y matriz de roles (`docs/roles-y-permisos.md`) aprobadas.
* [x] **Modelo de datos NoSQL:** Diseño de colecciones, referencias e índices compuestos para MongoDB definido.
* [ ] **Etapa 1 en curso:** Implementación del núcleo multi-finca (`Fincas`, `UsuariosFincas`), autenticación unificada, manejo de sesiones y despliegue inicial en Render.
* [ ] **Etapas 2 a 8:** Pendientes de construcción modular progresiva según cronograma.