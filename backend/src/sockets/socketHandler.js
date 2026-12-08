const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log("A user connected with id:", socket.id);

    socket.on("send_message", (data) => {
      console.log("Recieed meessage:", data);
      socket.emit("recieve_message", {
        response: `Message received: ${data}`,
      });
    });
    socket.on("disconnect", () => {
      console.log("A user disconnected");
    });

  });
};