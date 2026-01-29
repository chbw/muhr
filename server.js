const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const os = require("os");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

let elapsed = 0;
let running = false;
let lastTick = Date.now();

function randomPath(len = 12) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from({ length: len }, () =>
    chars[Math.floor(Math.random() * chars.length)]
  ).join("");
}

const PATH = "/" + randomPath();

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "127.0.0.1";
}

const LOCAL_IP = getLocalIp();
console.log(`➡ Timer-URL für Geräte im Netzwerk: http://${LOCAL_IP}:8080${PATH}`);

app.get("/", (req, res) => res.redirect(PATH));
app.get(PATH, (req, res) => res.sendFile(__dirname + "/index.html"));

io.on("connection", socket => {
  const fullUrl = `http://${LOCAL_IP}:8080${PATH}`;
  socket.emit("update", { elapsed, url: fullUrl });

  socket.on("start", () => {
    if (!running) {
      running = true;
      lastTick = Date.now();
    }
  });

  socket.on("stop", () => { running = false; });

  socket.on("reset", () => {
    running = false;
    elapsed = 0;
    io.emit("update", { elapsed, url: fullUrl });
  });
});

setInterval(() => {
  if (!running) return;
  const now = Date.now();
  const delta = now - lastTick;
  lastTick = now;
  elapsed += delta;
  const fullUrl = `http://${LOCAL_IP}:8080${PATH}`;
  io.emit("update", { elapsed, url: fullUrl });
}, 200);

server.listen(8080, '0.0.0.0', () => {
  console.log("Server läuft auf Port 8080");
});
