# NFC Relay Cloud Server

Servidor WebSocket público para conectar os apps NFC Reader e NFC Relay.

## Deploy Rápido

### Opção 1: Render (Grátis)

1. Cria conta em [render.com](https://render.com)
2. New → Web Service
3. Connect repo ou paste code
4. Settings:
   - Name: `nfc-relay`
   - Environment: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Deploy!

URL será: `wss://nfc-relay.onrender.com`

### Opção 2: Railway (Grátis)

1. Cria conta em [railway.app](https://railway.app)
2. New Project → Deploy from GitHub
3. Add `PORT` variable (automático)
4. Deploy!

### Opção 3: Fly.io (Grátis)

```bash
fly launch
fly deploy
```

### Opção 4: VPS próprio

```bash
git clone <repo>
cd nfc-relay-cloud
npm install
PORT=8080 npm start
```

## Uso nos Apps

No app NFC Reader/Relay, digita o endereço:

```
wss://seu-servidor.onrender.com
```

Ou se for HTTP:
```
ws://seu-ip:8080
```

## Variáveis de Ambiente

- `PORT` - Porta (padrão: 8080)

## Funcionalidades

- ✅ WebSocket relay entre cliente/relay
- ✅ Status page em HTML
- ✅ Broadcast de mensagens
- ✅ Heartbeat/ping-pong
- ✅ Logs de conexão

## Endpoints

- `GET /` - Status page
- `WS /` - WebSocket connection

## Protocolo

```json
// Registrar
{ "type": "register", "deviceType": "reader|relay", "targetId": "broadcast" }

// Enviar dados NFC
{ "type": "nfc_data", "data": { ... } }

// Ping
{ "type": "ping" }
```