import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiPost } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface AddAccountModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function AddAccountModal({ open, onOpenChange, onSuccess }: AddAccountModalProps) {
  const { toast } = useToast();
  
  const [accountType, setAccountType] = useState("");
  const [bankForm, setBankForm] = useState({
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    accountHolderName: "",
  });
  
  const [usdtForm, setUsdtForm] = useState({
    network: "",
    walletAddress: "",
    exchangeName: "",
  });
  
  const [upiForm, setUpiForm] = useState({
    upiId: "",
  });

  const addAccountMutation = useMutation({
    mutationFn: (data: any) => apiPost('/api/v1/accounts', data),
    onSuccess: () => {
      onSuccess();
      resetForms();
      toast({
        title: "Account added successfully",
        description: "Your account has been added and is pending verification.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to add account",
        description: error.message || "Failed to add account",
        variant: "destructive",
      });
    },
  });

  const resetForms = () => {
    setAccountType("");
    setBankForm({
      bankName: "",
      accountNumber: "",
      ifscCode: "",
      accountHolderName: "",
    });
    setUsdtForm({
      network: "",
      walletAddress: "",
      exchangeName: "",
    });
    setUpiForm({
      upiId: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!accountType) {
      toast({
        title: "Account type required",
        description: "Please select an account type",
        variant: "destructive",
      });
      return;
    }

    let accountData: any = {};
    
    switch (accountType) {
      case 'bank':
        if (!bankForm.bankName || !bankForm.accountNumber || !bankForm.ifscCode || !bankForm.accountHolderName) {
          toast({
            title: "Missing bank details",
            description: "Please fill in all bank account fields",
            variant: "destructive",
          });
          return;
        }
        
        // Basic IFSC validation
        const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
        if (!ifscRegex.test(bankForm.ifscCode.toUpperCase())) {
          toast({
            title: "Invalid IFSC code",
            description: "Please enter a valid IFSC code",
            variant: "destructive",
          });
          return;
        }
        
        accountData = {
          bankName: bankForm.bankName,
          accountNumber: bankForm.accountNumber,
          ifscCode: bankForm.ifscCode.toUpperCase(),
          accountHolderName: bankForm.accountHolderName,
        };
        break;
        
      case 'usdt':
        if (!usdtForm.network || !usdtForm.walletAddress) {
          toast({
            title: "Missing USDT details",
            description: "Please fill in required USDT wallet fields",
            variant: "destructive",
          });
          return;
        }
        
        accountData = {
          network: usdtForm.network,
          address: usdtForm.walletAddress,
          exchangeName: usdtForm.exchangeName || null,
        };
        break;
        
      case 'upi':
        if (!upiForm.upiId) {
          toast({
            title: "Missing UPI ID",
            description: "Please enter your UPI ID",
            variant: "destructive",
          });
          return;
        }
        
        // Basic UPI ID validation
        const upiRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;
        if (!upiRegex.test(upiForm.upiId)) {
          toast({
            title: "Invalid UPI ID",
            description: "Please enter a valid UPI ID",
            variant: "destructive",
          });
          return;
        }
        
        accountData = {
          upiId: upiForm.upiId,
        };
        break;
        
      default:
        toast({
          title: "Invalid account type",
          description: "Please select a valid account type",
          variant: "destructive",
        });
        return;
    }

    addAccountMutation.mutate({
      type: accountType,
      accountData,
    });
  };

  const handleClose = () => {
    onOpenChange(false);
    resetForms();
  };

  const networkOptions = [
    { value: "TRC20", label: "TRON (TRC20)" },
    { value: "ERC20", label: "Ethereum (ERC20)" },
    { value: "BEP20", label: "Binance Smart Chain (BEP20)" },
    { value: "POLYGON", label: "Polygon (MATIC)" },
  ];

  const bankOptions = [
    "State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", 
    "Kotak Mahindra Bank", "IndusInd Bank", "Yes Bank", "IDFC First Bank",
    "Punjab National Bank", "Bank of Baroda", "Canara Bank", "Union Bank of India",
    "Other"
  ];

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-plus text-green-500 mr-2"></i>
            Add Account
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-info-circle text-blue-500 mr-2"></i>
              Account Information
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Add accounts for deposits and withdrawals</li>
              <li>• All accounts require verification</li>
              <li>• Only verified accounts can be used for transactions</li>
              <li>• Ensure all details are accurate</li>
            </ul>
          </div>

          <div>
            <Label className="text-slate-300">Account Type *</Label>
            <Select value={accountType} onValueChange={setAccountType}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-2">
                <SelectValue placeholder="Select account type" />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                <SelectItem value="bank">Bank Account</SelectItem>
                <SelectItem value="usdt">USDT Wallet</SelectItem>
                <SelectItem value="upi">UPI Account</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {accountType === 'bank' && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="bank-name" className="text-slate-300">Bank Name *</Label>
                <Select 
                  value={bankForm.bankName} 
                  onValueChange={(value) => setBankForm({...bankForm, bankName: value})}
                >
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-2">
                    <SelectValue placeholder="Select your bank" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    {bankOptions.map((bank) => (
                      <SelectItem key={bank} value={bank}>{bank}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="account-holder" className="text-slate-300">Account Holder Name *</Label>
                <Input
                  id="account-holder"
                  type="text"
                  placeholder="Enter account holder name"
                  value={bankForm.accountHolderName}
                  onChange={(e) => setBankForm({...bankForm, accountHolderName: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white mt-2"
                  required
                />
              </div>

              <div>
                <Label htmlFor="account-number" className="text-slate-300">Account Number *</Label>
                <Input
                  id="account-number"
                  type="text"
                  placeholder="Enter account number"
                  value={bankForm.accountNumber}
                  onChange={(e) => setBankForm({...bankForm, accountNumber: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white mt-2"
                  required
                />
              </div>

              <div>
                <Label htmlFor="ifsc-code" className="text-slate-300">IFSC Code *</Label>
                <Input
                  id="ifsc-code"
                  type="text"
                  placeholder="ABCD0123456"
                  value={bankForm.ifscCode}
                  onChange={(e) => setBankForm({...bankForm, ifscCode: e.target.value.toUpperCase()})}
                  className="bg-slate-700 border-slate-600 text-white mt-2"
                  maxLength={11}
                  required
                />
              </div>
            </div>
          )}

          {accountType === 'usdt' && (
            <div className="space-y-4">
              <div>
                <Label className="text-slate-300">Network Type *</Label>
                <Select 
                  value={usdtForm.network} 
                  onValueChange={(value) => setUsdtForm({...usdtForm, network: value})}
                >
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-2">
                    <SelectValue placeholder="Select network" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    {networkOptions.map((network) => (
                      <SelectItem key={network.value} value={network.value}>
                        {network.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="wallet-address" className="text-slate-300">Wallet Address *</Label>
                <Input
                  id="wallet-address"
                  type="text"
                  placeholder="Enter your USDT wallet address"
                  value={usdtForm.walletAddress}
                  onChange={(e) => setUsdtForm({...usdtForm, walletAddress: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white mt-2"
                  required
                />
              </div>

              <div>
                <Label htmlFor="exchange-name" className="text-slate-300">Exchange Name (Optional)</Label>
                <Input
                  id="exchange-name"
                  type="text"
                  placeholder="e.g., Binance, WazirX, CoinDCX"
                  value={usdtForm.exchangeName}
                  onChange={(e) => setUsdtForm({...usdtForm, exchangeName: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white mt-2"
                />
              </div>
            </div>
          )}

          {accountType === 'upi' && (
            <div>
              <Label htmlFor="upi-id" className="text-slate-300">UPI ID *</Label>
              <Input
                id="upi-id"
                type="text"
                placeholder="yourname@paytm"
                value={upiForm.upiId}
                onChange={(e) => setUpiForm({...upiForm, upiId: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white mt-2"
                required
              />
              <p className="text-slate-500 text-xs mt-1">
                Enter your UPI ID (e.g., 9876543210@paytm)
              </p>
            </div>
          )}

          <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
              Verification Required
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Account verification may take 1-2 business days</li>
              <li>• Ensure all details match your official documents</li>
              <li>• You'll be notified once verification is complete</li>
              <li>• Contact support if you face any issues</li>
            </ul>
          </div>

          <div className="flex space-x-3 pt-4">
            <Button 
              type="button"
              variant="outline" 
              onClick={handleClose}
              className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={addAccountMutation.isPending || !accountType}
              className="flex-1 bg-green-500 hover:bg-green-600"
            >
              {addAccountMutation.isPending ? "Adding..." : "Add Account"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
