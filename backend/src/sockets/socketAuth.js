import Jwt from "jsonwebtoken";
import jwtSecret from "../config/jwt.js";

const socketAuth = (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
        //socket.exit("Not authenticated");
        return next(new Error("Not authenticated"));}
  try {
    socket.user = Jwt.verify(token, jwtSecret);
    next();
  } catch {
    next(new Error("Invalid or expired token"));
  }

};

export default socketAuth;

//
