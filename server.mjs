import express from 'express';
import { fileURLToPath } from 'node:url';
import { createReservationService, validateReservation } from './reservations.mjs';
import { createSheetDb } from './sheetdb.mjs';

const env = process.env;
const sheets = createSheetDb({
  url: env.SHEETDB_URL,
  sheet: env.SHEETDB_SHEET || 'Reservas',
  token: env.SHEETDB_TOKEN,
  username: env.SHEETDB_USERNAME,
  password: env.SHEETDB_PASSWORD,
});

const mailConfigured = Boolean(env.RESEND_API_KEY && env.RESERVATION_EMAIL_FROM && env.RESERVATION_EMAIL_TO);
const notify = mailConfigured ? async (record) => {
  const [reference, , date, time, name, phone, people, space] = record;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.RESEND_API_KEY,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'di-egida/' + reference,
    },
    body: JSON.stringify({
      from: env.RESERVATION_EMAIL_FROM,
      to: [env.RESERVATION_EMAIL_TO],
      subject: 'Nueva solicitud de reserva — Di Égida Tosca',
      text: [
        'Referencia: ' + reference,
        'Fecha y hora en Colombia: ' + date + ' ' + time,
        'Nombre: ' + name,
        'Teléfono: ' + phone,
        'Personas: ' + people,
        'Espacio: ' + space,
        'Estado: Pendiente de confirmación.',
      ].join('\n'),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Resend respondió con HTTP ' + response.status);
} : null;

const service = createReservationService({
  sheets,
  notify,
  onNotificationError: (error) => console.error('Aviso de reserva:', error.message),
});
const app = express();
app.disable('x-powered-by');

app.post('/api/reservas', express.json({ limit: '4kb' }), async (req, res) => {
  const parsed = validateReservation(req.body);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  try {
    const result = await service.save(parsed.value);
    return res.status(result.conflict ? 409 : 200).json(result);
  } catch (error) {
    console.error('SheetDB:', error.code ?? error.response?.status ?? error.name);
    return res.status(503).json({ error: 'No pudimos verificar el registro. Reintenta con los mismos datos.' });
  }
});

app.use(express.static(fileURLToPath(new URL('./public/', import.meta.url)), { dotfiles: 'deny' }));
app.use((error, req, res, next) => {
  if (!req.path.startsWith('/api/')) return next(error);
  const status = error.type === 'entity.too.large' ? 413 : 400;
  return res.status(status).json({ error: 'Los datos de la solicitud no son válidos.' });
});
app.listen(Number(env.PORT || 3000), '0.0.0.0', () => {
  console.log('Servidor de reservas en el puerto ' + (env.PORT || 3000));
});
