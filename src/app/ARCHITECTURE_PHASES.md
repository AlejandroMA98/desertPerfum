# Arquitectura por Fases

## Estructura implementada

- core/
  - layout/
    - navbar/
    - footer/
  - guards/
  - interceptors/
  - services/
- shared/
  - components/
    - carousel/
    - contact-info/
    - search-bar/
  - directives/
  - models/
  - pipes/
  - ui/
- features/
  - home/
    - pages/
      - home-page/
    - components/
  - products/
    - pages/
      - products-page/
    - components/
      - perfume-list/
    - data/
      - perfumes.data.ts
    - models/
    - services/

## Fase 1: Base y convenciones

- Mantener rutas y componentes funcionando con la nueva estructura.
- Definir convención de nombres por feature (`features/<dominio>/...`).
- Mover tipados reutilizables a `features/products/models` y `shared/models`.

## Fase 2: Datos y servicios

- Reemplazar mocks hardcodeados por servicios en `features/products/services`.
- Crear `ProductService` con capa HTTP y manejo de errores.
- Centralizar endpoints en `core/services`.

## Fase 3: UI reutilizable

- Extraer tarjetas, paginador y botones a `shared/ui`.
- Convertir estilos repetidos en utilidades compartidas.
- Unificar comportamiento responsive en componentes comunes.

## Fase 4: Estado y filtros

- Conectar búsqueda del navbar con listado de productos.
- Agregar filtros/orden en URL (`queryParams`).
- Persistir estado de listado entre navegación y recargas.

## Fase 5: Calidad y despliegue

- Añadir pruebas unitarias para componentes críticos.
- Añadir pruebas e2e para home/productos.
- Configurar CI (build + tests) y revisión automática de lint.
