# Overview

ElseCoin Wallet is a production-ready cryptocurrency wallet and lending platform built as a full-stack application. The platform enables users to manage digital wallets, perform peer-to-peer transfers, apply for loans, complete KYC verification, and manage various account types. It includes comprehensive admin functionality for loan approvals, KYC verification, and platform management with real-time updates via WebSocket connections.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client-side application is built with React 18 and TypeScript, using Vite for fast development and hot module replacement. The UI follows a modern component-based architecture with:

- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management and caching
- **UI Components**: Radix UI primitives for accessibility with custom styling via TailwindCSS
- **Real-time Updates**: WebSocket integration for live price feeds and notifications
- **Form Handling**: React Hook Form with Zod schema validation

The architecture separates concerns with dedicated pages, reusable components, custom hooks, and utility functions. Authentication state is managed globally with automatic token refresh and route protection.

### Backend Architecture
The server is built with Node.js and Express.js following RESTful API principles:

- **Database Layer**: Drizzle ORM with PostgreSQL for type-safe database operations
- **Authentication**: JWT-based authentication with refresh tokens and secure cookie storage
- **Security**: Multi-layered security with bcrypt password hashing, HMAC request validation, rate limiting, and IP whitelisting for admin endpoints
- **Real-time Communication**: WebSocket server for live updates and notifications
- **Data Storage**: Structured storage layer with interfaces for users, transactions, loans, KYC submissions, and audit logs

### Security Implementation
The platform implements enterprise-grade security measures:

- **Password Security**: Bcrypt hashing with configurable strength
- **Request Validation**: HMAC signatures for critical financial operations
- **Rate Limiting**: Configurable limits for general and sensitive endpoints
- **Admin Protection**: IP whitelisting and role-based access control
- **Audit Logging**: Comprehensive activity tracking for compliance
- **CSRF Protection**: Cross-site request forgery prevention

### Database Schema Design
The PostgreSQL database uses a relational design with:

- **User Management**: Core user profiles with role-based permissions and KYC status tracking
- **Financial Operations**: Separate tables for transactions, P2P transfers, loans, and account management
- **Audit Trail**: Complete logging of administrative actions and system events
- **Account Types**: Support for multiple account types (bank, USDT wallets, UPI)

## External Dependencies

### Database Infrastructure
- **PostgreSQL**: Primary database with Neon serverless hosting
- **Drizzle ORM**: Type-safe database operations and migrations

### Authentication & Security
- **JSON Web Tokens (JWT)**: Secure authentication with refresh token rotation
- **bcryptjs**: Password hashing and verification
- **Express Rate Limit**: API protection against abuse

### UI Framework & Styling
- **Radix UI**: Accessible component primitives for complex UI elements
- **TailwindCSS**: Utility-first CSS framework with custom design tokens
- **Lucide React**: Modern icon library for consistent iconography

### Development & Build Tools
- **Vite**: Fast development server and optimized production builds
- **TypeScript**: Type safety across the entire codebase
- **ESBuild**: Fast bundling for server-side code

### Email Services
- **Nodemailer**: Email delivery for password resets and KYC notifications
- **SMTP Configuration**: Configurable email providers (Gmail, custom SMTP)

### Real-time Communication
- **WebSocket (ws)**: Native WebSocket implementation for real-time updates
- **Custom WebSocket Service**: Handles price updates and system notifications