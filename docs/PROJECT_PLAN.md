# Shellf: plan del proyecto

## 1. Descripción del producto

Shellf es una biblioteca personal de conocimiento técnico. Un desarrollador guarda en ella código, comandos de terminal, notas, configuraciones y enlaces a documentación. Después los organiza con etiquetas, categorías y colecciones, los encuentra desde un único buscador y publica las colecciones que quiera compartir.

Hay dos familias de recursos:

- **Snippets**, con cuatro clases: código, comando, nota (Markdown) y configuración.
- **Bookmarks**, enlaces externos con descripción y categoría. La documentación externa se guarda aquí.

## 2. Objetivos

- Guardar un recurso en pocos segundos y encontrarlo aunque solo se recuerde una parte del contenido.
- Mantener privado todo lo que el usuario no haya publicado de forma explícita.
- Ofrecer una interfaz rápida, sobria y manejable con teclado.
- Poder desplegarse como una sola aplicación y una base de datos.

**Fuera de alcance en esta versión:** OAuth, verificación de email, equipos, importación y exportación, historial de versiones, archivos adjuntos y extensión de navegador.

## 3. Requisitos funcionales

| Id | Requisito |
|---|---|
| RF-01 | Registro, inicio y cierre de sesión con email y contraseña |
| RF-02 | Recuperación de contraseña por correo, con enlace de un solo uso |
| RF-03 | Cambio de nombre y de contraseña, y borrado de la cuenta, desde el perfil |
| RF-04 | Crear, ver, editar y borrar snippets con clase, lenguaje, descripción y etiquetas |
| RF-05 | Copiar el contenido de un snippet |
| RF-06 | Marcar cualquier recurso como favorito |
| RF-07 | Crear, ver, editar y borrar bookmarks con descripción, categoría y etiquetas |
| RF-08 | Detectar un enlace ya guardado y llevar al existente |
| RF-09 | Crear, renombrar y borrar categorías |
| RF-10 | Crear, editar y borrar colecciones; añadir, quitar y ordenar sus elementos |
| RF-11 | Publicar una colección mediante un enlace y volver a hacerla privada |
| RF-12 | Búsqueda global en título, descripción, contenido, URL y etiquetas |
| RF-13 | Filtros por tipo, lenguaje, etiqueta, categoría y favoritos; orden por fecha o relevancia |
| RF-14 | Dashboard y vistas de snippets, bookmarks, colecciones, favoritos y búsqueda |
| RF-15 | Tema claro y oscuro |

## 4. Requisitos no funcionales

| Id | Requisito | Medida |
|---|---|---|
| RNF-01 | Rendimiento | Búsqueda en menos de 200 ms con 5.000 recursos de un usuario, en local |
| RNF-02 | Seguridad | Ningún endpoint privado responde sin sesión ni con datos de otro usuario |
| RNF-03 | Accesibilidad | Uso completo con teclado, foco visible, contraste WCAG AA |
| RNF-04 | Responsive | Uso completo desde 360 px de ancho |
| RNF-05 | Mantenibilidad | Tipado estricto y una sola definición por regla de validación |
| RNF-06 | Operación | Un contenedor de aplicación, migraciones automáticas y health check |

Límites: 100.000 caracteres por snippet, 10 etiquetas por recurso, 100 elementos por colección y 100 resultados por página.

## 5. Arquitectura

Shellf es un monolito modular. Express sirve la API en `/api` y, en producción, el frontend ya compilado. Navegador y API comparten origen, por lo que no se necesita CORS.

```mermaid
flowchart LR
  B[Navegador<br/>React + TanStack Query] -->|HTTPS, cookie HttpOnly| E
  subgraph E[Contenedor Shellf]
    M[Middlewares<br/>helmet, límites, origen, sesión] --> R[Routes]
    R --> C[Controllers]
    C --> S[Services]
    S --> P[Repositories]
    ST[Frontend compilado]
  end
  P -->|Prisma| D[(PostgreSQL)]
  S -->|SMTP o API HTTP| X[Correo]
```

| Capa | Responsabilidad | No hace |
|---|---|---|
| Routes | Une ruta, middlewares y controller | Lógica |
| Controllers | Lee la petición validada y elige el código HTTP | Reglas ni acceso a datos |
| Services | Reglas de negocio | Conocer Express |
| Repositories | Consultas, siempre limitadas por `userId` en datos privados | Decidir reglas |
| Schemas (`shared/`) | Validación y tipos comunes a API y formularios | |

## 6. Estructura de carpetas

