# Mapa en `/buscar`

Referencia técnica del mapa de resultados de búsqueda. Para ideas de evolución del producto, ver también [roadmap-features.md](./roadmap-features.md).

## Dónde está en el código

| Pieza | Archivo |
|--------|---------|
| Página que arma marcadores | [`app/buscar/page.tsx`](../app/buscar/page.tsx) |
| Mapa Leaflet (cliente) | [`app/buscar/BuscarMapa.tsx`](../app/buscar/BuscarMapa.tsx) |
| Carga dinámica sin SSR | [`app/buscar/BuscarMapaClient.tsx`](../app/buscar/BuscarMapaClient.tsx) |
| Coordenadas reutilizables (JSON / mobile) | [`lib/buscar-map-coords.ts`](../lib/buscar-map-coords.ts) |
| Centroide por barrio/partido | [`lib/neighborhood-geo.ts`](../lib/neighborhood-geo.ts) |

## Qué se muestra

- **Capa base**: tiles de **OpenStreetMap** (Leaflet `TileLayer`, atribución OSM).
- **Marcadores**: un pin por cada fila del **conjunto completo** de resultados de la búsqueda actual (`allResults`), no solo la página paginada de la lista inferior.
- **Coordenadas** (en este orden hasta obtener lat/lng):
  1. `workLatitude` / `workLongitude` del perfil (`oficio_profiles`), si existen.
  2. Centro del barrio en BD asociado al perfil (`nbLat` / `nbLng`).
  3. Centroide aproximado según `neighborhoodSlug` y jurisdicción CABA o PBA (`approximateNeighborhoodCentroid`).
- Si no hay forma de ubicar el perfil, **no se agrega marcador** para ese resultado.

## Tooltip del pin

Al pasar por el marcador: nombre con enlace a `/oficio/[id]`, rubro (icono + categoría), barrio, estrellas y promedio + cantidad de reseñas, extracto de bio.

## Comportamiento de la vista

- Centro del mapa: promedio de las posiciones de los marcadores.
- Zoom: 13 si hay un solo marcador, 11 si hay varios.
- `scrollWheelZoom` desactivado en el contenedor.
- Si **no hay ningún marcador** (lista vacía o ningún resultado geolocalizable), el componente del mapa **no se renderiza**.

## Próximos pasos posibles (producto)

Pendiente definir prioridad: mejoras solo en el mapa de `/buscar` (p. ej. clustering de pins, pantalla completa, texto que aclare la relación mapa vs paginación), mapa en otra ruta (p. ej. home) o integración en la app móvil Expo. Ver tabla “Búsqueda y descubrimiento” en el roadmap.
