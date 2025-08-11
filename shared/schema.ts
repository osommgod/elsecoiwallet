import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, pgEnum, uuid, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const kycStatusEnum = pgEnum('kyc_status', ['pending', 'approved', 'rejected']);
export const transactionStatusEnum = pgEnum('transaction_status', ['pending', 'approved', 'rejected', 'completed']);
export const transactionTypeEnum = pgEnum('transaction_type', ['deposit', 'withdraw', 'p2p', 'loan', 'coupon', 'repayment']);
export const loanStatusEnum = pgEnum('loan_status', ['pending', 'approved', 'active', 'repaid', 'defaulted', 'rejected']);
export const accountTypeEnum = pgEnum('account_type', ['bank', 'usdt', 'upi']);
export const userRoleEnum = pgEnum('user_role', ['user', 'admin']);

// Users table
export const users = pgTable("users", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name"),
  role: userRoleEnum("role").default('user').notNull(),
  kycStatus: kycStatusEnum("kyc_status").default('pending').notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  elsecoinBalance: decimal("elsecoin_balance", { precision: 20, scale: 8 }).default('0').notNull(),
  inrBalance: decimal("inr_balance", { precision: 15, scale: 2 }).default('0').notNull(),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// KYC submissions
export const kycSubmissions = pgTable("kyc_submissions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  fullName: text("full_name").notNull(),
  panNumber: text("pan_number").notNull(),
  aadhaarNumber: text("aadhaar_number").notNull(),
  address: text("address").notNull(),
  status: kycStatusEnum("status").default('pending').notNull(),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: uuid("reviewed_by").references(() => users.id),
  notes: text("notes"),
});

// User accounts (bank, USDT, UPI)
export const userAccounts = pgTable("user_accounts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  type: accountTypeEnum("type").notNull(),
  accountData: jsonb("account_data").notNull(), // Store bank details, USDT address, UPI ID etc
  isVerified: boolean("is_verified").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Transactions
export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  type: transactionTypeEnum("type").notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  currency: text("currency").notNull(), // INR, USDT, etc
  status: transactionStatusEnum("status").default('pending').notNull(),
  txHash: text("tx_hash"), // For crypto transactions
  accountId: uuid("account_id").references(() => userAccounts.id),
  metadata: jsonb("metadata"), // Additional transaction data
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at"),
  processedBy: uuid("processed_by").references(() => users.id),
});

// P2P transfers
export const p2pTransfers = pgTable("p2p_transfers", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  senderId: uuid("sender_id").references(() => users.id).notNull(),
  receiverId: uuid("receiver_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  feeAmount: decimal("fee_amount", { precision: 15, scale: 2 }).notNull(),
  netAmount: decimal("net_amount", { precision: 15, scale: 2 }).notNull(),
  status: transactionStatusEnum("status").default('pending').notNull(),
  transactionToken: text("transaction_token"), // One-time token
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

// Loans
export const loans = pgTable("loans", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  termMonths: integer("term_months").notNull(),
  interestRate: decimal("interest_rate", { precision: 5, scale: 2 }).default('7.00').notNull(),
  totalRepayment: decimal("total_repayment", { precision: 15, scale: 2 }).notNull(),
  status: loanStatusEnum("status").default('pending').notNull(),
  appliedAt: timestamp("applied_at").defaultNow().notNull(),
  approvedAt: timestamp("approved_at"),
  approvedBy: uuid("approved_by").references(() => users.id),
  dueDate: timestamp("due_date"),
  repaidAt: timestamp("repaid_at"),
  collateralDetained: boolean("collateral_detained").default(false).notNull(),
});

// Coupons
export const coupons = pgTable("coupons", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").unique().notNull(),
  type: text("type").notNull(), // single-use, multi-use
  value: decimal("value", { precision: 15, scale: 2 }).notNull(),
  usesLeft: integer("uses_left"),
  expiresAt: timestamp("expires_at"),
  createdBy: uuid("created_by").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

// Coupon redemptions
export const couponRedemptions = pgTable("coupon_redemptions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  couponId: uuid("coupon_id").references(() => coupons.id).notNull(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  redeemedAt: timestamp("redeemed_at").defaultNow().notNull(),
});

// Audit logs
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: uuid("user_id").references(() => users.id),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  oldData: jsonb("old_data"),
  newData: jsonb("new_data"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  kycSubmissions: many(kycSubmissions),
  accounts: many(userAccounts),
  transactions: many(transactions),
  sentP2P: many(p2pTransfers, { relationName: "sender" }),
  receivedP2P: many(p2pTransfers, { relationName: "receiver" }),
  loans: many(loans),
  couponRedemptions: many(couponRedemptions),
  auditLogs: many(auditLogs),
}));

