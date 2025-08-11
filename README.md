# ElseCoin Wallet - Complete Crypto Wallet & Lending Platform

A production-ready cryptocurrency wallet and lending platform built with React.js, NestJS, and PostgreSQL. Features include P2P transfers, loan management, KYC verification, admin panel, and comprehensive security measures.

## 🚀 Features

### User Features
- **Wallet Management**: ElseCoin and INR balance tracking
- **P2P Transfers**: Secure peer-to-peer transfers with 5% platform fee
- **Loan System**: Apply for loans with 7% annual interest (3, 6, or 12-month terms)
- **KYC Verification**: Complete identity verification system
- **Account Management**: Link bank accounts, USDT wallets, and UPI IDs
- **Transaction History**: Comprehensive transaction tracking with filters
- **Deposit/Withdrawal**: Crypto deposit verification and withdrawal requests
- **Coupon System**: Redeem promotional coupon codes

### Admin Features
- **Loan Queue Management**: Review and approve/reject loan applications
- **KYC Approvals**: Verify user identity documents
- **Transaction Management**: Approve deposits and withdrawals
- **Coupon Generation**: Create and manage promotional coupons
- **User Management**: Monitor user activities and statuses
- **Audit Logging**: Complete activity tracking for compliance

### Security Features
- **JWT Authentication**: Secure token-based authentication with refresh tokens
- **HMAC Validation**: Request signature validation for critical operations
- **Rate Limiting**: Protection against abuse and DDoS attacks
- **IP Whitelisting**: Admin access restriction by IP address
- **Password Security**: Bcrypt hashing with strength validation
- **CSRF Protection**: Cross-site request forgery protection
- **Audit Trails**: Comprehensive logging of all administrative actions

## 🛠 Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **TailwindCSS** for styling
- **Wouter** for routing
- **TanStack Query** for state management
- **Radix UI** for accessible components
- **Lucide React** for icons

### Backend
- **Node.js** with Express.js
- **TypeScript** for type safety
- **PostgreSQL** with Drizzle ORM
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Nodemailer** for email services
- **WebSocket** for real-time updates
- **Class Validator** for input validation

## 📋 Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Redis (optional, for caching)
- SMTP server for email notifications

## 🔧 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd elsecoin-wallet
