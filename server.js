/**
 * NFC Relay WebSocket Server - Public Cloud Version
 * Deploy to: Render, Railway, Fly.io, Heroku, etc.
 */

const WebSocket = require('ws');
const http = require('http');

const PORT = process.env.PORT || 8080;
const HOST = '0.0.0.0';

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>NFC Relay Server</title>
      <style>
        body { font-family: system-ui; max-width: 600px; margin: 50px auto; padding: 20px; background: #0a0e14; color: #fff; }
        h1 { color: #00d4aa; }
        .status { background: #151c25; padding: 20px; border-radius: 12px; margin: 20px 0; }
        .online { color: #00d4aa; }
        code { background: #1a2332; padding: 2px 8px; border-radius: 4px; }
      </style>
    </head>
    <body>
      <h1>🟢 NFC Relay Server</h1>
      <div class="status">
        <p><strong>Status:</strong> <span class="online">Online</span></p>
        <p><strong>Conexões ativas:</strong> ${wss.clients.size}</p>
        <p><strong>WebSocket URL:</strong> <code id="ws-url">wss://SEU-DOMINIO</code></p>
      </div>
      <h2>Como usar:</h2>
      <ol>
        <li>Abre o NFC Reader App</li>
        <li>Digita o endereço do servidor</li>
        <li>Conecta!</li>
      </ol>
      <script>
        const wsUrl = window.location.protocol === 'https:' 
          ? 'wss://' + window.location.host 
          : 'ws://' + window.location.host;
        document.getElementById('ws-url').textContent = wsUrl;
      </script>
    </body>
    </html>
  `);
});

const wss = new WebSocket.Server({ server });

const CLIENTS = new Map();
let connectionId = 0;

console.log('🔄 NFC Relay Cloud Server Starting...');
console.log(`📍 Port: ${PORT}`);

wss.on('connection', (ws, req) => {
  const id = `client_${++connectionId}`;
  const ip = req.socket.remoteAddress || 'unknown';
  
  CLIENTS.set(id, {
    ws,
    id,
    ip,
    connectedAt: new Date().toISOString(),
    deviceType: 'unknown',
    targetId: null
  });
  
  ws.clientId = id;
  
  console.log(`✅ [${id}] Connected from ${ip}`);
  
  // Send welcome
  sendJSON(ws, {
    type: 'welcome',
    clientId: id,
    message: 'Connected to NFC Relay Cloud',
    timestamp: new Date().toISOString()
  });
  
  // Broadcast connection count
  broadcast({
    type: 'status',
    onlineCount: CLIENTS.size
  });
  
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      handleMessage(id, msg);
    } catch (e) {
      console.error(`❌ [${id}] Parse error:`, e.message);
    }
  });
  
  ws.on('close', () => {
    const client = CLIENTS.get(id);
    console.log(`❌ [${id}] Disconnected (${client?.deviceType || 'unknown'})`);
    CLIENTS.delete(id);
    broadcast({ type: 'status', onlineCount: CLIENTS.size });
  });
  
  ws.on('error', (err) => {
    console.error(`⚠️ [${id}] Error:`, err.message);
  });
});

function handleMessage(senderId, msg) {
  const sender = CLIENTS.get(senderId);
  
  switch (msg.type) {
    case 'register':
      sender.deviceType = msg.deviceType;
      sender.targetId = msg.targetId;
      console.log(`📋 [${senderId}] Registered as ${msg.deviceType}`);
      sendJSON(sender.ws, { type: 'registered', success: true });
      broadcast({ type: 'status', onlineCount: CLIENTS.size, devices: getDevices() });
      break;
      
    case 'nfc_data':
      console.log(`📥 [${senderId}] NFC data received`);
      if (sender.targetId === 'broadcast') {
        broadcast(msg, senderId);
      } else if (sender.targetId) {
        relayTo(senderId, msg);
      }
      break;
      
    case 'ping':
      sendJSON(sender.ws, { type: 'pong', timestamp: Date.now() });
      break;
  }
}

function relayTo(fromId, msg) {
  const from = CLIENTS.get(fromId);
  const toId = from?.targetId;
  const to = CLIENTS.get(toId);
  
  if (to?.ws?.readyState === WebSocket.OPEN) {
    sendJSON(to.ws, msg);
    console.log(`📤 [${fromId}] → [${toId}]`);
    sendJSON(from.ws, { type: 'relay_ack', targetId: toId });
  } else {
    sendJSON(from.ws, { type: 'error', message: 'Target not connected' });
  }
}

function broadcast(msg, excludeId = null) {
  const data = JSON.stringify(msg);
  CLIENTS.forEach((client, id) => {
    if (id !== excludeId && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(data);
    }
  });
}

function sendJSON(ws, obj) {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(obj));
  }
}

function getDevices() {
  return Array.from(CLIENTS.values()).map(c => ({
    id: c.id,
    type: c.deviceType
  }));
}

// Heartbeat
setInterval(() => {
  CLIENTS.forEach((client, id) => {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.ping();
    }
  });
}, 30000);

server.listen(PORT, HOST, () => {
  console.log(`✅ NFC Relay Cloud Server running on port ${PORT}`);
});