```text
docker/                 SQL que crea la base de datos de los tests E2E
docs/PROJECT_PLAN.md
prisma/                 schema.prisma, migrations/, seed.ts, demo.ts
shared/schemas/         auth, resource, collection
server/
  app.ts                composición de Express
  index.ts              arranque y parada
  config.ts             variables de entorno validadas
  database/             cliente de Prisma
  middlewares/          auth, origin, rateLimit, validate, errors
  lib/                  password, token, mailer, normalizeUrl
  modules/              auth, profile, resources, categories, collections
client/src/
  app/                  rutas, layout, sesión y tema
  features/             una carpeta por área del producto
  components/           piezas de interfaz compartidas
  lib/                  cliente de la API
tests/                  unit/, integration/, e2e/
```

## 7. Modelo de datos

```mermaid
erDiagram
  User ||--o{ Session : abre
  User ||--o{ PasswordResetToken : solicita
  User ||--o{ Resource : posee
  User ||--o{ Tag : posee
  User ||--o{ Category : posee
  User ||--o{ Collection : posee
  Category |o--o{ Resource : clasifica
  Resource }o--o{ Tag : lleva
  Collection ||--o{ CollectionItem : contiene
  Resource ||--o{ CollectionItem : aparece

  User {
    uuid id PK
    string email UK
    string name
    string passwordHash
  }
  Session {
    uuid id PK
    uuid userId FK
    datetime expiresAt
  }
  PasswordResetToken {
    string tokenHash PK
    uuid userId FK
    datetime expiresAt
  }
  Resource {
    uuid id PK
    uuid userId FK
    enum type "CODE COMMAND NOTE CONFIG BOOKMARK"
    string title
    string description
    boolean isFavorite
    string content "snippets"
    string language "snippets"
    string url "bookmarks"
    string urlKey "bookmarks"
    uuid categoryId FK "bookmarks"
  }
  Tag {
    uuid id PK
    uuid userId FK
    string name
  }
  Category {
    uuid id PK
    uuid userId FK
    string name
  }
  Collection {
    uuid id PK
    uuid userId FK
    string name
    string description
    enum visibility "PRIVATE PUBLIC"
    string shareId UK
  }
  CollectionItem {
    uuid collectionId PK
    uuid resourceId PK
    int position
  }
```

Restricciones que garantiza la base de datos:

- `CHECK resource_shape`: un bookmark tiene URL y no tiene contenido; un snippet tiene contenido y lenguaje y no tiene URL ni categoría.
- `CHECK collection_share`: una colección tiene `shareId` si y solo si es pública.
- `UNIQUE (userId, urlKey)`: un mismo enlace no se guarda dos veces, tampoco con peticiones simultáneas.
- `UNIQUE (userId, name)` en etiquetas y categorías.

## 8. Relaciones entre entidades

- Todo dato privado pertenece a un único usuario y se borra con él.
- Recurso y etiqueta es N:M. Las etiquetas se crean al usarlas, y las que no tienen usos no se muestran.
- Una categoría clasifica muchos bookmarks. Al borrarla, los bookmarks quedan sin categoría.
- Un recurso puede estar en varias colecciones, una vez en cada una. `position` guarda el orden.
- Borrar un recurso lo quita de sus colecciones. Borrar una colección no borra recursos.

## 9. Diseño de endpoints REST

Todos cuelgan de `/api` y usan JSON. Salvo los marcados como públicos, exigen sesión.

| Método y ruta | Uso | Respuestas |
|---|---|---|
| `POST /auth/register` (público) | Crear cuenta e iniciar sesión | 201, 400, 409 |
| `POST /auth/login` (público) | Iniciar sesión | 200, 401 |
| `POST /auth/logout` (público) | Cerrar la sesión actual | 204 |
| `POST /auth/forgot-password` (público) | Pedir enlace de recuperación | 202 siempre |
| `POST /auth/reset-password` (público) | Fijar nueva contraseña | 204, 400 |
| `GET /me`, `PATCH /me` | Ver y editar el perfil | 200 |
| `PUT /me/password` | Cambiar contraseña y cerrar las demás sesiones | 204, 400 |
| `DELETE /me` | Borrar la cuenta y todos sus datos; exige la contraseña | 204, 400 |
| `GET /resources` | Listar, filtrar y buscar | 200 |
| `POST /resources` | Crear snippet o bookmark | 201, 409 |
| `GET`, `PATCH`, `DELETE /resources/:id` | Ver, editar y borrar | 200, 204, 404, 409 |
| `GET /tags` | Etiquetas en uso, con recuento | 200 |
| `GET`, `POST /categories` | Listar y crear | 200, 201, 409 |
| `PATCH`, `DELETE /categories/:id` | Renombrar y borrar | 200, 204, 404, 409 |
| `GET`, `POST /collections` | Listar y crear | 200, 201 |
| `GET`, `PATCH`, `DELETE /collections/:id` | Ver, editar, publicar y borrar | 200, 204, 404 |
| `POST /collections/:id/items` | Añadir un recurso | 204, 404, 409 |
| `DELETE /collections/:id/items/:resourceId` | Quitar un recurso | 204, 404 |
| `PUT /collections/:id/items/order` | Guardar el orden completo | 204, 409 |
| `GET /public/collections/:shareId` (público) | Ver una colección publicada | 200, 404 |
| `GET /health` (público) | Estado de la app y la base de datos | 200, 503 |

