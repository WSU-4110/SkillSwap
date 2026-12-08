const express = require('express');
const { once } = require('node:events');

// Exercise a mounted router through Express with the identity supplied by login.
module.exports = async function routeClient(t, router, userId) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    req.session = { userId };
    next();
  });
  app.use(router);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  return (method, path, body) => fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
};
