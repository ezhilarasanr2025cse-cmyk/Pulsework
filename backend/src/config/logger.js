import winston from "winston";

const logger = winston.createLogger({
  levels: {
    error: 0,
    warn: 1,
    http: 2,
    info: 3,
    verbose: 4,
    debug: 5,
    silly: 6,
  },
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "error.log", level: "error" }),
    new winston.transports.File({ filename: "combined.log" }),
  ],
});

export default logger;
