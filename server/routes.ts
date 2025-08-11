import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { storage } from "./storage";
import { auth, requireAdmin } from "./middleware/auth";
import { validateRequest } from "./middleware/validation";
import { rateLimiter, hmacValidation } from "./middleware/security";
import { sendPasswordResetEmail } from "./services/email";
import { generateTransactionToken, verifyTransactionToken } from "./services/crypto";
import { 
  insertUserSchema, insertKycSubmissionSchema, insertUserAccountSchema,
  insertTransactionSchema, insertP2pTransferSchema, insertLoanSchema,
  insertCouponSchema
} from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "fallback_secret_key";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "fallback_refresh_secret";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws, req) => {
    console.log('WebSocket client connected');
    
    // Send initial price data
    ws.send(JSON.stringify({
      type: 'price_update',
      data: { price: '847.32', change: '+2.4%' }
    }));

    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  // Apply rate limiting to all routes
  app.use('/api', rateLimiter);

  // Authentication routes
  app.post('/api/v1/auth/register', validateRequest(insertUserSchema.extend({
    confirmPassword: z.string()
  })), async (req, res) => {
    try {
      const { username, email, password, confirmPassword, fullName } = req.body;
      
      if (password !== confirmPassword) {
        return res.status(400).json({ message: 'Passwords do not match' });
      }

      // Check if user exists
      const existingUser = await storage.getUserByEmail(email) || await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const user = await storage.createUser({
        username,
        email,
        password: hashedPassword,
        fullName
      });

      // Generate tokens
      const accessToken = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '15m' });
      const refreshToken = jwt.sign({ userId: user.id }, JWT_REFRESH_SECRET, { expiresIn: '7d' });

      // Set HTTP-only cookies
      res.cookie('accessToken', accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 15 * 60 * 1000 });
      res.cookie('refreshToken', refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 });

      // Audit log
      await storage.createAuditLog({
        userId: user.id,
        action: 'user_registered',
        entityType: 'user',
        entityId: user.id,
        newData: { email, username }
      });

      res.json({ user: { id: user.id, username: user.username, email: user.email, role: user.role } });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/auth/login', validateRequest(z.object({
    email: z.string().email(),
    password: z.string().min(1)
  })), async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await storage.getUserByEmail(email);
      if (!user || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      if (!user.isActive) {
        return res.status(401).json({ message: 'Account is deactivated' });
      }

      // Update last login
      await storage.updateUser(user.id, { lastLogin: new Date() });

      // Generate tokens
      const accessToken = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '15m' });
      const refreshToken = jwt.sign({ userId: user.id }, JWT_REFRESH_SECRET, { expiresIn: '7d' });

      // Set HTTP-only cookies
      res.cookie('accessToken', accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 15 * 60 * 1000 });
      res.cookie('refreshToken', refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 7 * 24 * 60 * 60 * 1000 });

      res.json({ user: { id: user.id, username: user.username, email: user.email, role: user.role, kycStatus: user.kycStatus } });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/auth/forgot-password', validateRequest(z.object({
    email: z.string().email()
  })), async (req, res) => {
    try {
      const { email } = req.body;
      const user = await storage.getUserByEmail(email);
      
      if (user) {
        // Generate secure random password
        const newPassword = crypto.randomBytes(12).toString('base64').slice(0, 12);
        const hashedPassword = await bcrypt.hash(newPassword, 12);
        
        await storage.updateUser(user.id, { password: hashedPassword });
        await sendPasswordResetEmail(email, newPassword);
        
        // Audit log
        await storage.createAuditLog({
          userId: user.id,
          action: 'password_reset',
          entityType: 'user',
          entityId: user.id,
          newData: { timestamp: new Date() }
        });
      }
      
      // Always return success to prevent email enumeration
      res.json({ message: 'If the email exists, a new password has been sent' });
    } catch (error) {
      console.error('Password reset error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/auth/refresh', async (req, res) => {
    try {
      const { refreshToken } = req.cookies;
      if (!refreshToken) {
        return res.status(401).json({ message: 'No refresh token' });
      }

      const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as { userId: string };
      const user = await storage.getUser(decoded.userId);
      
      if (!user || !user.isActive) {
        return res.status(401).json({ message: 'Invalid refresh token' });
      }

      // Generate new access token
      const accessToken = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '15m' });
      res.cookie('accessToken', accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', maxAge: 15 * 60 * 1000 });

      res.json({ message: 'Token refreshed' });
    } catch (error) {
      res.status(401).json({ message: 'Invalid refresh token' });
    }
  });

  app.post('/api/v1/auth/logout', (req, res) => {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out successfully' });
  });

  // Protected routes - require authentication
  app.use('/api/v1/*', auth);

  // User routes
  app.get('/api/v1/users/me', async (req, res) => {
    try {
      const user = await storage.getUser(req.user.userId);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.put('/api/v1/users/change-password', validateRequest(z.object({
    oldPassword: z.string().min(1),
    newPassword: z.string().min(6),
    confirmPassword: z.string().min(6)
  })), async (req, res) => {
    try {
      const { oldPassword, newPassword, confirmPassword } = req.body;
      
      if (newPassword !== confirmPassword) {
        return res.status(400).json({ message: 'New passwords do not match' });
      }

      const user = await storage.getUser(req.user.userId);
      if (!user || !await bcrypt.compare(oldPassword, user.password)) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await storage.updateUser(user.id, { password: hashedPassword });

      // Audit log
      await storage.createAuditLog({
        userId: user.id,
        action: 'password_changed',
        entityType: 'user',
        entityId: user.id,
        newData: { timestamp: new Date() }
      });

      res.json({ message: 'Password changed successfully' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Account management routes
  app.get('/api/v1/accounts', async (req, res) => {
    try {
      const accounts = await storage.getUserAccounts(req.user.userId);
      res.json(accounts);
    } catch (error) {
      console.error('Get accounts error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/accounts', validateRequest(insertUserAccountSchema), async (req, res) => {
    try {
      const account = await storage.createUserAccount({
        ...req.body,
        userId: req.user.userId
      });
      res.json(account);
    } catch (error) {
      console.error('Create account error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.delete('/api/v1/accounts/:id', async (req, res) => {
    try {
      await storage.deleteUserAccount(req.params.id);
      res.json({ message: 'Account deleted successfully' });
    } catch (error) {
      console.error('Delete account error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Transaction routes
  app.post('/api/v1/transactions/deposit-verify', validateRequest(z.object({
    amount: z.string(),
    txHash: z.string(),
    metadata: z.object({
      screenshot: z.string().optional()
    }).optional()
  })), async (req, res) => {
    try {
      const transaction = await storage.createTransaction({
        userId: req.user.userId,
        type: 'deposit',
        amount: req.body.amount,
        currency: 'INR',
        txHash: req.body.txHash,
        metadata: req.body.metadata
      });

      // Notify admins via WebSocket
      wss.clients.forEach(client => {
        if (client.readyState === 1) { // WebSocket.OPEN
          client.send(JSON.stringify({
            type: 'new_deposit',
            data: transaction
          }));
        }
      });

      res.json({ message: 'Deposit submitted for verification', transaction });
    } catch (error) {
      console.error('Deposit verify error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/transactions/withdraw', validateRequest(z.object({
    amount: z.string(),
    accountId: z.string().uuid()
  })), async (req, res) => {
    try {
      const { amount, accountId } = req.body;
      const user = await storage.getUser(req.user.userId);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const withdrawAmount = parseFloat(amount);
      const platformFee = withdrawAmount * 0.10; // 10%
      const brokerageFee = withdrawAmount * 0.10; // 10%
      const totalFees = platformFee + brokerageFee;
      const netAmount = withdrawAmount - totalFees;

      // Check if user has sufficient balance
      if (parseFloat(user.inrBalance) < withdrawAmount) {
        return res.status(400).json({ message: 'Insufficient balance' });
      }

      const transaction = await storage.createTransaction({
        userId: req.user.userId,
        type: 'withdraw',
        amount: netAmount.toString(),
        currency: 'INR',
        accountId,
        metadata: {
          grossAmount: withdrawAmount,
          platformFee,
          brokerageFee,
          totalFees
        }
      });

      res.json({ message: 'Withdrawal request submitted', transaction });
    } catch (error) {
      console.error('Withdraw error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/transactions', async (req, res) => {
    try {
      const { filter, limit } = req.query;
      const transactions = await storage.getTransactions(
        req.user.userId, 
        filter as string,
        limit ? parseInt(limit as string) : undefined
      );
      res.json(transactions);
    } catch (error) {
      console.error('Get transactions error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // P2P transfer routes
  app.post('/api/v1/p2p/send', validateRequest(z.object({
    receiverEmail: z.string().email(),
    amount: z.string(),
    transactionToken: z.string()
  })), async (req, res) => {
    try {
      const { receiverEmail, amount, transactionToken } = req.body;
      
      // Verify transaction token
      if (!verifyTransactionToken(transactionToken)) {
        return res.status(400).json({ message: 'Invalid or expired transaction token' });
      }

      const sender = await storage.getUser(req.user.userId);
      const receiver = await storage.getUserByEmail(receiverEmail);
      
      if (!receiver) {
        return res.status(404).json({ message: 'Receiver not found' });
      }

      if (sender?.id === receiver.id) {
        return res.status(400).json({ message: 'Cannot send to yourself' });
      }

      const transferAmount = parseFloat(amount);
      const feeAmount = transferAmount * 0.05; // 5% fee
      const netAmount = transferAmount - feeAmount;

      // Check sender balance
      if (parseFloat(sender?.inrBalance || '0') < transferAmount) {
        return res.status(400).json({ message: 'Insufficient balance' });
      }

      const transfer = await storage.createP2pTransfer({
        senderId: sender!.id,
        receiverId: receiver.id,
        amount: transferAmount.toString(),
        feeAmount: feeAmount.toString(),
        netAmount: netAmount.toString()
      });

      // Update balances
      await storage.updateUserBalance(
        sender!.id,
        undefined,
        (parseFloat(sender!.inrBalance) - transferAmount).toString()
      );
      
      await storage.updateUserBalance(
        receiver.id,
        undefined,
        (parseFloat(receiver.inrBalance) + netAmount).toString()
      );

      // Mark as completed
      await storage.updateP2pTransfer(transfer.id, { 
        status: 'completed',
        completedAt: new Date()
      });

      // Audit log
      await storage.createAuditLog({
        userId: sender!.id,
        action: 'p2p_transfer_sent',
        entityType: 'p2p_transfer',
        entityId: transfer.id,
        newData: { receiverEmail, amount, netAmount }
      });

      res.json({ message: 'Transfer completed successfully', transfer });
    } catch (error) {
      console.error('P2P transfer error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/p2p/history', async (req, res) => {
    try {
      const transfers = await storage.getP2pTransfers(req.user.userId);
      res.json(transfers);
    } catch (error) {
      console.error('P2P history error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/p2p/transaction-token', async (req, res) => {
    try {
      const token = generateTransactionToken();
      res.json({ token });
    } catch (error) {
      console.error('Generate token error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Loan routes
  app.post('/api/v1/loans/apply', validateRequest(insertLoanSchema), async (req, res) => {
    try {
      const { amount, termMonths } = req.body;
      const user = await storage.getUser(req.user.userId);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Check loan term restrictions
      const successfulLoans = await storage.getSuccessfulLoanCount(req.user.userId);
      if (termMonths === 12 && successfulLoans < 2) {
        return res.status(400).json({ message: '12-month loans require 2 successful repayments' });
      }

      const loan = await storage.createLoan({
        userId: req.user.userId,
        amount: amount,
        termMonths,
        interestRate: '7.00'
      });

      // Notify admins
      wss.clients.forEach(client => {
        if (client.readyState === 1) {
          client.send(JSON.stringify({
            type: 'new_loan_application',
            data: loan
          }));
        }
      });

      res.json({ message: 'Loan application submitted', loan });
    } catch (error) {
      console.error('Loan application error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/loans', async (req, res) => {
    try {
      const loans = await storage.getLoans(req.user.userId);
      res.json(loans);
    } catch (error) {
      console.error('Get loans error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/loans/active', async (req, res) => {
    try {
      const loans = await storage.getActiveLoansByUser(req.user.userId);
      res.json(loans);
    } catch (error) {
      console.error('Get active loans error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/loans/:id/repay', async (req, res) => {
    try {
      const { id } = req.params;
      const user = await storage.getUser(req.user.userId);
      
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const loans = await storage.getLoans(req.user.userId);
      const loan = loans.find(l => l.id === id && l.status === 'active');
      
      if (!loan) {
        return res.status(404).json({ message: 'Active loan not found' });
      }

      // Check if user has sufficient ElseCoin balance (convert from INR)
      const repaymentAmount = parseFloat(loan.totalRepayment);
      const elsecoinPrice = 847.32; // TODO: Get from real API
      const requiredElsecoin = repaymentAmount / elsecoinPrice;
      
      if (parseFloat(user.elsecoinBalance) < requiredElsecoin) {
        return res.status(400).json({ message: 'Insufficient ElseCoin balance' });
      }

      // Process repayment
      await storage.updateUserBalance(
        user.id,
        (parseFloat(user.elsecoinBalance) - requiredElsecoin).toString(),
        undefined
      );

      await storage.updateLoanStatus(id, 'repaid');

      // Audit log
      await storage.createAuditLog({
        userId: user.id,
        action: 'loan_repaid',
        entityType: 'loan',
        entityId: id,
        newData: { amount: loan.totalRepayment, elsecoinUsed: requiredElsecoin }
      });

      res.json({ message: 'Loan repaid successfully' });
    } catch (error) {
      console.error('Loan repayment error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // KYC routes
  app.post('/api/v1/kyc/submit', validateRequest(insertKycSubmissionSchema), async (req, res) => {
    try {
      const kyc = await storage.createKycSubmission({
        ...req.body,
        userId: req.user.userId
      });

      // Update user KYC status to pending
      await storage.updateUser(req.user.userId, { kycStatus: 'pending' });

      res.json({ message: 'KYC submitted successfully', kyc });
    } catch (error) {
      console.error('KYC submission error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/kyc/status', async (req, res) => {
    try {
      const kyc = await storage.getKycSubmission(req.user.userId);
      res.json(kyc);
    } catch (error) {
      console.error('KYC status error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Coupon routes
  app.post('/api/v1/coupons/redeem', validateRequest(z.object({
    code: z.string()
  })), async (req, res) => {
    try {
      const { code } = req.body;
      const coupon = await storage.getCouponByCode(code);
      
      if (!coupon) {
        return res.status(404).json({ message: 'Invalid coupon code' });
      }

      if (coupon.expiresAt && new Date() > coupon.expiresAt) {
        return res.status(400).json({ message: 'Coupon has expired' });
      }

      if (coupon.usesLeft !== null && coupon.usesLeft <= 0) {
        return res.status(400).json({ message: 'Coupon has no uses left' });
      }

      // Redeem coupon
      await storage.redeemCoupon(coupon.id, req.user.userId, coupon.value);
      
      // Update user balance
      const user = await storage.getUser(req.user.userId);
      await storage.updateUserBalance(
        req.user.userId,
        (parseFloat(user!.elsecoinBalance) + parseFloat(coupon.value)).toString(),
        undefined
      );

      // Update coupon uses
      if (coupon.usesLeft !== null) {
        await storage.updateCoupon(coupon.id, { usesLeft: coupon.usesLeft - 1 });
      }

      res.json({ message: 'Coupon redeemed successfully', value: coupon.value });
    } catch (error) {
      console.error('Coupon redeem error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  // Admin routes - require admin role
  app.use('/api/v1/admin/*', requireAdmin);

  app.get('/api/v1/admin/loans/queue', async (req, res) => {
    try {
      const loans = await storage.getPendingLoans();
      res.json(loans);
    } catch (error) {
      console.error('Admin loans queue error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/admin/loans/:id/approve', async (req, res) => {
    try {
      const { id } = req.params;
      const loan = await storage.updateLoanStatus(id, 'approved', req.user.userId);
      
      // Credit user account
      const user = await storage.getUser(loan.userId);
      if (user) {
        await storage.updateUserBalance(
          loan.userId,
          undefined,
          (parseFloat(user.inrBalance) + parseFloat(loan.amount)).toString()
        );
      }

      // Audit log
      await storage.createAuditLog({
        userId: req.user.userId,
        action: 'loan_approved',
        entityType: 'loan',
        entityId: id,
        newData: { amount: loan.amount, approvedBy: req.user.userId }
      });

      res.json({ message: 'Loan approved successfully', loan });
    } catch (error) {
      console.error('Loan approval error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/admin/loans/:id/reject', async (req, res) => {
    try {
      const { id } = req.params;
      const loan = await storage.updateLoanStatus(id, 'rejected', req.user.userId);

      // Audit log
      await storage.createAuditLog({
        userId: req.user.userId,
        action: 'loan_rejected',
        entityType: 'loan',
        entityId: id,
        newData: { rejectedBy: req.user.userId }
      });

      res.json({ message: 'Loan rejected successfully', loan });
    } catch (error) {
      console.error('Loan rejection error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/admin/kyc/pending', async (req, res) => {
    try {
      const submissions = await storage.getPendingKycSubmissions();
      res.json(submissions);
    } catch (error) {
      console.error('Admin KYC pending error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/admin/kyc/:id/approve', async (req, res) => {
    try {
      const { id } = req.params;
      const { notes } = req.body;
      
      const kyc = await storage.updateKycStatus(id, 'approved', req.user.userId, notes);
      
      // Update user KYC status
      await storage.updateUser(kyc.userId, { kycStatus: 'approved' });

      // Audit log
      await storage.createAuditLog({
        userId: req.user.userId,
        action: 'kyc_approved',
        entityType: 'kyc_submission',
        entityId: id,
        newData: { approvedBy: req.user.userId, notes }
      });

      res.json({ message: 'KYC approved successfully', kyc });
    } catch (error) {
      console.error('KYC approval error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/admin/kyc/:id/reject', async (req, res) => {
    try {
      const { id } = req.params;
      const { notes } = req.body;
      
      const kyc = await storage.updateKycStatus(id, 'rejected', req.user.userId, notes);
      
      // Update user KYC status
      await storage.updateUser(kyc.userId, { kycStatus: 'rejected' });

      // Audit log
      await storage.createAuditLog({
        userId: req.user.userId,
        action: 'kyc_rejected',
        entityType: 'kyc_submission',
        entityId: id,
        newData: { rejectedBy: req.user.userId, notes }
      });

      res.json({ message: 'KYC rejected successfully', kyc });
    } catch (error) {
      console.error('KYC rejection error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/admin/coupons/generate', validateRequest(insertCouponSchema), async (req, res) => {
    try {
      const { type, value, usesLeft, expiresAt } = req.body;
      
      // Generate unique coupon code
      const code = `ELSE${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      
      const coupon = await storage.createCoupon({
        code,
        type,
        value,
        usesLeft,
        expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        createdBy: req.user.userId
      });

      // Audit log
      await storage.createAuditLog({
        userId: req.user.userId,
        action: 'coupon_generated',
        entityType: 'coupon',
        entityId: coupon.id,
        newData: { code, type, value, usesLeft }
      });

      res.json({ message: 'Coupon generated successfully', coupon });
    } catch (error) {
      console.error('Coupon generation error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/admin/coupons', async (req, res) => {
    try {
      const coupons = await storage.getCoupons();
      res.json(coupons);
    } catch (error) {
      console.error('Admin coupons error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/v1/admin/transactions', async (req, res) => {
    try {
      const transactions = await storage.getPendingTransactions();
      res.json(transactions);
    } catch (error) {
      console.error('Admin transactions error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/admin/transactions/:id/approve', async (req, res) => {
    try {
      const { id } = req.params;
      const transaction = await storage.updateTransactionStatus(id, 'approved', req.user.userId);

      // If it's a deposit, credit user account
      if (transaction.type === 'deposit') {
        const user = await storage.getUser(transaction.userId);
        if (user) {
          await storage.updateUserBalance(
            transaction.userId,
            undefined,
            (parseFloat(user.inrBalance) + parseFloat(transaction.amount)).toString()
          );
        }
      }

      // Audit log
      await storage.createAuditLog({
        userId: req.user.userId,
        action: 'transaction_approved',
        entityType: 'transaction',
        entityId: id,
        newData: { approvedBy: req.user.userId, type: transaction.type }
      });

      res.json({ message: 'Transaction approved successfully', transaction });
    } catch (error) {
      console.error('Transaction approval error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/v1/admin/transactions/:id/reject', async (req, res) => {
    try {
      const { id } = req.params;
      const transaction = await storage.updateTransactionStatus(id, 'rejected', req.user.userId);

      // Audit log
      await storage.createAuditLog({
        userId: req.user.userId,
        action: 'transaction_rejected',
        entityType: 'transaction',
        entityId: id,
        newData: { rejectedBy: req.user.userId, type: transaction.type }
      });

      res.json({ message: 'Transaction rejected successfully', transaction });
    } catch (error) {
      console.error('Transaction rejection error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  return httpServer;
}
