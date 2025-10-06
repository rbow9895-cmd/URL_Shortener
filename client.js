const { WebSocket } = require('ws');

const ws = new WebSocket('ws://localhost:3000');

ws.on('open', () => {
  // eslint-disable-next-line no-console
  console.log('WebSocket client connected');
});

ws.on('message', (raw) => {
  try {
    const msg = JSON.parse(raw.toString());
    if (msg && msg.type === 'result' && typeof msg.shortenedURL === 'string') {
      // eslint-disable-next-line no-console
      console.log('Received result:', msg.shortenedURL);
      const ack = { type: 'ack', shortenedURL: msg.shortenedURL };
      ws.send(JSON.stringify(ack));
    }
  } catch (e) {
    // eslint-disable-next-line no-console
    console.log('Non-JSON WS message:', raw.toString());
  }
});

ws.on('close', () => {
  // eslint-disable-next-line no-console
  console.log('WebSocket client disconnected');
});

ws.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error('WebSocket error:', err.message);
});


