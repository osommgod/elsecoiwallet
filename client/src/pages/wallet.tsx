import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DepositVerifyModal from "@/components/modals/deposit-verify";
import WithdrawConfirmModal from "@/components/modals/withdraw-confirm";

interface Transaction {
  id: string;
  type: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: string;
  metadata?: any;
}

export default function Wallet() {
  const { user } = useAuth();
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);

  const { data: walletTransactions = [], isLoading } = useQuery<Transaction[]>({
    queryKey: ['/api/v1/transactions', { filter: 'deposit,withdraw' }],
    queryFn: () => apiGet('/api/v1/transactions?filter=deposit,withdraw&limit=50'),
  });

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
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

  const elsecoinPrice = 847.32; // TODO: Get from real-time API
  const totalPortfolioValue = (parseFloat(user?.elsecoinBalance || '0') * elsecoinPrice) + parseFloat(user?.inrBalance || '0');

  return (
    <div className="space-y-6">
      {/* Wallet Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Portfolio Value */}
        <Card className="bg-gradient-to-br from-blue-500 to-purple-600 border-0 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-chart-pie text-xl"></i>
              </div>
              <i className="fas fa-arrow-up text-green-400"></i>
            </div>
            <div>
              <p className="text-sm opacity-90">Total Portfolio Value</p>
              <p className="text-2xl font-bold">₹{totalPortfolioValue.toFixed(2)}</p>
              <p className="text-sm opacity-75">All assets combined</p>
            </div>
          </CardContent>
        </Card>

        {/* ElseCoin Holdings */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-coins text-blue-500 text-xl"></i>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">₹{elsecoinPrice}</p>
                <p className="text-xs text-green-500">+2.4%</p>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">ElseCoin Balance</p>
              <p className="text-2xl font-bold text-white">{parseFloat(user?.elsecoinBalance || '0').toFixed(8)}</p>
              <p className="text-sm text-slate-500">≈ ₹{(parseFloat(user?.elsecoinBalance || '0') * elsecoinPrice).toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>

        {/* INR Holdings */}
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-rupee-sign text-green-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">INR Balance</p>
              <p className="text-2xl font-bold text-white">₹{parseFloat(user?.inrBalance || '0').toFixed(2)}</p>
              <p className="text-sm text-slate-500">Available for trading</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Wallet Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button
              onClick={() => setShowDepositModal(true)}
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-green-500/10 hover:bg-green-500/20 border border-green-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-plus text-green-500"></i>
              </div>
              <span className="text-sm font-medium">Deposit</span>
            </Button>

            <Button
              onClick={() => setShowWithdrawModal(true)}
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-minus text-red-500"></i>
              </div>
              <span className="text-sm font-medium">Withdraw</span>
            </Button>

            <Button
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-exchange-alt text-blue-500"></i>
              </div>
              <span className="text-sm font-medium">Exchange</span>
            </Button>

            <Button
              className="flex flex-col items-center space-y-2 h-auto p-4 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20"
              variant="outline"
            >
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-history text-purple-500"></i>
              </div>
              <span className="text-sm font-medium">History</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Wallet Transactions */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Recent Wallet Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-slate-700">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="deposits">Deposits</TabsTrigger>
              <TabsTrigger value="withdrawals">Withdrawals</TabsTrigger>
            </TabsList>
            
            <TabsContent value="all" className="mt-6">
              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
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
              ) : walletTransactions.length === 0 ? (
                <div className="text-center py-12">
                  <i className="fas fa-wallet text-4xl text-slate-500 mb-4"></i>
                  <p className="text-slate-400 text-lg">No wallet activity yet</p>
                  <p className="text-slate-500 text-sm">Your deposits and withdrawals will appear here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {walletTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-slate-850 rounded-lg hover:bg-slate-700/50 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          transaction.type === 'deposit' ? 'bg-green-500/20' : 'bg-red-500/20'
                        }`}>
                          <i className={`fas ${
                            transaction.type === 'deposit' ? 'fa-arrow-down text-green-500' : 'fa-arrow-up text-red-500'
                          }`}></i>
                        </div>
                        <div>
                          <p className="font-medium text-white capitalize">
                            {transaction.type} {transaction.type === 'deposit' ? 'Verification' : 'Request'}
                          </p>
                          <p className="text-sm text-slate-400">
                            {transaction.metadata?.txHash ? `TX: ${transaction.metadata.txHash.slice(0, 16)}...` : 
                             transaction.currency}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-white">
                          {transaction.type === 'withdraw' ? '-' : '+'}₹{parseFloat(transaction.amount).toFixed(2)}
                        </p>
                        <div className="flex items-center space-x-2 justify-end">
                          <span className={getStatusBadge(transaction.status)}>{transaction.status}</span>
                          <span className="text-xs text-slate-400">{formatTimeAgo(transaction.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="deposits" className="mt-6">
              <div className="space-y-3">
                {walletTransactions
                  .filter(t => t.type === 'deposit')
                  .map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-slate-850 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                          <i className="fas fa-arrow-down text-green-500"></i>
                        </div>
                        <div>
                          <p className="font-medium text-white">Deposit Verification</p>
                          <p className="text-sm text-slate-400">
                            {transaction.metadata?.txHash ? `TX: ${transaction.metadata.txHash.slice(0, 16)}...` : 'Bank Transfer'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-white">+₹{parseFloat(transaction.amount).toFixed(2)}</p>
                        <div className="flex items-center space-x-2 justify-end">
                          <span className={getStatusBadge(transaction.status)}>{transaction.status}</span>
                          <span className="text-xs text-slate-400">{formatTimeAgo(transaction.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </TabsContent>
            
            <TabsContent value="withdrawals" className="mt-6">
              <div className="space-y-3">
                {walletTransactions
                  .filter(t => t.type === 'withdraw')
                  .map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-4 bg-slate-850 rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                          <i className="fas fa-arrow-up text-red-500"></i>
                        </div>
                        <div>
                          <p className="font-medium text-white">Withdrawal Request</p>
                          <p className="text-sm text-slate-400">
                            {transaction.metadata?.accountType || 'Bank Account'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-white">-₹{parseFloat(transaction.amount).toFixed(2)}</p>
                        <div className="flex items-center space-x-2 justify-end">
                          <span className={getStatusBadge(transaction.status)}>{transaction.status}</span>
                          <span className="text-xs text-slate-400">{formatTimeAgo(transaction.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Modals */}
      <DepositVerifyModal open={showDepositModal} onOpenChange={setShowDepositModal} />
      <WithdrawConfirmModal open={showWithdrawModal} onOpenChange={setShowWithdrawModal} />
    </div>
  );
}
