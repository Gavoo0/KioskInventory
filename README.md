# KioskInventory

Aplicación web para gestionar el inventario de un kiosco. Permite registrar ventas y otros movimientos de stock, mantener un catálogo de productos y consultar indicadores de inventario y ventas desde un panel.

## Funcionalidades

- **Dashboard.** Consultar el valor del stock, la cantidad de productos, las alertas de stock crítico, los productos más vendidos y la evolución mensual de las ventas.
- **Catálogo.** Crear y editar productos, consultar existencias y registrar entradas o salidas.
- **Movimientos de stock.** Registrar el movimiento y actualizar las existencias en una misma operación de base de datos.
- **Acceso y administración.** Iniciar sesión con Supabase Auth y gestionar los usuarios desde el panel de administración según su rol.

## Tecnologías

React, Vite y React Router para la interfaz. Tailwind CSS para los estilos y Recharts para los gráficos. Supabase aporta autenticación y una base PostgreSQL con políticas de acceso por fila.

## Ejecutar en local

Necesitas Node.js, npm y un proyecto de Supabase de desarrollo.

1. Clona el repositorio e instala las dependencias:

   ```bash
   git clone https://github.com/Gavoo0/KioskInventory.git
   cd KioskInventory
   npm ci
   ```

2. Ejecuta [`supabase/setup_complete.sql`](./supabase/setup_complete.sql) desde el SQL Editor de un proyecto nuevo de Supabase para crear el esquema, las políticas y las funciones. Usa una cuenta de prueba autorizada para entrar al panel.
3. Copia [`.env.example`](./.env.example) a `.env` y completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores de tu proyecto.
4. Ejecuta `npm run dev` y abre la dirección que muestre Vite. Puedes usar `npm run lint` para revisar el código y `npm run build` para compilar la aplicación.

## Estructura

- [`src/pages`](./src/pages) contiene el dashboard, el catálogo, el acceso y la administración.
- [`supabase`](./supabase) contiene los scripts de base de datos y las funciones de inventario.