export const kycSubmissionsRelations = relations(kycSubmissions, ({ one }) => ({
  user: one(users, { fields: [kycSubmissions.userId], references: [users.id] }),
  reviewer: one(users, { fields: [kycSubmissions.reviewedBy], references: [users.id] }),
}));

export const userAccountsRelations = relations(userAccounts, ({ one, many }) => ({
  user: one(users, { fields: [userAccounts.userId], references: [users.id] }),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, { fields: [transactions.userId], references: [users.id] }),
  account: one(userAccounts, { fields: [transactions.accountId], references: [userAccounts.id] }),
  processor: one(users, { fields: [transactions.processedBy], references: [users.id] }),
}));

export const p2pTransfersRelations = relations(p2pTransfers, ({ one }) => ({
  sender: one(users, { fields: [p2pTransfers.senderId], references: [users.id], relationName: "sender" }),
  receiver: one(users, { fields: [p2pTransfers.receiverId], references: [users.id], relationName: "receiver" }),
}));

export const loansRelations = relations(loans, ({ one }) => ({
  user: one(users, { fields: [loans.userId], references: [users.id] }),
  approver: one(users, { fields: [loans.approvedBy], references: [users.id] }),
}));

export const couponsRelations = relations(coupons, ({ one, many }) => ({
  creator: one(users, { fields: [coupons.createdBy], references: [users.id] }),
  redemptions: many(couponRedemptions),
}));

export const couponRedemptionsRelations = relations(couponRedemptions, ({ one }) => ({
  coupon: one(coupons, { fields: [couponRedemptions.couponId], references: [coupons.id] }),
  user: one(users, { fields: [couponRedemptions.userId], references: [users.id] }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, { fields: [auditLogs.userId], references: [users.id] }),
}));

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true,
});

export const selectUserSchema = createSelectSchema(users);

export const insertKycSubmissionSchema = createInsertSchema(kycSubmissions).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
  reviewedBy: true,
  status: true,
});

export const insertUserAccountSchema = createInsertSchema(userAccounts).omit({
  id: true,
  createdAt: true,
  isVerified: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
  processedAt: true,
  processedBy: true,
  status: true,
});

export const insertP2pTransferSchema = createInsertSchema(p2pTransfers).omit({
  id: true,
  createdAt: true,
  completedAt: true,
  status: true,
  transactionToken: true,
});

export const insertLoanSchema = createInsertSchema(loans).omit({
  id: true,
  appliedAt: true,
  approvedAt: true,
  approvedBy: true,
  dueDate: true,
  repaidAt: true,
  status: true,
  totalRepayment: true,
  collateralDetained: true,
});

export const insertCouponSchema = createInsertSchema(coupons).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type KycSubmission = typeof kycSubmissions.$inferSelect;
export type InsertKycSubmission = z.infer<typeof insertKycSubmissionSchema>;
export type UserAccount = typeof userAccounts.$inferSelect;
export type InsertUserAccount = z.infer<typeof insertUserAccountSchema>;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type P2pTransfer = typeof p2pTransfers.$inferSelect;
export type InsertP2pTransfer = z.infer<typeof insertP2pTransferSchema>;
export type Loan = typeof loans.$inferSelect;
export type InsertLoan = z.infer<typeof insertLoanSchema>;
export type Coupon = typeof coupons.$inferSelect;
export type InsertCoupon = z.infer<typeof insertCouponSchema>;
export type CouponRedemption = typeof couponRedemptions.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
