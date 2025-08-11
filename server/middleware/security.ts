import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';

const HMAC_SECRET = process.env.HMAC_SECRET || 'fallback_hmac_secret';

export const rateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 1000, // much higher limit during development
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

export const strictRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs for sensitive operations
  message: 'Too many attempts, please try again later.',
});

export const generateHmacSignature = (data: any): string => {
  const payload = typeof data === 'string' ? data : JSON.stringify(data);
  return crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('hex');
};

export const hmacValidation = (req: Request, res: Response, next: NextFunction) => {
  const signature = req.headers['x-hmac-signature'] as string;
  const expectedSignature = generateHmacSignature(req.body);
  
  if (!signature || signature !== expectedSignature) {
    return res.status(401).json({ message: 'Invalid HMAC signature' });
  }
  
  next();
};

// IP whitelisting for admin endpoints
const ADMIN_WHITELIST = process.env.ADMIN_IP_WHITELIST?.split(',') || [];

export const adminIpWhitelist = (req: Request, res: Response, next: NextFunction) => {
  if (process.env.NODE_ENV === 'production' && ADMIN_WHITELIST.length > 0) {
    const clientIp = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];
    
    if (!ADMIN_WHITELIST.includes(clientIp as string)) {
      return res.status(403).json({ message: 'Access denied from this IP address' });
    }
  }
  
  next();
};
