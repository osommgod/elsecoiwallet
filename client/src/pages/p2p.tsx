import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface P2PTransfer {
  id: string;
  senderId: string;
  receiverId: string;
  amount: string;
  feeAmount: string;
  netAmount: string;
  status: string;
  createdAt: string;
  completedAt?: string;
  sender?: { username: string; email: string };
  receiver?: { username: string; email: string };
}

export default function P2P() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [transferForm, setTransferForm] = useState({
    receiverEmail: "",
    amount: "",
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [transactionToken, setTransactionToken] = useState("");

  const { data: transfers = [], isLoading } = useQuery<P2PTransfer[]>({
    queryKey: ['/api/v1/p2p/history'],
    queryFn: () => apiGet('/api/v1/p2p/history'),
  });

  const getTransactionTokenMutation = useMutation({
    mutationFn: () => apiPost('/api/v1/p2p/transaction-token'),
    onSuccess: (data: any) => {
      setTransactionToken(data.token);
      setShowConfirmModal(true);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to generate transaction token",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sendTransferMutation = useMutation({
    mutationFn: (data: { receiverEmail: string; amount: string; transactionToken: string }) =>
      apiPost('/api/v1/p2p/send', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/p2p/history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/users/me'] });
      setShowConfirmModal(false);
      setTransferForm({ receiverEmail: "", amount: "" });
      setTermsAccepted(false);
      setTransactionToken("");
      toast({
        title: "Transfer successful",
        description: "Your P2P transfer has been completed successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Transfer failed",
        description: error.message || "Failed to process transfer",
        variant: "destructive",
      });
    },
  });

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!transferForm.receiverEmail || !transferForm.amount) {
      toast({
        title: "Invalid input",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(transferForm.amount);
    if (amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Amount must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    const userBalance = parseFloat(user?.inrBalance || '0');
    if (amount > userBalance) {
      toast({
        title: "Insufficient balance",
        description: "You don't have enough balance for this transfer",
        variant: "destructive",
      });
      return;
    }

    getTransactionTokenMutation.mutate();
  };

  const handleConfirmTransfer = () => {
    if (!termsAccepted) {
      toast({
        title: "Terms not accepted",
        description: "Please accept the terms and conditions to proceed",
        variant: "destructive",
      });
      return;
    }

    sendTransferMutation.mutate({
      receiverEmail: transferForm.receiverEmail,
      amount: transferForm.amount,
      transactionToken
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

  const getStatusBadge = (status: string) => {
    const baseClasses = "px-2 py-1 text-xs rounded-full";
    switch (status) {
      case 'pending':
        return `${baseClasses} bg-yellow-500/20 text-yellow-500`;
      case 'completed':
        return `${baseClasses} bg-green-500/20 text-green-500`;
      case 'rejected':
        return `${baseClasses} bg-red-500/20 text-red-500`;
      default:
        return `${baseClasses} bg-slate-500/20 text-slate-400`;
    }
  };

  const calculateFees = (amount: string) => {
    const transferAmount = parseFloat(amount || '0');
    const feeAmount = transferAmount * 0.05; // 5% fee
    const netAmount = transferAmount - feeAmount;
    return { transferAmount, feeAmount, netAmount };
  };

  const { transferAmount, feeAmount, netAmount } = calculateFees(transferForm.amount);

  const totalSent = transfers
    .filter(t => t.senderId === user?.id && t.status === 'completed')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalReceived = transfers
    .filter(t => t.receiverId === user?.id && t.status === 'completed')
    .reduce((sum, t) => sum + parseFloat(t.netAmount), 0);

  return (
    <div className="space-y-6">
      {/* P2P Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-paper-plane text-blue-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Sent</p>
              <p className="text-2xl font-bold text-white">₹{totalSent.toFixed(2)}</p>
              <p className="text-sm text-slate-500">All time</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-arrow-down text-green-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Received</p>
              <p className="text-2xl font-bold text-white">₹{totalReceived.toFixed(2)}</p>
              <p className="text-sm text-slate-500">All time</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-exchange-alt text-purple-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Transactions</p>
              <p className="text-2xl font-bold text-white">{transfers.length}</p>
              <p className="text-sm text-slate-500">Sent & received</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Send Money Form */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <i className="fas fa-paper-plane mr-2 text-blue-500"></i>
              Send Money
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div>
                <Label htmlFor="receiverEmail" className="text-slate-300">Recipient Email</Label>
                <Input
                  id="receiverEmail"
                  type="email"
                  placeholder="Enter recipient's email"
                  value={transferForm.receiverEmail}
                  onChange={(e) => setTransferForm({...transferForm, receiverEmail: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  required
                />
              </div>

              <div>
                <Label htmlFor="amount" className="text-slate-300">Amount (INR)</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Enter amount"
                  value={transferForm.amount}
                  onChange={(e) => setTransferForm({...transferForm, amount: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white"
                  min="1"
                  step="0.01"
                  required
                />
                <p className="text-xs text-slate-400 mt-1">
                  Available balance: ₹{parseFloat(user?.inrBalance || '0').toFixed(2)}
                </p>
              </div>

              {transferForm.amount && parseFloat(transferForm.amount) > 0 && (
                <div className="p-4 bg-slate-850 rounded-lg">
                  <p className="text-sm text-slate-400 mb-2">Transaction Summary:</p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Amount:</span>
                      <span className="text-white">₹{transferAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Platform Fee (5%):</span>
                      <span className="text-white">₹{feeAmount.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-slate-700 pt-1 mt-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300 font-medium">Recipient Gets:</span>
                        <span className="text-white font-semibold">₹{netAmount.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full bg-blue-500 hover:bg-blue-600"
                disabled={getTransactionTokenMutation.isPending || !transferForm.receiverEmail || !transferForm.amount}
              >
                {getTransactionTokenMutation.isPending ? "Processing..." : "Send Money"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Quick Actions & Info */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Transfer Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-info-circle text-blue-500 mr-2"></i>
                How P2P Transfers Work
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• Instant transfers to verified users</li>
                <li>• 5% platform fee deducted from sender</li>
                <li>• Secure and encrypted transactions</li>
                <li>• 24/7 customer support</li>
              </ul>
            </div>

            <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
                Important Notes
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• Double-check recipient email</li>
                <li>• Transfers cannot be reversed</li>
                <li>• Minimum transfer: ₹1.00</li>
                <li>• Maximum transfer: ₹1,00,000</li>
              </ul>
            </div>

            <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-shield-alt text-green-500 mr-2"></i>
                Security Features
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• End-to-end encryption</li>
                <li>• Transaction confirmation</li>
                <li>• Fraud protection</li>
                <li>• Real-time notifications</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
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
          ) : transfers.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-exchange-alt text-4xl text-slate-500 mb-4"></i>
              <p className="text-slate-400 text-lg">No transfers yet</p>
              <p className="text-slate-500 text-sm">Send your first P2P transfer to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transfers.map((transfer) => {
                const isSender = transfer.senderId === user?.id;
                return (
                  <div key={transfer.id} className="flex items-center justify-between p-4 bg-slate-850 rounded-lg hover:bg-slate-700/50 transition-colors">
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isSender ? 'bg-red-500/20' : 'bg-green-500/20'
                      }`}>
                        <i className={`fas ${
                          isSender ? 'fa-arrow-up text-red-500' : 'fa-arrow-down text-green-500'
                        }`}></i>
                      </div>
                      <div>
                        <p className="font-medium text-white">
                          {isSender ? 'Sent to' : 'Received from'} {isSender ? transfer.receiver?.email : transfer.sender?.email}
                        </p>
                        <p className="text-sm text-slate-400">
                          P2P Transfer • {isSender ? 'Outgoing' : 'Incoming'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-white">
                        {isSender ? '-' : '+'}₹{parseFloat(isSender ? transfer.amount : transfer.netAmount).toFixed(2)}
                      </p>
                      <div className="flex items-center space-x-2 justify-end">
                        <Badge className={getStatusBadge(transfer.status)}>
                          {transfer.status}
                        </Badge>
                        <span className="text-xs text-slate-400">{formatTimeAgo(transfer.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Modal */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <i className="fas fa-shield-check text-green-500 mr-2"></i>
              Confirm P2P Transfer
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-4 bg-slate-850 rounded-lg">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-400">Recipient:</span>
                <span className="text-white font-medium">{transferForm.receiverEmail}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-400">Amount:</span>
                <span className="text-white font-medium">₹{transferAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-slate-400">Platform Fee (5%):</span>
                <span className="text-white">₹{feeAmount.toFixed(2)}</span>
              </div>
              <div className="border-t border-slate-700 pt-2 mt-2">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-medium">Recipient Gets:</span>
                  <span className="text-white font-semibold">₹{netAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <Checkbox 
                id="terms" 
                checked={termsAccepted}
                onCheckedChange={setTermsAccepted}
                className="mt-1"
              />
              <label htmlFor="terms" className="text-sm text-slate-300">
                I agree to the <span className="text-blue-400 hover:underline cursor-pointer">Terms of Service</span> and confirm this P2P transfer. I understand that this transaction cannot be reversed.
              </label>
            </div>
            
            <div className="flex space-x-3">
              <Button 
                variant="outline" 
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleConfirmTransfer}
                disabled={!termsAccepted || sendTransferMutation.isPending}
                className="flex-1 bg-blue-500 hover:bg-blue-600"
              >
                {sendTransferMutation.isPending ? "Processing..." : "Confirm Transfer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