Parámetros de `GET /resources`: `q`, `type` y `tag` (admiten varios valores separados por comas), `language`, `categoryId`, `favorite=true`, `sort` (`relevance`, `newest`, `oldest`, `updated`), `page` y `limit`. Varias etiquetas se combinan con Y; varios tipos, con O. La lista devuelve un extracto del contenido; el texto completo se pide por id.

Los errores tienen siempre esta forma:

```json
{ "error": { "code": "VALIDATION", "message": "Revisa los campos.", "fields": { "title": "Obligatorio" } } }
```

## 10. Estrategia de autenticación

```mermaid
sequenceDiagram
  participant N as Navegador
  participant A as API
  participant D as PostgreSQL
  N->>A: POST /auth/login
  A->>D: Buscar usuario por email
  A->>A: Verificar contraseña con scrypt
  A->>D: Crear Session (7 días)
  A-->>N: Set-Cookie con JWT { sub, sid }
  N->>A: GET /resources con la cookie
  A->>A: Verificar firma y caducidad
  A->>D: Comprobar que Session existe
  A-->>N: 200
  N->>A: POST /auth/logout
  A->>D: Borrar Session
  A-->>N: Cookie eliminada
```

- El JWT va firmado con HS256 y viaja solo en una cookie `HttpOnly` y `SameSite=Lax`. Con HTTPS añade `Secure` y el prefijo `__Host-`. JavaScript nunca lo lee.
- El JWT identifica una fila `Session`. Borrarla invalida el token al instante.
- Las contraseñas tienen entre 10 y 128 caracteres y se guardan con scrypt (N=2^15, r=8, p=3) y sal aleatoria.
- Un login con un email inexistente también calcula un hash, para no delatarlo por el tiempo de respuesta.
- El enlace de recuperación caduca a los 30 minutos y sirve una vez. Solo se guarda el SHA-256 del token. Usarlo cierra todas las sesiones.

## 11. Estrategia de permisos

- La única regla de propiedad es que un usuario accede a sus datos. Todo método de repository sobre datos privados recibe `userId` y lo incluye en la consulta, también al escribir.
- Un recurso ajeno responde 404, igual que uno inexistente, para no revelar que existe.
- Las referencias se comprueban igual: la categoría de un bookmark y los recursos de una colección deben ser del mismo usuario.
- El acceso público entra solo por `shareId`, que tiene 128 bits aleatorios y existe únicamente mientras la colección es pública.

```mermaid
stateDiagram-v2
  [*] --> Privada
  Privada --> Publica: publicar, shareId nuevo
  Publica --> Privada: retirar, shareId borrado
  note right of Publica: Quien tenga el enlace ve todos sus elementos
```

Al volver a publicar se genera otro enlace, de modo que los antiguos no reviven. La respuesta pública no incluye email, identificadores internos, favoritos ni categorías.

### Otras medidas de seguridad

| Riesgo | Medida |
|---|---|
| XSS | React escapa el texto; Markdown sin HTML; URLs solo `http` y `https`; CSP sin scripts externos ni en línea |
| CSRF | `SameSite=Lax` y comprobación de `Origin` en toda escritura |
| Fuerza bruta | Límite estricto por IP y por email en los endpoints de autenticación |
| Abuso | Límite general por IP y tamaño máximo de petición |
| Inyección SQL | Prisma y consultas parametrizadas |
| Asignación masiva | Los esquemas descartan campos desconocidos |

El contenido se guarda tal como se escribió y se escapa al mostrarlo. Limpiarlo al guardar estropearía fragmentos legítimos de HTML o JavaScript.

## 12. Diseño de búsqueda

