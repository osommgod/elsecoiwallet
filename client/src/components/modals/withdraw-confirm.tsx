import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

interface UserAccount {
  id: string;
  type: string;
  accountData: any;
  isVerified: boolean;
}

interface WithdrawConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function WithdrawConfirmModal({ open, onOpenChange }: WithdrawConfirmModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [form, setForm] = useState({
    amount: "",
    accountId: "",
  });
  
  const [showConfirmation, setShowConfirmation] = useState(false);

  const { data: userAccounts = [] } = useQuery<UserAccount[]>({
    queryKey: ['/api/v1/accounts'],
    queryFn: () => apiGet('/api/v1/accounts'),
    enabled: open,
  });

  const withdrawMutation = useMutation({
    mutationFn: (data: any) => apiPost('/api/v1/transactions/withdraw', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/users/me'] });
      onOpenChange(false);
      setShowConfirmation(false);
      setForm({ amount: "", accountId: "" });
      toast({
        title: "Withdrawal request submitted",
        description: "Your withdrawal request has been submitted and will be processed within 24-48 hours.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Withdrawal failed",
        description: error.message || "Failed to submit withdrawal request",
        variant: "destructive",
      });
    },
  });

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.amount || !form.accountId) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(form.amount);
    const userBalance = parseFloat(user?.inrBalance || '0');
    
    if (amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Withdrawal amount must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    if (amount > userBalance) {
      toast({
        title: "Insufficient balance",
        description: "You don't have enough balance for this withdrawal",
        variant: "destructive",
      });
      return;
    }

    setShowConfirmation(true);
  };

  const handleConfirmWithdraw = () => {
    withdrawMutation.mutate({
      amount: form.amount,
      accountId: form.accountId,
    });
  };

  const getAccountDisplayName = (account: UserAccount) => {
    switch (account.type) {
      case 'bank':
        return `${account.accountData.bankName} - ****${account.accountData.accountNumber?.slice(-4)}`;
      case 'usdt':
        return `USDT (${account.accountData.network}) - ${account.accountData.address?.slice(0, 6)}...${account.accountData.address?.slice(-4)}`;
      case 'upi':
        return `UPI - ${account.accountData.upiId}`;
      default:
        return 'Unknown Account';
    }
  };

  const calculateFees = () => {
    const amount = parseFloat(form.amount || '0');
    const platformFee = amount * 0.10; // 10%
    const brokerageFee = amount * 0.10; // 10%
    const totalFees = platformFee + brokerageFee;
    const netAmount = amount - totalFees;
    
    return { amount, platformFee, brokerageFee, totalFees, netAmount };
  };

  const { amount, platformFee, brokerageFee, totalFees, netAmount } = calculateFees();
  const selectedAccount = userAccounts.find(acc => acc.id === form.accountId);

  const verifiedAccounts = userAccounts.filter(acc => acc.isVerified);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-minus text-red-500 mr-2"></i>
            {showConfirmation ? 'Confirm Withdrawal' : 'Withdraw Funds'}
          </DialogTitle>
        </DialogHeader>
        
        {!showConfirmation ? (
          <form onSubmit={handleInitialSubmit} className="space-y-4">
            <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-info-circle text-blue-500 mr-2"></i>
                Withdrawal Information
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• Processing time: 24-48 hours</li>
                <li>• Platform fee: 10% + Brokerage fee: 10%</li>
                <li>• Minimum withdrawal: ₹100</li>
                <li>• Only verified accounts can be used</li>
              </ul>
            </div>

            <div>
              <Label className="text-slate-300">Available Balance</Label>
              <div className="text-2xl font-bold text-white mt-1">
                ₹{parseFloat(user?.inrBalance || '0').toFixed(2)}
              </div>
            </div>

            <div>
              <Label htmlFor="withdraw-amount" className="text-slate-300">
                Withdrawal Amount (INR) *
              </Label>
              <Input
                id="withdraw-amount"
                type="number"
                placeholder="Enter amount to withdraw"
                value={form.amount}
                onChange={(e) => setForm({...form, amount: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white mt-2"
                min="100"
                max={user?.inrBalance}
                step="0.01"
                required
              />
            </div>

            <div>
              <Label htmlFor="account-select" className="text-slate-300">
                Withdraw To *
              </Label>
              <Select
                value={form.accountId}
                onValueChange={(value) => setForm({...form, accountId: value})}
              >
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-2">
                  <SelectValue placeholder="Select withdrawal account" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {verifiedAccounts.length === 0 ? (
                    <div className="p-3 text-slate-400 text-sm">
                      No verified accounts found. Please add and verify an account first.
                    </div>
                  ) : (
                    verifiedAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        <div className="flex items-center space-x-2">
                          <i className={`fas ${
                            account.type === 'bank' ? 'fa-university' :
                            account.type === 'usdt' ? 'fa-wallet' : 'fa-mobile-alt'
                          } text-blue-500`}></i>
                          <span>{getAccountDisplayName(account)}</span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {form.amount && parseFloat(form.amount) > 0 && (
              <div className="p-4 bg-slate-850 rounded-lg">
                <h4 className="text-white font-medium mb-3">Fee Breakdown</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Withdrawal Amount:</span>
                    <span className="text-white">₹{amount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Platform Fee (10%):</span>
                    <span className="text-white">₹{platformFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Brokerage Fee (10%):</span>
                    <span className="text-white">₹{brokerageFee.toFixed(2)}</span>
                  </div>
                  <Separator className="bg-slate-700" />
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-300">You'll Receive:</span>
                    <span className="text-white">₹{netAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex space-x-3 pt-4">
              <Button 
                type="button"
                variant="outline" 
                onClick={() => onOpenChange(false)}
                className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={!form.amount || !form.accountId || verifiedAccounts.length === 0}
                className="flex-1 bg-red-500 hover:bg-red-600"
              >
                Continue
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-slate-850 rounded-lg">
              <h4 className="text-white font-medium mb-3">Withdrawal Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Withdrawal Amount:</span>
                  <span className="text-white">₹{amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Platform Fee (10%):</span>
                  <span className="text-white">₹{platformFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Brokerage Fee (10%):</span>
                  <span className="text-white">₹{brokerageFee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Fees:</span>
                  <span className="text-white">₹{totalFees.toFixed(2)}</span>
                </div>
                <Separator className="bg-slate-700" />
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-300">Net Amount:</span>
                  <span className="text-white text-lg">₹{netAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-850 rounded-lg">
              <h4 className="text-white font-medium mb-2">Withdrawal Account</h4>
              {selectedAccount && (
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">
                    <i className={`fas ${
                      selectedAccount.type === 'bank' ? 'fa-university' :
                      selectedAccount.type === 'usdt' ? 'fa-wallet' : 'fa-mobile-alt'
                    } text-blue-500`}></i>
                  </div>
                  <div>
                    <p className="text-white font-medium">{getAccountDisplayName(selectedAccount)}</p>
                    <p className="text-slate-400 text-sm">Verified account</p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
                Important
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• This action cannot be undone</li>
                <li>• Processing time: 24-48 hours</li>
                <li>• You'll be notified via email once processed</li>
                <li>• Contact support if you have any issues</li>
              </ul>
            </div>

            <div className="flex space-x-3 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setShowConfirmation(false)}
                className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                Back
              </Button>
              <Button 
                onClick={handleConfirmWithdraw}
                disabled={withdrawMutation.isPending}
                className="flex-1 bg-red-500 hover:bg-red-600"
              >
                {withdrawMutation.isPending ? "Processing..." : "Confirm Withdrawal"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
