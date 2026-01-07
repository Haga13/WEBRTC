const fs = require("fs");
const https = require("https");
const express = require("express");
const path = require("path");

const app = express();

// 🔐 LOAD CERTIFICATE
const options = {
  key: fs.readFileSync(path.join(__dirname, "certs", "key.pem")),
  cert: fs.readFileSync(path.join(__dirname, "certs", "cert.pem"))
};

const server = https.createServer(options, app);
const io = require("socket.io")(server);

// PUBLIC PATH
const publicPath = path.join(__dirname, "..", "public");
app.use(express.static(publicPath));

// ROUTES
app.get("/", (req, res) => {
  res.send("Use /host or /join");
});

app.get("/host", (req, res) => {
  res.sendFile(path.join(publicPath, "host.html"));
});

app.get("/join", (req, res) => {
  res.sendFile(path.join(publicPath, "join.html"));
});

// SIGNALING
let hostId = null;

io.on("connection", socket => {

  socket.on("register-host", () => {
    if (hostId) return;
    hostId = socket.id;
    console.log("HOST READY:", hostId);
  });

  socket.on("join", () => {
    if (!hostId) {
      socket.emit("no-host");
      return;
    }
    socket.emit("host-found", hostId);
    io.to(hostId).emit("guest-joined", socket.id);
  });

  socket.on("signal", data => {
    io.to(data.to).emit("signal", data);
  });

  socket.on("disconnect", () => {
    if (socket.id === hostId) {
      hostId = null;
      console.log("HOST DISCONNECTED");
    }
  });

});

server.listen(3000, () => {
  console.log("HTTPS server running on https://localhost:3000");
});
