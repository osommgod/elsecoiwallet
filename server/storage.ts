import { 
  users, kycSubmissions, userAccounts, transactions, p2pTransfers, 
  loans, coupons, couponRedemptions, auditLogs,
  type User, type InsertUser, type KycSubmission, type InsertKycSubmission,
  type UserAccount, type InsertUserAccount, type Transaction, type InsertTransaction,
  type P2pTransfer, type InsertP2pTransfer, type Loan, type InsertLoan,
  type Coupon, type InsertCoupon, type CouponRedemption, type AuditLog
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, count, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  updateUserBalance(id: string, elsecoin?: string, inr?: string): Promise<User>;

  // KYC
  createKycSubmission(kyc: InsertKycSubmission): Promise<KycSubmission>;
  getKycSubmission(userId: string): Promise<KycSubmission | undefined>;
  getPendingKycSubmissions(): Promise<KycSubmission[]>;
  updateKycStatus(id: string, status: 'approved' | 'rejected', reviewerId: string, notes?: string): Promise<KycSubmission>;

  // User Accounts
  createUserAccount(account: InsertUserAccount): Promise<UserAccount>;
  getUserAccounts(userId: string): Promise<UserAccount[]>;
  updateUserAccount(id: string, updates: Partial<UserAccount>): Promise<UserAccount>;
  deleteUserAccount(id: string): Promise<void>;

  // Transactions
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransactions(userId: string, type?: string, limit?: number): Promise<Transaction[]>;
  updateTransactionStatus(id: string, status: 'approved' | 'rejected' | 'completed', processedBy?: string): Promise<Transaction>;
  getPendingTransactions(): Promise<Transaction[]>;

  // P2P Transfers
  createP2pTransfer(transfer: InsertP2pTransfer): Promise<P2pTransfer>;
  getP2pTransfers(userId: string): Promise<P2pTransfer[]>;
  updateP2pTransfer(id: string, updates: Partial<P2pTransfer>): Promise<P2pTransfer>;

  // Loans
  createLoan(loan: InsertLoan): Promise<Loan>;
  getLoans(userId: string): Promise<Loan[]>;
  getPendingLoans(): Promise<Loan[]>;
  getActiveLoansByUser(userId: string): Promise<Loan[]>;
  updateLoanStatus(id: string, status: 'approved' | 'rejected' | 'repaid' | 'defaulted', approverId?: string): Promise<Loan>;
  getSuccessfulLoanCount(userId: string): Promise<number>;

  // Coupons
  createCoupon(coupon: InsertCoupon): Promise<Coupon>;
  getCoupons(): Promise<Coupon[]>;
  getCouponByCode(code: string): Promise<Coupon | undefined>;
  updateCoupon(id: string, updates: Partial<Coupon>): Promise<Coupon>;
  redeemCoupon(couponId: string, userId: string, amount: string): Promise<CouponRedemption>;

  // Audit Logs
  createAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>): Promise<AuditLog>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db.update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserBalance(id: string, elsecoin?: string, inr?: string): Promise<User> {
    const updates: any = { updatedAt: new Date() };
    if (elsecoin !== undefined) updates.elsecoinBalance = elsecoin;
    if (inr !== undefined) updates.inrBalance = inr;
    
    const [user] = await db.update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // KYC
  async createKycSubmission(kyc: InsertKycSubmission): Promise<KycSubmission> {
    const [submission] = await db.insert(kycSubmissions).values(kyc).returning();
    return submission;
  }

  async getKycSubmission(userId: string): Promise<KycSubmission | undefined> {
    const [submission] = await db.select().from(kycSubmissions)
      .where(eq(kycSubmissions.userId, userId))
      .orderBy(desc(kycSubmissions.submittedAt));
    return submission || undefined;
  }

  async getPendingKycSubmissions(): Promise<KycSubmission[]> {
    return await db.select().from(kycSubmissions)
      .where(eq(kycSubmissions.status, 'pending'))
      .orderBy(desc(kycSubmissions.submittedAt));
  }

  async updateKycStatus(id: string, status: 'approved' | 'rejected', reviewerId: string, notes?: string): Promise<KycSubmission> {
    const [submission] = await db.update(kycSubmissions)
      .set({
        status,
        reviewedBy: reviewerId,
        reviewedAt: new Date(),
        notes
      })
      .where(eq(kycSubmissions.id, id))
      .returning();
    return submission;
  }

  // User Accounts
  async createUserAccount(account: InsertUserAccount): Promise<UserAccount> {
    const [userAccount] = await db.insert(userAccounts).values(account).returning();
    return userAccount;
  }

  async getUserAccounts(userId: string): Promise<UserAccount[]> {
    return await db.select().from(userAccounts)
      .where(and(eq(userAccounts.userId, userId), eq(userAccounts.isActive, true)))
      .orderBy(desc(userAccounts.createdAt));
  }

  async updateUserAccount(id: string, updates: Partial<UserAccount>): Promise<UserAccount> {
    const [account] = await db.update(userAccounts)
      .set(updates)
      .where(eq(userAccounts.id, id))
      .returning();
    return account;
  }

  async deleteUserAccount(id: string): Promise<void> {
    await db.update(userAccounts)
      .set({ isActive: false })
      .where(eq(userAccounts.id, id));
  }

  // Transactions
  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [tx] = await db.insert(transactions).values(transaction).returning();
    return tx;
  }

  async getTransactions(userId: string, type?: string, limit = 50): Promise<Transaction[]> {
    let query = db.select().from(transactions).where(eq(transactions.userId, userId));
    
    if (type && type !== 'all') {
      query = query.where(eq(transactions.type, type as any));
    }
    
    return await query.orderBy(desc(transactions.createdAt)).limit(limit);
  }

  async updateTransactionStatus(id: string, status: 'approved' | 'rejected' | 'completed', processedBy?: string): Promise<Transaction> {
    const [transaction] = await db.update(transactions)
      .set({
        status,
        processedBy,
        processedAt: new Date()
      })
      .where(eq(transactions.id, id))
      .returning();
    return transaction;
  }

  async getPendingTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions)
      .where(eq(transactions.status, 'pending'))
      .orderBy(desc(transactions.createdAt));
  }

  // P2P Transfers
  async createP2pTransfer(transfer: InsertP2pTransfer): Promise<P2pTransfer> {
    const [p2p] = await db.insert(p2pTransfers).values(transfer).returning();
    return p2p;
  }

  async getP2pTransfers(userId: string): Promise<P2pTransfer[]> {
    return await db.select().from(p2pTransfers)
      .where(or(eq(p2pTransfers.senderId, userId), eq(p2pTransfers.receiverId, userId)))
      .orderBy(desc(p2pTransfers.createdAt));
  }

  async updateP2pTransfer(id: string, updates: Partial<P2pTransfer>): Promise<P2pTransfer> {
    const [transfer] = await db.update(p2pTransfers)
      .set(updates)
      .where(eq(p2pTransfers.id, id))
      .returning();
    return transfer;
  }

  // Loans
  async createLoan(loan: InsertLoan): Promise<Loan> {
    // Calculate total repayment with 7% annual interest
    const principal = parseFloat(loan.amount);
    const rate = parseFloat(loan.interestRate || '7.00') / 100;
    const timeInYears = loan.termMonths / 12;
    const totalRepayment = principal * (1 + (rate * timeInYears));
    
    const [loanRecord] = await db.insert(loans).values({
      ...loan,
      totalRepayment: totalRepayment.toFixed(2)
    }).returning();
    return loanRecord;
  }

  async getLoans(userId: string): Promise<Loan[]> {
    return await db.select().from(loans)
      .where(eq(loans.userId, userId))
      .orderBy(desc(loans.appliedAt));
  }

  async getPendingLoans(): Promise<Loan[]> {
    return await db.select().from(loans)
      .where(eq(loans.status, 'pending'))
      .orderBy(loans.appliedAt);
  }

  async getActiveLoansByUser(userId: string): Promise<Loan[]> {
    return await db.select().from(loans)
      .where(and(eq(loans.userId, userId), eq(loans.status, 'active')))
      .orderBy(loans.dueDate);
  }

  async updateLoanStatus(id: string, status: 'approved' | 'rejected' | 'repaid' | 'defaulted', approverId?: string): Promise<Loan> {
    const updates: any = { status };
    
    if (status === 'approved') {
      updates.approvedAt = new Date();
      updates.approvedBy = approverId;
      // Set due date based on term
      const [loan] = await db.select().from(loans).where(eq(loans.id, id));
      if (loan) {
        const dueDate = new Date();
        dueDate.setMonth(dueDate.getMonth() + loan.termMonths);
        updates.dueDate = dueDate;
      }
    } else if (status === 'repaid') {
      updates.repaidAt = new Date();
    }
    
    const [updatedLoan] = await db.update(loans)
      .set(updates)
      .where(eq(loans.id, id))
      .returning();
    return updatedLoan;
  }

  async getSuccessfulLoanCount(userId: string): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(loans)
      .where(and(eq(loans.userId, userId), eq(loans.status, 'repaid')));
    return result.count;
  }

  // Coupons
  async createCoupon(coupon: InsertCoupon): Promise<Coupon> {
    const [createdCoupon] = await db.insert(coupons).values(coupon).returning();
    return createdCoupon;
  }

  async getCoupons(): Promise<Coupon[]> {
    return await db.select().from(coupons)
      .orderBy(desc(coupons.createdAt));
  }

  async getCouponByCode(code: string): Promise<Coupon | undefined> {
    const [coupon] = await db.select().from(coupons)
      .where(and(eq(coupons.code, code), eq(coupons.isActive, true)));
    return coupon || undefined;
  }

  async updateCoupon(id: string, updates: Partial<Coupon>): Promise<Coupon> {
    const [coupon] = await db.update(coupons)
      .set(updates)
      .where(eq(coupons.id, id))
      .returning();
    return coupon;
  }

  async redeemCoupon(couponId: string, userId: string, amount: string): Promise<CouponRedemption> {
    const [redemption] = await db.insert(couponRedemptions).values({
      couponId,
      userId,
      amount
    }).returning();
    return redemption;
  }

  // Audit Logs
  async createAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>): Promise<AuditLog> {
    const [auditLog] = await db.insert(auditLogs).values(log).returning();
    return auditLog;
  }
}

export const storage = new DatabaseStorage();
