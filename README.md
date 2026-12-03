# Roda Bonito FC · App del equipo

Aplicación web de un equipo amateur de fútbol 7 que juega la Lliga Comarcal del Garraf. Los jugadores consultan el calendario, dicen si van a cada partido, siguen sus estadísticas, leen las crónicas del equipo y preparan jugadas en una pizarra táctica. La clasificación y el calendario de todas las competiciones del campeonato se actualizan solos desde la web de la federación.

🔗 **Web:** https://roda-bonito.web.app

## Funcionalidades

- **Inicio**: próximo partido con cuenta atrás, último resultado, resumen de la temporada, posición en la liga, últimas noticias y la canción del equipo («Dale Roda», reproductor de Suno).
- **Notícies**: crónicas, rivales directos y actualidad, en catalán y con tono de diario deportivo. Las noticias pueden llevar escudos, foto y una **portada** al estilo de los diarios deportivos («LA RODA»). Solo el admin escribe y publica; los borradores no son públicos.
- **Calendario**: partidos de liga, copa y amistosos, y entrenamientos, con filtros (Oficiales = liga + copa). Cada jugador marca si viene o no.
- **Partidos y actas**: cada partido muestra el resultado, los goleadores, las tarjetas y las asistencias. Cuando hay acta oficial, el acta manda sobre el resto de datos. El staff prepara la convocatoria y la alineación y la comparte por WhatsApp.
- **Liga y Copa**: clasificación y jornadas de **10 competiciones** de la federación, con pestañas:
  - Liga: Supercopa, Primera (la nuestra), Segona, Tercera A y Tercera B.
  - Copa: grupos A a E (el D es el nuestro).
  Las jornadas de descanso se muestran como descanso.
- **Perfiles de rivales**: posición y forma en cada competición, plantilla y estadísticas sacadas de las actas, y los partidos contra nosotros.
- **Plantilla y fichas de jugador**: foto, posiciones, dorsal y estadísticas filtrables por competición.
- **Estadísticas**: ranking de goleadores y asistentes, y balance del equipo por competición.
- **Pizarra táctica**: campo de fútbol 7 con fichas arrastrables, carreras, pases y animación por pasos. La usa cualquier miembro con sesión; las jugadas guardadas se comparten con todo el equipo.
- **Historia** del club y **panel de administración** (usuarios, actas y eventos).

## Tecnologías

| Parte | Tecnología |
| --- | --- |
| Frontend | React 19, React Router 7, Vite (cada sección se carga bajo demanda) |
| Estilos | Bootstrap 5 personalizado con SCSS, Bootstrap Icons, Barlow Condensed e Inter |
| Backend | Firebase: Firestore, Authentication, Storage y Hosting |
| Funciones de servidor | Cloud Functions (Node.js 22) con Cheerio para leer la web de la federación (gespic) |
| Seguridad | Reglas de Firestore y Storage por rol (admin, capitán, entrenador, capitán-entrenador, jugador) |
| Calidad de código | Oxlint |

## Cómo funciona

### Datos de la federación
`functions/index.js` descarga la clasificación y el calendario de cada competición:
- cada **martes a las 12:00** (Europe/Madrid), automáticamente;
- o al momento, con el botón **«Actualizar ahora»** de Liga o Copa (solo admin).

El lector (`functions/gespic.js`) localiza las columnas por su nombre, para que no se rompa si la federación añade columnas. Los escudos se guardan a 100×100 (sacados de la página de cada equipo, con caché en `config/escudosFederacion`). Solo nuestra liga y nuestro grupo de copa crean partidos en el calendario del equipo.

Los escudos propios de `public/escudos/` (sin fondo y en mejor calidad) tienen prioridad sobre los de la federación; se asignan por nombre en `src/utils/liga.js`.

### Actas y noticias
Las actas viven en la colección `actas` de Firestore (una por partido, con el id del evento) y se pueden editar desde **Admin → Actas**. Las noticias viven en `noticias`.

Además, las actas y noticias se pueden preparar en el código:
- `src/data/actas.js`: actas transcritas.
- `src/data/noticiasSemilla.js`: noticias (borrador o publicada; con `fecha` opcional, foto y `portada`).

Al entrar el admin en la web, `src/data/sincronizar.js` las sube a Firestore **una sola vez** (deja una marca versionada en `semillas/`), así que lo que se edite o borre después en la app se respeta. El mismo mecanismo aplica cambios puntuales (por ejemplo, borrar un usuario dado de baja).

## Estructura

```
src/
  pages/            Una página por ruta (Inicio, Notícies, Calendario, Liga, Pizarra…)
  components/       Componentes reutilizables (portada, pizarra táctica, escudos, alineaciones…)
    pizarra/        Pizarra táctica (motor SVG + componente React)
  context/          Autenticación y roles
  hooks/            Lectura de datos de Firestore (partidos jugados, noticias, usuarios…)
  data/             Actas, noticias semilla, almacén de actas y sincronización con Firestore
  utils/            Lógica de partidos, liga, rivales, noticias, formaciones…
public/
  escudos/          Escudos propios de los equipos
  noticias/         Fotos de las noticias
functions/          Cloud Functions: actualización de las competiciones de la federación
firestore.rules     Reglas de seguridad de la base de datos
storage.rules       Reglas de seguridad para la subida de fotos
```

## Ejecutar en local

1. Copia `.env.example` a `.env` y rellénalo con la configuración de tu proyecto de Firebase.
2. Instala las dependencias y arranca el servidor de desarrollo:

```bash
npm install
npm run dev
```

Para revisar el código: `npm run lint`.

## Publicar

La web se publica en el sitio de hosting `rodabonito` del proyecto de Firebase:

```bash
npm run build
npx firebase-tools deploy --only hosting:rodabonito
```

Si cambian las reglas o las Cloud Functions:

```bash
npx firebase-tools deploy --only firestore:rules,storage,functions
```

## Autor

Federico Mathias
