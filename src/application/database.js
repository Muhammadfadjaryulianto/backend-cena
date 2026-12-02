import { PrismaClient } from "@prisma/client";
import { logger } from "./logging.js";

// Event "query" sengaja tidak dicatat: log query Prisma memuat parameter
// (email, hash password, token) sehingga berisiko membocorkan data sensitif.
export const prismaClient = new PrismaClient({
  log: [
    {
      emit: "event",
      level: "error",
    },
    {
      emit: "event",
      level: "info",
    },
    {
      emit: "event",
      level: "warn",
    },
  ],
});

prismaClient.$on("error", (e) => {
  logger.error(e);
});

prismaClient.$on("warn", (e) => {
  logger.warn(e);
});

prismaClient.$on("info", (e) => {
  logger.info(e);
});
