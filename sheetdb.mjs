const columns = [
  'Referencia', 'Recibida', 'Fecha', 'Hora', 'Nombre',
  'Teléfono', 'Personas', 'Espacio', 'Estado', 'Aviso',
];

export function createSheetDb({
  url, sheet = 'Reservas', token, username, password, transport = fetch,
}) {
  const endpoint = new URL(url);
  if (endpoint.origin !== 'https://sheetdb.io' || !/^\/api\/v1\/[a-z0-9]+\/?$/i.test(endpoint.pathname)) {
    throw new Error('SHEETDB_URL debe ser el endpoint HTTPS de SheetDB.');
  }
  if (!token && (!username || !password)) {
    throw new Error('Configura SHEETDB_TOKEN o SHEETDB_USERNAME y SHEETDB_PASSWORD.');
  }
  const base = endpoint.origin + endpoint.pathname.replace(/\/$/, '');
  const authorization = token
    ? 'Bearer ' + token
    : 'Basic ' + Buffer.from(username + ':' + password).toString('base64');

  async function request(path, { method = 'GET', params = {}, data } = {}) {
    const target = new URL(base + path);
    target.search = new URLSearchParams({ sheet, ...params });
    const response = await transport(target, {
      method,
      headers: {
        Authorization: authorization,
        Accept: 'application/json',
        ...(data !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: data === undefined ? undefined : JSON.stringify({ data }),
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
    if (!response.ok) {
      throw Object.assign(new Error('SheetDB rechazó la operación.'), { code: 'SHEETDB_' + response.status });
    }
    return response.json();
  }

  return {
    async find(reference) {
      const rows = await request('/search', {
        params: { Referencia: reference, mode: 'UNFORMATTED_VALUE' },
      });
      if (!Array.isArray(rows)) throw new Error('Respuesta de búsqueda inválida.');
      const match = rows.find((row) => row.Referencia === reference);
      return match ? columns.map((column) => match[column] ?? '') : null;
    },
    async insert(values) {
      const row = Object.fromEntries(columns.map((column, index) => [column, values[index]]));
      const result = await request('', { method: 'POST', params: { mode: 'RAW' }, data: [row] });
      if (result.created !== 1) throw new Error('SheetDB no confirmó la creación de la fila.');
    },
    async markSent(reference) {
      const result = await request('/Referencia/' + encodeURIComponent(reference), {
        method: 'PATCH', params: { mode: 'RAW' }, data: { Aviso: 'Enviado' },
      });
      if (result.updated !== 1) throw new Error('SheetDB no confirmó el cambio del aviso.');
    },
  };
}
