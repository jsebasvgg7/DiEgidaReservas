# Reservas de Di Égida Tosca

El servidor recibe solicitudes en `POST /api/reservas` y guarda cada una mediante SheetDB en la pestaña `Reservas`. La página muestra una referencia una vez guardada la solicitud. El equipo confirma la mesa según disponibilidad.

## Preparar SheetDB

1. Abre tu API en el panel de SheetDB y configura autenticación **Bearer** o **Basic**. Habilita la búsqueda, la creación y la actualización. Puedes desactivar el borrado.
2. En `.env`, conserva `SHEETDB_URL` y `SHEETDB_SHEET` de la plantilla. Añade tu token en `SHEETDB_TOKEN` o configura `SHEETDB_USERNAME` y `SHEETDB_PASSWORD`. Guarda .env fuera de `public/` y del repositorio.
3. La primera fila de la hoja contiene los encabezados que usa la API. Conserva sus nombres.

## Probar en Windows

Abre PowerShell en la carpeta extraída y usa Node.js 22 o superior.

```powershell
Copy-Item .env.example .env
npm ci
notepad .env
npm start
```

Abre [http://localhost:3000](http://localhost:3000). Usa una fecha futura, una hora de atención y un teléfono ficticio. Verifica que aparezca una fila con su referencia, el estado **Pendiente** y el aviso **Sin configurar** si aún falta el proveedor de correo. La primera página es una copia del sitio que se entregó con las animaciones del encabezado.

## Conservar tus cambios locales de la web

Copia tu HTML, CSS, JavaScript y carpeta de fotos actuales sobre `public/`, preservando `public/reservas-api.js`. En tu `index.html`, agrega esta etiqueta después de la de `site.js`, dentro de `head`.

```html
<script defer src="reservas-api.js"></script>
```

En el formulario con ID `reservation-form`, cambia el destino a `action="/api/reservas" method="post"` y el texto del botón a «Enviar solicitud». Ajusta el texto encima del formulario para explicar que el equipo va a confirmar la disponibilidad. Conserva el elemento `reservation-status` y los nombres de los campos originales.

## Activar el correo y alojar en Render

El correo usa la API de Resend. Configura `RESEND_API_KEY`, `RESERVATION_EMAIL_FROM` y `RESERVATION_EMAIL_TO` en el entorno. El remitente de producción debe estar autorizado en Resend. Para usar el remitente de prueba de Resend, utiliza el buzón que pertenece a la cuenta de Resend. Con el remitente definitivo, configura al destinatario del restaurante.

Si lo alojas en Render, usa un **Web Service** con `npm ci` para instalar y `npm start` para arrancar. Copia las variables de SheetDB y de correo a **Environment**. Introduce allí los valores de autenticación sin subir el archivo `.env`. El formulario usa la misma dirección pública que el backend. Mantén una instancia para que los reintentos de una misma referencia se procesen en orden.

Puedes probar el registro con la hoja abierta. Si Resend falla, el estado del aviso queda **Pendiente** y la solicitud sigue registrada.
