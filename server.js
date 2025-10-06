const express = require('express');
const bodyParser = require('body-parser');
const http = require('http');
const { WebSocketServer } = require('ws');
const storage = require('./storage');

function generateCode() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 5; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

const app = express();
app.use(bodyParser.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Track acknowledgments: key = shortenedURL, value = boolean
const ackedByUrl = new Map();

async function sendWithRetry(message, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    // eslint-disable-next-line no-console
    console.log(`WS send attempt ${attempt}/${maxRetries}`);
    wss.clients.forEach((client) => {
      if (client.readyState === 1) {
        try { client.send(message); } catch (_) { /* ignore */ }
      }
    });
    if (attempt < maxRetries) {
      // wait 2 seconds between attempts
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  // eslint-disable-next-line no-console
  console.log('WS retry attempts completed');
}

// POST /url { url: string }
app.post('/url', async (req, res) => {
  const { url } = req.body || {};
  if (typeof url !== 'string' || url.trim() === '') {
    return res.status(400).json({ error: 'url is required' });
  }

  const code = generateCode();
  await storage.save(code, url);
  const shortenedURL = `http://localhost:3000/${code}`;

  ackedByUrl.set(shortenedURL, false);

  // Respond immediately with 202 per spec
  res.status(202).json({ message: 'Shortening in progress. Await WebSocket message.' });

  // After responding, attempt to deliver result via WS with up to 3 retries
  const payload = JSON.stringify({ type: 'result', shortenedURL });
  const maxAttempts = 3;
  let attempt = 0;

  const trySend = () => {
    if (ackedByUrl.get(shortenedURL) === true) {
      return; // already acknowledged
    }
    attempt += 1;
    wss.clients.forEach((client) => {
      if (client.readyState === 1) {
        try { client.send(payload); } catch (_) { /* ignore */ }
      }
    });
    if (attempt < maxAttempts) {
      setTimeout(trySend, 500);
    }
  };
  trySend();
});

// Handle WS connections and acknowledgments
wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg && msg.type === 'ack' && typeof msg.shortenedURL === 'string') {
        ackedByUrl.set(msg.shortenedURL, true);
      }
    } catch (_) {
      // ignore invalid JSON
    }
  });
});

// GET /:code => { url }
app.get('/:code', async (req, res) => {
  const { code } = req.params;
  const original = await storage.get(code);
  if (!original) {
    return res.status(404).json({ error: 'Not found' });
  }
  return res.json({ url: original });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`URL shortener listening on http://localhost:${PORT}`);
});


