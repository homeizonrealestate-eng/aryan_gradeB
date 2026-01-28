const jwt = require("jsonwebtoken");

let onlineUsers = new Set();

module.exports = (io) => {
  // ✅ Separate URL
  const onlineNamespace = io.of("/online");

  onlineNamespace.on("connection", (socket) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return socket.disconnect();

      const decoded = jwt.verify(token, process.env.SECURITY_KEY);
      const userId = decoded.userId;

      socket.userId = userId;
      onlineUsers.add(userId);

      // Emit only to /online namespace
      onlineNamespace.emit("onlineCount", onlineUsers.size);

      console.log("ONLINE Connected:", userId);

      socket.on("disconnect", () => {
        onlineUsers.delete(socket.userId);
        onlineNamespace.emit("onlineCount", onlineUsers.size);
        console.log("ONLINE Disconnected:", socket.userId);
      });

    } catch (err) {
      console.log("ONLINE Socket error:", err.message);
      socket.disconnect();
    }
  });
};
