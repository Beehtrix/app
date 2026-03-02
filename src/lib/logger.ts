import pino from "pino";

export const pinoOptions = {
  level: process.env.LOG_LEVEL || "info",
  transport:
    typeof window === "undefined" && process.env.NODE_ENV !== "production"
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
          },
        }
      : undefined,
  browser: {
    asObject: true,
  },
  redact: {
    paths: ["email", "user.email", "*.email"],
    censor: (value: unknown) => {
      if (typeof value !== "string") return value;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) return value;

      const [local, domain] = value.split("@");
      if (local.length <= 2) {
        return `${local}****@${domain}`;
      }
      return `${local[0]}****${local[local.length - 1]}@${domain}`;
    },
  },
};

export const logger = pino(pinoOptions);
