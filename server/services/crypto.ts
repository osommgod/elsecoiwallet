import crypto from 'crypto';

const TRANSACTION_TOKEN_SECRET = process.env.TRANSACTION_TOKEN_SECRET || 'fallback_transaction_secret';
const TOKEN_EXPIRY = 5 * 60 * 1000; // 5 minutes

interface TransactionToken {
  token: string;
  timestamp: number;
}

const activeTokens = new Map<string, TransactionToken>();

export function generateTransactionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  const timestamp = Date.now();
  
  activeTokens.set(token, { token, timestamp });
  
  // Clean up expired tokens
  setTimeout(() => {
    activeTokens.delete(token);
  }, TOKEN_EXPIRY);
  
  return token;
}

export function verifyTransactionToken(token: string): boolean {
  const tokenData = activeTokens.get(token);
  
  if (!tokenData) {
    return false;
  }
  
  const isExpired = Date.now() - tokenData.timestamp > TOKEN_EXPIRY;
  
  if (isExpired) {
    activeTokens.delete(token);
    return false;
  }
  
  // Remove token after use (one-time use)
  activeTokens.delete(token);
  return true;
}

export function generateCouponCode(): string {
  return `ELSE${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function hashSensitiveData(data: string): string {
  return crypto.createHash('sha256').update(data + TRANSACTION_TOKEN_SECRET).digest('hex');
}
