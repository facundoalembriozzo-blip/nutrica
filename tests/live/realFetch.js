// jest-expo reemplaza fetch por un stub. Para las pruebas contra APIs reales se usa una
// implementación mínima sobre node:https (sin dependencias externas).
const https = require('node:https');

global.fetch = function realFetch(url, init = {}) {
  return new Promise((resolve, reject) => {
    const req = https.request(String(url), { method: init.method || 'GET', headers: init.headers || {} }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 300,
          status: res.statusCode,
          json: async () => JSON.parse(body),
          text: async () => body,
        });
      });
    });
    req.on('error', reject);
    if (init.signal) init.signal.addEventListener('abort', () => req.destroy(new Error('aborted')));
    if (init.body) req.write(init.body);
    req.end();
  });
};
