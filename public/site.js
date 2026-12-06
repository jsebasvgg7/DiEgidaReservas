const reservationForm = document.querySelector('#reservation-form');
const dateInput = reservationForm.elements.fecha;
const timeInput = reservationForm.elements.hora;
const statusMessage = document.querySelector('#reservation-status');

function colombiaDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts();
  const date = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return [date.year, date.month, date.day].join('-');
}

function checkHours() {
  timeInput.setCustomValidity('');
  if (!dateInput.value || !timeInput.value) return;

  const day = new Date(dateInput.value + 'T12:00:00Z').getUTCDay();
  const [hour, minute] = timeInput.value.split(':').map(Number);
  const selected = hour * 60 + minute;
  const closing = day === 4 ? 23 * 60 : [5, 6].includes(day) ? 24 * 60 : 22 * 60;
  const afterMidnight = [0, 6].includes(day) && selected < 60;
  if (!afterMidnight && (selected < 12 * 60 || selected >= closing)) {
    timeInput.setCustomValidity('Elige una hora dentro del horario del bistró.');
  }
}

dateInput.min = colombiaDate();
dateInput.addEventListener('change', checkHours);
timeInput.addEventListener('input', checkHours);

reservationForm.addEventListener('submit', (event) => {
  event.preventDefault();
  dateInput.min = colombiaDate();
  checkHours();
  if (!reservationForm.reportValidity()) return;

  const request = Object.fromEntries(new FormData(reservationForm));
  const body = [
    'Hola, quisiera solicitar una mesa en Di Égida — Tosca Bistró.',
    '',
    'Nombre: ' + request.nombre.trim(),
    'Teléfono: ' + request.telefono.trim(),
    'Fecha: ' + request.fecha,
    'Hora (Colombia): ' + request.hora,
    'Personas: ' + request.personas,
    'Preferencia: ' + request.espacio,
    '',
    'Quedo pendiente de la confirmación. Gracias.',
  ].join('\r\n');

  const subject = encodeURIComponent('Solicitud de reserva — Di Égida');
  const draft = 'mailto:egidatosca@gmail.com?subject=' + subject + '&body=' + encodeURIComponent(body);
  const draftLink = document.createElement('a');
  draftLink.href = draft;
  draftLink.textContent = 'Volver a abrir el borrador';
  statusMessage.replaceChildren('Envía el borrador desde tu correo para solicitar la mesa. ', draftLink);
  window.location.href = draft;
});

const menuButton = document.querySelector('.magnetic-menu');
const magneticMotion = window.matchMedia(
  '(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)',
);

function resetMenuButton() {
  menuButton.style.removeProperty('--magnet-x');
  menuButton.style.removeProperty('--magnet-y');
}

menuButton.addEventListener('pointermove', (event) => {
  if (!magneticMotion.matches || event.pointerType !== 'mouse') return;

  const bounds = menuButton.getBoundingClientRect();
  const offsetX = event.clientX - (bounds.left + bounds.width / 2);
  const offsetY = event.clientY - (bounds.top + bounds.height / 2);
  menuButton.style.setProperty('--magnet-x', offsetX * 0.18 + 'px');
  menuButton.style.setProperty('--magnet-y', offsetY * 0.32 + 'px');
});

menuButton.addEventListener('pointerleave', resetMenuButton);
menuButton.addEventListener('pointercancel', resetMenuButton);
magneticMotion.addEventListener('change', resetMenuButton);

if (
  'IntersectionObserver' in window &&
  window.matchMedia('(prefers-reduced-motion: no-preference)').matches
) {
  const elementos = document.querySelectorAll(`
    .menu .section-heading,
    .menu-grid h3,
    .menu-grid li,
    .experience-image,
    .experience-copy > *,
    .visit > div > *,
    .reservations > div > *,
    #reservation-form > label,
    #reservation-form > button
  `);

  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach((entrada) => {
      if (!entrada.isIntersecting) return;

      entrada.target.classList.add('is-visible');
      observador.unobserve(entrada.target);
    });
  }, { threshold: 0.12 });

  elementos.forEach((elemento) => {
    elemento.classList.add('scroll-reveal');
    observador.observe(elemento);
  });
}