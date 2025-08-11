import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface Transaction {
  id: string;
  type: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: string;
  processedAt?: string;
  txHash?: string;
  metadata?: any;
}

export default function Transactions() {
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [limit, setLimit] = useState(50);

  const { data: transactions = [], isLoading, refetch } = useQuery<Transaction[]>({
    queryKey: ['/api/v1/transactions', { filter, limit }],
    queryFn: () => apiGet(`/api/v1/transactions?filter=${filter}&limit=${limit}`),
  });

  const filteredTransactions = transactions.filter(transaction => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      transaction.type.toLowerCase().includes(searchLower) ||
      transaction.amount.includes(searchTerm) ||
      transaction.status.toLowerCase().includes(searchLower) ||
      transaction.txHash?.toLowerCase().includes(searchLower) ||
      transaction.id.toLowerCase().includes(searchLower)
    );
  });

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'deposit': return 'fas fa-arrow-down text-green-500';
      case 'withdraw': return 'fas fa-arrow-up text-red-500';
      case 'p2p': return 'fas fa-paper-plane text-purple-400';
      case 'loan': return 'fas fa-hand-holding-usd text-blue-500';
      case 'coupon': return 'fas fa-ticket-alt text-yellow-500';
      case 'repayment': return 'fas fa-undo text-orange-500';
      default: return 'fas fa-exchange-alt text-slate-400';
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: "bg-yellow-500/20 text-yellow-500 border-yellow-500/20",
      approved: "bg-blue-500/20 text-blue-500 border-blue-500/20",
      completed: "bg-green-500/20 text-green-500 border-green-500/20",
      rejected: "bg-red-500/20 text-red-500 border-red-500/20",
    };
    
    return (
      <Badge className={`px-2 py-1 text-xs rounded-full border ${variants[status as keyof typeof variants] || variants.pending}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  const getTransactionDetails = (transaction: Transaction) => {
    switch (transaction.type) {
      case 'deposit':
        return transaction.metadata?.txHash 
          ? `TX: ${transaction.metadata.txHash.slice(0, 16)}...`
          : 'Bank deposit verification';
      case 'withdraw':
        return transaction.metadata?.accountType || 'Withdrawal request';
      case 'p2p':
        return transaction.metadata?.receiverEmail || 'P2P transfer';
      case 'loan':
        return `Loan ${transaction.metadata?.termMonths}m term`;
      case 'coupon':
        return `Coupon: ${transaction.metadata?.code || 'Redeemed'}`;
      case 'repayment':
        return 'Loan repayment';
      default:
        return transaction.currency || 'Transaction';
    }
  };

  const totalTransactions = transactions.length;
  const pendingCount = transactions.filter(t => t.status === 'pending').length;
  const completedCount = transactions.filter(t => t.status === 'completed' || t.status === 'approved').length;
  const rejectedCount = transactions.filter(t => t.status === 'rejected').length;

  return (
    <div className="space-y-6">
      {/* Transaction Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-list text-blue-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Transactions</p>
              <p className="text-2xl font-bold text-white">{totalTransactions}</p>
              <p className="text-sm text-slate-500">All time</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-clock text-yellow-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Pending</p>
              <p className="text-2xl font-bold text-white">{pendingCount}</p>
              <p className="text-sm text-slate-500">Awaiting review</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-check-circle text-green-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Completed</p>
              <p className="text-2xl font-bold text-white">{completedCount}</p>
              <p className="text-sm text-slate-500">Successful</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-times-circle text-red-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Rejected</p>
              <p className="text-2xl font-bold text-white">{rejectedCount}</p>
              <p className="text-sm text-slate-500">Failed</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Input
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
            </div>
            
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white w-full md:w-48">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                <SelectItem value="all">All Transactions</SelectItem>
                <SelectItem value="deposit">Deposits</SelectItem>
                <SelectItem value="withdraw">Withdrawals</SelectItem>
                <SelectItem value="p2p">P2P Transfers</SelectItem>
                <SelectItem value="loan">Loans</SelectItem>
                <SelectItem value="coupon">Coupons</SelectItem>
                <SelectItem value="repayment">Repayments</SelectItem>
              </SelectContent>
            </Select>

            <Select value={limit.toString()} onValueChange={(value) => setLimit(parseInt(value))}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white w-full md:w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
                <SelectItem value="200">200</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onClick={() => refetch()}
              className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
            >
              <i className="fas fa-sync-alt mr-2"></i>
              Refresh
            </Button>
          </div>

          {/* Transactions Table */}
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center space-x-4 p-4 bg-slate-850 rounded-lg">
                  <div className="w-10 h-10 bg-slate-700 rounded-lg"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                    <div className="h-3 bg-slate-700 rounded w-1/2"></div>
                  </div>
                  <div className="h-4 bg-slate-700 rounded w-20"></div>
                  <div className="h-6 bg-slate-700 rounded w-16"></div>
                </div>
              ))}
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-search text-4xl text-slate-500 mb-4"></i>
              <p className="text-slate-400 text-lg">
                {searchTerm ? 'No transactions found' : 'No transactions yet'}
              </p>
              <p className="text-slate-500 text-sm">
                {searchTerm ? 'Try adjusting your search or filters' : 'Your transaction history will appear here'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTransactions.map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between p-4 bg-slate-850 rounded-lg hover:bg-slate-700/50 transition-colors">
                  <div className="flex items-center space-x-4 flex-1">
                    <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
                      <i className={getTransactionIcon(transaction.type)}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <p className="font-medium text-white capitalize">{transaction.type}</p>
                        {getStatusBadge(transaction.status)}
                      </div>
                      <p className="text-sm text-slate-400 truncate">
                        {getTransactionDetails(transaction)}
                      </p>
                      <p className="text-xs text-slate-500">
                        ID: {transaction.id.slice(0, 8)}...
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right min-w-0 flex-shrink-0 ml-4">
                    <p className="font-semibold text-white">
                      {transaction.type === 'withdraw' ? '-' : '+'}₹{parseFloat(transaction.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-slate-400">{formatDate(transaction.createdAt)}</p>
                    <p className="text-xs text-slate-500">{formatTimeAgo(transaction.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Load More */}
          {filteredTransactions.length >= limit && (
            <div className="text-center mt-6">
              <Button
                variant="outline"
                onClick={() => setLimit(limit + 50)}
                className="bg-slate-700 border-slate-600 text-white hover:bg-slate-600"
              >
                Load More Transactions
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
