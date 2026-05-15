import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import crypto from "node:crypto";
import router from "./routes/index.js";
import { logger } from "./lib/logger.js";
import { globalRateLimiter } from "./lib/rate-limit.js";

const app: Express = express();

// ── Security Headers ──────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy    : false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy  : false,
  crossOriginResourcePolicy: false,
}));

// ── X-Request-ID ─────────────────────────────────────────────
app.use((req: Request, res: Response, next: NextFunction) => {
  const requestId = (req.headers["x-request-id"] as string) || crypto.randomUUID();
  res.setHeader("X-Request-ID", requestId);
  (req as any).requestId = requestId;
  next();
});

// ── HTTP Logger ───────────────────────────────────────────────
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id    : req.id,
          method: req.method,
          url   : req.url?.split("?")[0],
        };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",").map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin     : allowedOrigins.length ? allowedOrigins : true,
  credentials: true,
}));

// ── Global Rate Limiting ──────────────────────────────────────
app.use(globalRateLimiter);

// ── Body Parsers ──────────────────────────────────────────────
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// ── Routes ────────────────────────────────────────────────────
app.use("/api", router);

// ── Global Error Handler ──────────────────────────────────────
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  logger.error(err, "Unhandled error");
  const status  = (err as { status?: number }).status ?? 500;
  const message = err instanceof Error ? err.message : "Internal Server Error";
  res.status(status).json({ error: message });
});

export default app;
