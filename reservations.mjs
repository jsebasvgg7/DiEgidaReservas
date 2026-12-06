const colTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Bogota',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function withinHours(date, time) {
  const weekday = new Date(date + 'T12:00:00Z').getUTCDay();
  const [hour, minute] = time.split(':').map(Number);
  const minutes = hour * 60 + minute;
  const closing = weekday === 4 ? 23 * 60 : weekday >= 5 ? 24 * 60 : 22 * 60;
  const afterMidnight = [0, 6].includes(weekday) && minutes < 60;
  return afterMidnight || (minutes >= 12 * 60 && minutes < closing);
}

export function validateReservation(input, now = new Date()) {
  if (!input || typeof input !== 'object') return { error: 'Completa el formulario.' };
  const text = (field) => typeof input[field] === 'string' ? input[field].trim() : '';
  const reference = text('referencia');
  const name = text('nombre');
  const phone = text('telefono');
  const date = text('fecha');
  const time = text('hora');
  const space = text('espacio');
  const people = Number(input.personas);
  const instant = new Date(date + 'T' + time + ':00-05:00');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reference)) {
    return { error: 'Recarga la página y vuelve a intentar.' };
  }
  if (name.length < 2 || name.length > 100 || !/^\+?[\d ().-]{7,29}$/.test(phone) || phone.replace(/\D/g, '').length < 7) {
    return { error: 'Revisa el nombre y el teléfono.' };
  }
  if (!Number.isInteger(people) || people < 1 || people > 61 || !['Sin preferencia', 'Salón', 'Terraza'].includes(space)) {
    return { error: 'Revisa el número de personas y el espacio.' };
  }
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    || !Number.isFinite(instant.getTime()) || !colTime.format(instant).startsWith(date + ' ')
    || instant <= now || !withinHours(date, time)) {
    return { error: 'Elige una fecha futura y una hora dentro del horario del bistró.' };
  }
  return { value: { reference, name, phone, date, time, people, space } };
}

export function createReservationService({ sheets, notify, onNotificationError = () => {} }) {
  let queue = Promise.resolve();

  async function save(record) {
    const { reference, date, time, name, phone, people, space } = record;
    const details = [date, time, name, phone, people, space];
    let stored = await sheets.find(reference);
    if (stored && !details.every((value, index) => String(value) === String(stored[index + 2]))) {
      return { conflict: true, error: 'La referencia ya pertenece a una solicitud con otros datos.' };
    }
    if (!stored) {
      stored = [reference, colTime.format(new Date()), ...details, 'Pendiente', notify ? 'Pendiente' : 'Sin configurar'];
      await sheets.insert(stored);
    }
    if (notify && stored[9] !== 'Enviado') {
      try {
        await notify(stored);
        await sheets.markSent(reference);
      } catch (error) {
        onNotificationError(error);
      }
    }
    return { saved: true, reference, message: 'Solicitud recibida. El restaurante te contactará para confirmar disponibilidad.' };
  }

  return { save(record) {
    const operation = queue.then(() => save(record));
    queue = operation.catch(() => {});
    return operation;
  } };
}