La consulta se divide en términos (hasta 8). Un recurso aparece si **todos** los términos están, como subcadena y sin distinguir mayúsculas, en alguno de sus campos. La relevancia suma puntos por término:

| Campo | Puntos |
|---|---|
| Título | 4, más 2 si empieza por el término |
| Etiqueta | 3 |
| Descripción o URL | 2 |
| Contenido | 1 |

Los empates se ordenan por última modificación.

Se descartó el full-text de PostgreSQL porque su analizador está pensado para prosa: interpreta `React.useEffect` como un nombre de host y no encuentra `useEffect` dentro. La búsqueda recorre solo los recursos del usuario, localizados por índice. Distingue acentos: `configuracion` no encuentra `configuración`.

**Cuándo cambiarla:** si un usuario supera unos 10.000 recursos o la búsqueda pasa de 200 ms, el siguiente paso es un índice GIN con `pg_trgm`, sin cambiar la API.

**Enlaces duplicados.** `urlKey` es la URL con host en minúsculas, sin puerto por defecto, barra final, parámetros `utm_*` ni fragmento, y con los parámetros ordenados. Se conservan los fragmentos `#/` y `#!`, que identifican páginas en algunas aplicaciones. `http` y `https` se consideran el mismo enlace.

## 13. Testing

| Nivel | Herramienta | Cubre |
|---|---|---|
| Unitario | Vitest | Contraseñas, tokens, normalización de URL, esquemas |
| Integración | Vitest, Supertest y PostgreSQL real | API completa y restricciones de la base de datos |
| E2E | Playwright, escritorio y móvil | Recorridos principales en el navegador |

Áreas obligatorias: autenticación y revocación, CRUD, etiquetas, colecciones y orden, permisos, búsqueda, compartición pública y validaciones. Una matriz recorre los endpoints privados sin sesión y con un segundo usuario.

La integración usa PostgreSQL real porque las restricciones y la consulta de búsqueda son parte de lo que se prueba.

## 14. Despliegue

Una imagen Docker multietapa compila el frontend y ejecuta el servidor con un usuario sin privilegios. Al arrancar aplica las migraciones pendientes y después abre el puerto. Funciona en Railway, Render, Fly.io o un VPS.

1. Crear una base de datos PostgreSQL 17 con copias de seguridad automáticas.
2. Definir las variables de entorno.
3. Desplegar la imagen detrás de un proxy con HTTPS y ajustar `TRUST_PROXY`.
4. Comprobar `GET /api/health`.

Debe ejecutarse **una sola instancia** mientras los límites de peticiones se guarden en memoria. Las migraciones deben ser compatibles con la versión anterior para poder volver atrás.

## 15. Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `NODE_ENV` | No | `development`, `test` o `production` |
| `PORT` | No | Puerto HTTP; 3000 por defecto |
| `APP_URL` | Sí | URL pública. En producción debe ser HTTPS, salvo en `localhost` |
| `DATABASE_URL` | Sí | Conexión a PostgreSQL |
| `JWT_SECRET` | Sí | Clave de firma, mínimo 32 caracteres. En producción se rechaza el valor de `.env.example`, salvo en `localhost` |
| `RESEND_API_KEY` | Una de las dos | Clave de Resend, que envía por HTTPS; tiene prioridad sobre SMTP |
| `SMTP_URL` | Una de las dos | Servidor de correo, por ejemplo `smtps://usuario:clave@host` |
| `MAIL_FROM` | Sí | Remitente de los correos |
| `TRUST_PROXY` | No | Número de proxies inversos; 0 por defecto |
| `CLIENT_IP_HEADER` | No | Cabecera con la IP del visitante que garantiza el hosting; en Railway, `x-real-ip`. Tiene prioridad sobre `TRUST_PROXY` |
| `DEMO_ENABLED` | No | Activa la demo pública de solo lectura; apagada por defecto |

La app valida las variables al arrancar y se detiene con un mensaje claro si falta alguna.

## 16. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Publicar secretos en una colección | Alto | Privada por defecto; confirmación con aviso antes de publicar; retirada inmediata |
| Guardar credenciales en snippets | Alto | El contenido no se cifra en la aplicación. Shellf no es un gestor de secretos y la interfaz lo advierte |
| `TRUST_PROXY` mal configurado | Medio | Límites por IP erróneos; documentado y con valor seguro por defecto |
| El límite por email permite bloquear el acceso a una cuenta ajena | Bajo | Dura 15 minutos como máximo y no afecta a las sesiones abiertas ni a la recuperación |
| Correo mal configurado | Medio | El fallo se registra; el usuario no recibe el enlace |
| Crecimiento de la búsqueda | Bajo | Umbral y siguiente paso definidos en el apartado 12 |
| El registro revela si un email existe | Bajo | Límite de peticiones; eliminarlo exige verificación por correo |
| Ediciones simultáneas | Bajo | Prevalece la última escritura |

