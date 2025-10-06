## URL Shortener Server (Express + ws)

### Quick Start

1) Install dependencies
```bash
npm install
```

2) Start the server (use cmd on Windows to bypass PowerShell execution policy)
```bash
cmd /c "npm start"
```
The server listens on `http://localhost:3000` and also serves a WebSocket at the same port.

3) In another terminal, start the WebSocket client
```bash
node client.js
```
The client logs incoming `{ type: "result" }` messages and automatically sends an acknowledgment.

### Create a Short URL

- Using cmd (curl)
```bash
curl -H "Content-Type: application/json" -d "{\"url\":\"https://example.com\"}" http://localhost:3000/url
```

- Using PowerShell
```powershell
Invoke-RestMethod -Method Post -Uri "http://localhost:3000/url" -ContentType "application/json" -Body (@{ url = "https://example.com" } | ConvertTo-Json)
```

Response: HTTP 202
```json
{ "message": "Shortening in progress. Await WebSocket message." }
```

Watch the `node client.js` terminal for a message like:
```json
{ "type": "result", "shortenedURL": "http://localhost:3000/Ab1cD" }
```
The client will send back:
```json
{ "type": "ack", "shortenedURL": "http://localhost:3000/Ab1cD" }
```

### Resolve a Short Code

Replace `CODE` with what you received over WebSocket:
```bash
curl http://localhost:3000/CODE
```
Example response:
```json
{ "url": "https://example.com" }
```

### Implementation Notes

- HTTP: Express with `body-parser` for JSON
- WebSocket: `ws` shares the same HTTP server/port
- Codes: random 5-character alphanumeric via `generateCode()`
- Storage: `storage.js` is an in-memory async store with simulated delay
- Delivery: server retries broadcasting `{type:"result"}` up to 3 times (2s apart) until an `ack` is received; logs attempts and failures

### Scripts

```json
{
  "scripts": {
    "start": "node server.js"
  }
}
```


