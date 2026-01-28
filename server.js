
// -------------------------------------------
// CORRECTED SERVER + WEBSOCKET SETUP
// -------------------------------------------
const http = require('http');
const app = require('./app');
const server = http.createServer(app);
const mongoose = require('mongoose');
mongoose.set('strictQuery', false);

const { WebSocketServer } = require("ws");
const WebSocket = require("ws");
const { positionModel, messageModel } = require("./models/user_models");

const { Server } = require("socket.io");

// Database
mongoose.connect(process.env.database_url)
  .then(() => console.log("Database connected successfully"))
  .catch(err => console.log(err.message));

// Allowed coins
const allowedCoins = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT"];

// SOCKET.IO
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// ------------------------------------------------------
// ORDERBOOK WS
// ------------------------------------------------------
const orderWSS = new WebSocketServer({ noServer: true });
let binanceOrderSocket = null;

orderWSS.on("connection", () => {
  console.log("Client connected: ORDERBOOK");

  if (!binanceOrderSocket) {
    binanceOrderSocket = new WebSocket("wss://stream.binance.com:9443/ws/btcusdt@depth");

    binanceOrderSocket.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      orderWSS.clients.forEach(c => c.readyState === WebSocket.OPEN && c.send(JSON.stringify(data)));
    };

    binanceOrderSocket.onclose = () => binanceOrderSocket = null;
  }
});

// ------------------------------------------------------
// TRADES WS
// ------------------------------------------------------
const tradeWSS = new WebSocketServer({ noServer: true });
let binanceTradeSocket = null;

tradeWSS.on("connection", () => {
  console.log("Client connected: TRADES");

  if (!binanceTradeSocket) {
    binanceTradeSocket = new WebSocket("wss://stream.binance.com:9443/ws/btcusdt@trade");

    binanceTradeSocket.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      tradeWSS.clients.forEach(c => c.readyState === WebSocket.OPEN && c.send(JSON.stringify(data)));
    };

    binanceTradeSocket.onclose = () => binanceTradeSocket = null;
  }
});

// ------------------------------------------------------
// SELECTED COINS WS
// ------------------------------------------------------
const selectedCoinsWSS = new WebSocketServer({ noServer: true });
let binanceCoinSockets = {};

selectedCoinsWSS.on("connection", () => {
  console.log("Client connected: SELECTED COINS");

  allowedCoins.forEach(symbol => {
    const key = symbol.toLowerCase();

    if (!binanceCoinSockets[key]) {
      const coinSocket = new WebSocket(`wss://stream.binance.com:9443/ws/${key}@ticker`);
      binanceCoinSockets[key] = coinSocket;

      coinSocket.onmessage = (msg) => {
        const d = JSON.parse(msg.data);
        const data = {
          symbol: d.s,
          price: d.c,
          high: d.h,
          low: d.l,
          volume: d.v,
          change: d.P,
          time: Date.now()
        };

        selectedCoinsWSS.clients.forEach(c => c.readyState === WebSocket.OPEN && c.send(JSON.stringify(data)));
      };

      coinSocket.onclose = () => delete binanceCoinSockets[key];
    }
  });
});


// ------------------------------------------------------
// ALL CRYPTO PRICES WS (24hr Ticker List)
// ------------------------------------------------------
const cryptoPricesWSS = new WebSocketServer({ noServer: true });
let binanceAllTickerSocket = null;

// throttle (1 update / second)
let latestTickerData = [];
let lastTickerBroadcast = 0;

cryptoPricesWSS.on("connection", () => {
  console.log("Client connected: ALL CRYPTO PRICES");

  if (!binanceAllTickerSocket) {
    binanceAllTickerSocket = new WebSocket(
      "wss://stream.binance.com:9443/ws/!ticker@arr"
    );

    binanceAllTickerSocket.onmessage = (msg) => {
      const tickers = JSON.parse(msg.data);

      latestTickerData = tickers.map(item => ({
        symbol: item.s,
        priceChangePercent: item.P,
        lastPrice: item.c,
        volume: item.v,
      }));
    };

    binanceAllTickerSocket.onclose = () => {
      binanceAllTickerSocket = null;
    };

    binanceAllTickerSocket.onerror = (err) => {
      console.log("ALL TICKER WS ERROR:", err.message);
    };
  }
});

// ------------------------------------------------------
// THROTTLED BROADCAST (1 time/sec)
// ------------------------------------------------------
setInterval(() => {
  if (!latestTickerData.length) return;

  const now = Date.now();
  if (now - lastTickerBroadcast < 1000) return;
  lastTickerBroadcast = now;

  const payload = JSON.stringify({
    success: true,
    count: latestTickerData.length,
    data: latestTickerData,
  });

  cryptoPricesWSS.clients.forEach(c => {
    if (c.readyState === WebSocket.OPEN) {
      c.send(payload);
    }
  });
}, 300);



// =====================================================================
// LIVE POSITION TRACKING (SUPER OPTIMIZED VERSION)
// =====================================================================

const livePositionWSS = new WebSocketServer({ noServer: true });

let binanceLiveSockets = {};
let positionsMap = new Map(); // orderId -> position
let orderCache = {}; // symbol -> orders array

// =====================================================================
// REFRESH OPEN ORDERS FROM DB (every 3 seconds)
// =====================================================================
async function refreshOpenOrders() {
  const orders = await positionModel.find({ status: "OPEN" });

  const cache = {};
  for (let o of orders) {
    const sym = o.symbol;
    if (!cache[sym]) cache[sym] = [];
    cache[sym].push(o);
  }

  orderCache = cache;
}

