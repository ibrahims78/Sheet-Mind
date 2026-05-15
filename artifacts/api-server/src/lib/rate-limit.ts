import rateLimit from "express-rate-limit";

/** Global limiter — 100 requests per 15 minutes */
export const globalRateLimiter = rateLimit({
  windowMs      : 15 * 60 * 1000,
  max           : 100,
  standardHeaders: true,
  legacyHeaders  : false,
  message       : { error: "Too many requests. Please try again later." },
});

/** Auth limiter — 20 attempts per 15 minutes (stricter) */
export const authRateLimiter = rateLimit({
  windowMs      : 15 * 60 * 1000,
  max           : 20,
  standardHeaders: true,
  legacyHeaders  : false,
  message       : { error: "Too many login attempts. Try again later." },
  skipSuccessfulRequests: true,
});
