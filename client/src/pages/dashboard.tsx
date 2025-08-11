import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import DepositVerifyModal from "@/components/modals/deposit-verify";
import WithdrawConfirmModal from "@/components/modals/withdraw-confirm";
import P2PConfirmModal from "@/components/modals/p2p-confirm";
import LoanApplyModal from "@/components/modals/loan-apply";

interface Transaction {
  id: string;
  type: string;
  amount: string;
  status: string;
  createdAt: string;
  metadata?: any;
}

interface Loan {
  id: string;
  amount: string;
  termMonths: number;
  totalRepayment: string;
  status: string;
  dueDate?: string;
}

interface UserAccount {
  id: string;
  type: string;
  accountData: any;
  isVerified: boolean;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [transactionFilter, setTransactionFilter] = useState("all");
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showP2PModal, setShowP2PModal] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<Transaction[]>({
    queryKey: ['/api/v1/transactions', { filter: transactionFilter, limit: 10 }],
    queryFn: () => apiGet(`/api/v1/transactions?filter=${transactionFilter}&limit=10`),
  });

  const { data: activeLoans = [], isLoading: loansLoading } = useQuery<Loan[]>({
    queryKey: ['/api/v1/loans/active'],
    queryFn: () => apiGet('/api/v1/loans/active'),
  });

  const { data: userAccounts = [], isLoading: accountsLoading } = useQuery<UserAccount[]>({
    queryKey: ['/api/v1/accounts'],
    queryFn: () => apiGet('/api/v1/accounts'),
  });

  const { data: p2pVolume = { total: '0', count: 0 }, isLoading: p2pLoading } = useQuery({
    queryKey: ['/api/v1/p2p/history'],
    queryFn: async () => {
      const transfers = await apiGet<any[]>('/api/v1/p2p/history');
      const last30Days = transfers.filter(t => {
        const transferDate = new Date(t.createdAt);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return transferDate >= thirtyDaysAgo;
      });
      const total = last30Days.reduce((sum, t) => sum + parseFloat(t.amount), 0);
      return { total: total.toFixed(2), count: last30Days.length };
    },
  });

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'deposit': return 'fas fa-arrow-down text-green-500';
      case 'withdraw': return 'fas fa-arrow-up text-red-500';
      case 'p2p': return 'fas fa-paper-plane text-purple-400';
      case 'loan': return 'fas fa-hand-holding-usd text-blue-500';
      case 'coupon': return 'fas fa-ticket-alt text-yellow-500';
      default: return 'fas fa-exchange-alt text-slate-400';
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "px-2 py-1 text-xs rounded-full";
    switch (status) {
      case 'pending':
        return `${baseClasses} bg-yellow-500/20 text-yellow-500`;
      case 'approved':
      case 'completed':
        return `${baseClasses} bg-green-500/20 text-green-500`;
      case 'rejected':
        return `${baseClasses} bg-red-500/20 text-red-500`;
      default:
        return `${baseClasses} bg-slate-500/20 text-slate-400`;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffInDays = Math.floor((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffInDays;
  };

  return (
    <div className="space-y-6">
      {/* Wallet Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {/* ElseCoin Balance */}
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 border-0 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-coins text-xl"></i>
              </div>
              <i className="fas fa-arrow-up text-green-400"></i>
            </div>
            <div>
              <p className="text-sm opacity-90">ElseCoin Balance</p>
              <p className="text-2xl font-bold">{parseFloat(user?.elsecoinBalance || '0').toFixed(2)}</p>
              <p className="text-sm opacity-75">≈ ₹{(parseFloat(user?.elsecoinBalance || '0') * 847.32).toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>

        {/* INR Balance */}
        <Card className="bg-gradient-to-br from-green-500 to-green-600 border-0 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-rupee-sign text-xl"></i>
              </div>
              <i className="fas fa-arrow-up text-yellow-400"></i>
            </div>
            <div>
              <p className="text-sm opacity-90">INR Balance</p>
              <p className="text-2xl font-bold">₹{parseFloat(user?.inrBalance || '0').toFixed(2)}</p>
              <p className="text-sm opacity-75">Available for loans</p>
            </div>
          </CardContent>
        </Card>

        {/* Active Loans */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-hand-holding-usd text-yellow-500 text-xl"></i>
              </div>
              <i className="fas fa-exclamation-triangle text-yellow-500"></i>
            </div>
            <div>
              <p className="text-sm text-slate-400">Active Loans</p>
              <p className="text-2xl font-bold text-white">{activeLoans.length}</p>
              <p className="text-sm text-slate-500">
                ₹{activeLoans.reduce((sum, loan) => sum + parseFloat(loan.amount), 0).toFixed(2)} total
              </p>
            </div>
          </CardContent>
        </Card>

        {/* P2P Volume */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-exchange-alt text-purple-400 text-xl"></i>
              </div>
              <i className="fas fa-arrow-up text-purple-400"></i>
            </div>
            <div>
              <p className="text-sm text-slate-400">P2P Volume (30d)</p>
              <p className="text-2xl font-bold text-white">₹{p2pVolume.total}</p>
              <p className="text-sm text-slate-500">{p2pVolume.count} transactions</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button
              onClick={() => setShowDepositModal(true)}
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-plus text-blue-500"></i>
              </div>
              <span className="text-sm font-medium">Deposit</span>
            </Button>
            
            <Button
              onClick={() => setShowWithdrawModal(true)}
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-minus text-green-500"></i>
              </div>
              <span className="text-sm font-medium">Withdraw</span>
            </Button>
            
            <Button
              onClick={() => setShowP2PModal(true)}
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-paper-plane text-purple-400"></i>
              </div>
              <span className="text-sm font-medium">Send P2P</span>
            </Button>
            
            <Button
              onClick={() => setShowLoanModal(true)}
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-yellow-500/10 hover:bg-yellow-500/20 border border-yellow-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-hand-holding-usd text-yellow-500"></i>
              </div>
              <span className="text-sm font-medium">Apply Loan</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-white">Recent Transactions</CardTitle>
                <div className="flex items-center space-x-2">
                  <Select value={transactionFilter} onValueChange={setTransactionFilter}>
                    <SelectTrigger className="bg-slate-700 border-slate-600 text-white w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="deposit">Deposit</SelectItem>
                      <SelectItem value="withdraw">Withdraw</SelectItem>
                      <SelectItem value="p2p">P2P</SelectItem>
                      <SelectItem value="loan">Loan</SelectItem>
                      <SelectItem value="coupon">Coupon</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="link" className="text-blue-400 hover:text-blue-300 text-sm">
                    View All
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {transactionsLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center space-x-4 p-4 bg-slate-850 rounded-lg">
                      <div className="w-10 h-10 bg-slate-700 rounded-lg"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                        <div className="h-3 bg-slate-700 rounded w-1/2"></div>
                      </div>
                      <div className="h-4 bg-slate-700 rounded w-20"></div>
                    </div>
                  ))}
                </div>
              ) : transactions.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-history text-4xl text-slate-500 mb-4"></i>
                  <p className="text-slate-400">No transactions found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {transactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-slate-850 rounded-lg hover:bg-slate-700/50 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
                          <i className={getTransactionIcon(transaction.type)}></i>
                        </div>
                        <div>
                          <p className="font-medium text-white capitalize">{transaction.type}</p>
                          <p className="text-sm text-slate-400">
                            {transaction.metadata?.txHash ? `TX: ${transaction.metadata.txHash.slice(0, 10)}...` : 'Internal transfer'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-white">
                          {transaction.type === 'withdraw' ? '-' : '+'}₹{parseFloat(transaction.amount).toFixed(2)}
                        </p>
                        <div className="flex items-center space-x-2">
                          <span className={getStatusBadge(transaction.status)}>{transaction.status}</span>
                          <span className="text-xs text-slate-400">{formatTimeAgo(transaction.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Active Loans Card */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-white">Active Loans</CardTitle>
                <Button variant="link" className="text-blue-400 text-sm hover:underline">
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loansLoading ? (
                <div className="space-y-4">
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className="animate-pulse p-4 bg-slate-850 rounded-lg">
                      <div className="space-y-2">
                        <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                        <div className="h-3 bg-slate-700 rounded w-1/2"></div>
                        <div className="h-8 bg-slate-700 rounded mt-3"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : activeLoans.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-hand-holding-usd text-4xl text-slate-500 mb-4"></i>
                  <p className="text-slate-400">No active loans</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeLoans.map((loan) => {
                    const daysUntilDue = loan.dueDate ? getDaysUntilDue(loan.dueDate) : null;
                    return (
                      <div key={loan.id} className="p-4 bg-slate-850 rounded-lg">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <p className="font-medium text-white">₹{parseFloat(loan.amount).toFixed(2)}</p>
                            <p className="text-sm text-slate-400">{loan.termMonths} months • 7% p.a.</p>
                          </div>
                          {daysUntilDue !== null && (
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              daysUntilDue <= 15 ? 'bg-yellow-500/20 text-yellow-500' : 'bg-green-500/20 text-green-500'
                            }`}>
                              Due: {daysUntilDue} days
                            </span>
                          )}
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-slate-400">Total Repayment:</span>
                            <span className="text-white font-medium">₹{parseFloat(loan.totalRepayment).toFixed(2)}</span>
                          </div>
                          <Button 
                            className="w-full bg-blue-500 hover:bg-blue-600 text-white"
                            size="sm"
                          >
                            Repay Now
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Linked Accounts */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-white">Linked Accounts</CardTitle>
                <Button variant="link" className="text-blue-400 text-sm hover:underline">
                  Add Account
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {accountsLoading ? (
                <div className="space-y-3">
                  {[...Array(2)].map((_, i) => (
                    <div key={i} className="animate-pulse flex items-center space-x-3 p-3 bg-slate-850 rounded-lg">
                      <div className="w-8 h-8 bg-slate-700 rounded-lg"></div>
                      <div className="flex-1 space-y-1">
                        <div className="h-3 bg-slate-700 rounded w-1/2"></div>
                        <div className="h-2 bg-slate-700 rounded w-1/3"></div>
                      </div>
                      <div className="w-16 h-4 bg-slate-700 rounded"></div>
                    </div>
                  ))}
                </div>
              ) : userAccounts.length === 0 ? (
                <div className="text-center py-8">
                  <i className="fas fa-plus-circle text-4xl text-slate-500 mb-4"></i>
                  <p className="text-slate-400">No accounts linked</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {userAccounts.slice(0, 3).map((account) => (
                    <div key={account.id} className="flex items-center justify-between p-3 bg-slate-850 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                          <i className={`fas ${
                            account.type === 'bank' ? 'fa-university' :
                            account.type === 'usdt' ? 'fa-wallet' : 'fa-mobile-alt'
                          } text-blue-500 text-sm`}></i>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white">
                            {account.type === 'bank' ? account.accountData.bankName :
                             account.type === 'usdt' ? `USDT (${account.accountData.network})` :
                             'UPI'}
                          </p>
                          <p className="text-xs text-slate-400">
                            {account.type === 'bank' ? `***${account.accountData.accountNumber?.slice(-4)}` :
                             account.type === 'usdt' ? `${account.accountData.address?.slice(0, 6)}...${account.accountData.address?.slice(-4)}` :
                             account.accountData.upiId}
                          </p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        account.isVerified ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'
                      }`}>
                        {account.isVerified ? 'Verified' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Modals */}
      <DepositVerifyModal open={showDepositModal} onOpenChange={setShowDepositModal} />
      <WithdrawConfirmModal open={showWithdrawModal} onOpenChange={setShowWithdrawModal} />
      <P2PConfirmModal open={showP2PModal} onOpenChange={setShowP2PModal} />
      <LoanApplyModal open={showLoanModal} onOpenChange={setShowLoanModal} />
    </div>
  );
}