## 17. Alternativas tecnológicas

| Elegido | Alternativa | Cuándo convendría la alternativa |
|---|---|---|
| Express | Fastify, NestJS | Mucho tráfico, o un equipo grande que necesite una estructura impuesta |
| React con Vite | Next.js | Si el contenido público necesitara SEO y renderizado en servidor |
| Sesión con JWT y fila en base de datos | Access y refresh tokens | Clientes móviles o varios servicios que validen tokens por su cuenta |
| scrypt | Argon2id | Al pasar a Node 24, que lo incluye sin dependencia nativa |
| Búsqueda en PostgreSQL | Meilisearch, Elasticsearch | Tolerancia a erratas o millones de documentos |
| CodeMirror | Monaco | Autocompletado y análisis propios de un IDE |
| Límites en memoria | Redis | Más de una instancia |

## 18. Justificación de decisiones

- **Un solo paquete.** Hay un único desplegable. `shared/` ofrece la ventaja principal de un monorepo, compartir esquemas, sin su configuración.
- **Una tabla para snippets y bookmarks.** Comparten título, descripción, etiquetas, favoritos, colecciones, permisos y búsqueda. Con dos tablas, cada una de esas reglas existiría dos veces. El coste son columnas que quedan vacías según el tipo, controladas por un `CHECK`.
- **Un solo endpoint de listado.** Snippets, bookmarks, favoritos y búsqueda son la misma consulta con distintos filtros.
- **Sesión consultada en cada petición.** Cuesta una lectura por clave primaria y permite cerrar sesiones de verdad.
- **Zod compartido.** El formulario y la API aplican la misma regla. La API siempre vuelve a validar.
- **CodeMirror.** Es modular, funciona en móvil y carga cada lenguaje bajo demanda. Sirve para editar y para leer, así que no se necesita otro resaltador.
- **TanStack Query.** Resuelve caché, reintentos e invalidación; no hace falta un almacén global de estado.
- **Orden con botones.** Funciona igual con ratón, teclado y pantalla táctil sin añadir una librería de arrastre.

## 19. Roadmap

| Fase | Resultado |
|---|---|
| 1. Análisis | Este documento |
| 2. Arquitectura | Proyecto base, configuración y entorno local |
| 3. Modelo de datos | Esquema, migración y datos de ejemplo |
| 4. Autenticación | Cuentas, sesiones, perfil y recuperación |
| 5. Snippets | CRUD, etiquetas y favoritos |
| 6. Bookmarks | Enlaces, categorías y duplicados |
| 7. Colecciones | Orden y compartición |
| 8. Búsqueda | Búsqueda global, filtros y relevancia |
| 9. Interfaz | Todas las vistas, temas y responsive |
| 10. Testing | E2E y revisión de seguridad |
| 11. Despliegue | Imagen, README y verificación en contenedor |

## 20. Criterios de aceptación

- [x] Un usuario puede registrarse, salir, volver a entrar y recuperar su contraseña.
- [x] Tras cerrar sesión o cambiar la contraseña, un token copiado antes deja de funcionar.
- [x] Se pueden crear, editar, copiar, marcar y borrar snippets de las cuatro clases.
- [x] Guardar un enlace repetido no lo duplica y lleva al existente.
- [x] Buscar `useEffect` encuentra un snippet que contiene `React.useEffect(`.
- [x] Los filtros se combinan y se conservan al recargar o compartir la URL.
- [x] El orden de una colección se conserva.
- [x] Una colección pública se ve sin sesión; al hacerla privada, el enlace responde 404 y no revive.
- [x] Ningún usuario puede leer ni modificar datos de otro.
- [x] El HTML o JavaScript guardado se muestra como texto y no se ejecuta.
- [x] La app se usa por completo desde un móvil y con teclado, en ambos temas.
- [x] Todos los tests pasan y la imagen Docker arranca con una base de datos vacía.

## 21. Explicación del alcance

El producto es para uso individual: cada consulta afecta a los datos de una persona, normalmente cientos o pocos miles de recursos. Por eso un monolito, una base de datos y una búsqueda sencilla son suficientes y más fáciles de mantener. Los puntos que limitarían un crecimiento mayor (límites en memoria y búsqueda sin índice de texto) están aislados y tienen definido el siguiente paso.