refreshOpenOrders();
setInterval(refreshOpenOrders, 3000);

// =====================================================================
// THROTTLED BROADCAST (max 5 times/sec)
// =====================================================================
let lastBroadcast = 0;

function broadcastThrottled() {
  const now = Date.now();
  if (now - lastBroadcast < 200) return; // 5 updates / sec
  lastBroadcast = now;

  const data = JSON.stringify([...positionsMap.values()]);

  livePositionWSS.clients.forEach((c) => {
    if (c.readyState === WebSocket.OPEN) c.send(data);
  });
}

// =====================================================================
// START BINANCE STREAM
// =====================================================================
function startBinanceLiveStream(symbol) {
  const key = symbol.toLowerCase();
  if (binanceLiveSockets[key]) return;

  const ws = new WebSocket(`wss://stream.binance.com:9443/ws/${key}@trade`);
  binanceLiveSockets[key] = ws;

  ws.onmessage = (msg) => {
    const t = JSON.parse(msg.data);
    const livePrice = Number(t.p);

    const dbOrders = orderCache[symbol] || [];   // ← Cached orders (NO DB CALL)

    // ------------------------------------------------------
    // PROCESS LIVE PNL
    // ------------------------------------------------------
    for (let o of dbOrders) {
      const orderId = o._id.toString();
      const userId = o.userId.toString();

      let pnl = 0, roe = 0;

      if (o.side === "buy") {
        pnl = (livePrice - o.entryPrice) * o.qty;
        roe = ((livePrice - o.entryPrice) / o.entryPrice) * 100;
      } else {
        pnl = (o.entryPrice - livePrice) * o.qty;
        roe = ((o.entryPrice - livePrice) / o.entryPrice) * 100;
      }

      const existing = positionsMap.get(orderId);

      if (existing) {
        // update static values
        existing.qty = o.qty;
        existing.symbol = o.symbol;
        existing.side = o.side;
        existing.entryPrice = o.entryPrice;
        existing.type = o.type;

        // update dynamic values
        existing.markPrice = livePrice;
        existing.pnl = Number(pnl.toFixed(2));
        existing.roe = Number(roe.toFixed(2));
        existing.time = Date.now();

      } else {
        // ADD NEW
        positionsMap.set(orderId, {
          userId,
          orderId,
          symbol,
          qty: o.qty,
          leverage: o.leverage,
          side: o.side,
          price: o.price,
          type: o.type,
          markPrice: livePrice,
          pnl: Number(pnl.toFixed(2)),
          roe: Number(roe.toFixed(2)),
          time: Date.now()
        });
      }
    }

    // ------------------------------------------------------
    // REMOVE CLOSED ORDERS FOR THIS SYMBOL
    // ------------------------------------------------------
    positionsMap.forEach((p, id) => {
      if (p.symbol === symbol && !dbOrders.some(o => o._id.toString() === id)) {
        positionsMap.delete(id);
      }
    });

    // ------------------------------------------------------
    // SEND UPDATE (THROTTLED)
    // ------------------------------------------------------
    broadcastThrottled();
  };

  ws.onerror = (err) => console.log(symbol, "LIVE ERROR:", err.message);

  ws.onclose = () => {
    console.log(symbol, "LIVE CLOSED");
    delete binanceLiveSockets[key];
  };
}

// =====================================================================
// CLIENT CONNECT → START STREAMS
// =====================================================================
livePositionWSS.on("connection", () => {
  console.log("Client connected: LIVE POSITIONS");

  allowedCoins.forEach(startBinanceLiveStream);
});





// ------------------------------------------------------
// SOCKET.IO CHAT
// ------------------------------------------------------
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);
  socket.join("GLOBAL_CHAT");

  socket.on("send-message", async (data) => {
    const newMessage = await messageModel.create({
      userId: data.userId || null,
      username: data.username || "Guest",
      message: data.message,
      room: "GLOBAL_CHAT",
    });

    io.to("GLOBAL_CHAT").emit("receive-message", newMessage);
  });
});


//=================count online user=============
require("./socket")(io);
 

// ------------------------------------------------------
// START SERVER
// ------------------------------------------------------
const port = process.env.PORT || 3031;
server.listen(port, "0.0.0.0", () => console.log("Server running at port", port));

// ------------------------------------------------------
// WEBSOCKET UPGRADE HANDLER
// ------------------------------------------------------
server.on("upgrade", (req, socket, head) => {

  if (req.url === "/api/website/orderbook")
    return orderWSS.handleUpgrade(req, socket, head, ws => orderWSS.emit("connection", ws));

  if (req.url === "/api/website/trades")
    return tradeWSS.handleUpgrade(req, socket, head, ws => tradeWSS.emit("connection", ws));

  if (req.url === "/api/website/getSelectedCoins")
    return selectedCoinsWSS.handleUpgrade(req, socket, head, ws => selectedCoinsWSS.emit("connection", ws));

  if (req.url === "/api/website/livePositions")
    return livePositionWSS.handleUpgrade(req, socket, head, ws => livePositionWSS.emit("connection", ws));

  if (req.url === "/api/website/cryptoPrices")
  return cryptoPricesWSS.handleUpgrade(req, socket, head, ws =>
    cryptoPricesWSS.emit("connection", ws)
  );

  socket.destroy();
});
