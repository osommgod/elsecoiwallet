import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPost } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

interface P2PConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function P2PConfirmModal({ open, onOpenChange }: P2PConfirmModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [form, setForm] = useState({
    receiverEmail: "",
    amount: "",
  });
  
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [transactionToken, setTransactionToken] = useState("");

  const getTransactionTokenMutation = useMutation({
    mutationFn: () => apiPost('/api/v1/p2p/transaction-token'),
    onSuccess: (data: any) => {
      setTransactionToken(data.token);
      setShowConfirmation(true);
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
    mutationFn: (data: any) => apiPost('/api/v1/p2p/send', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/p2p/history'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/users/me'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/transactions'] });
      onOpenChange(false);
      setShowConfirmation(false);
      setForm({ receiverEmail: "", amount: "" });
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

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.receiverEmail || !form.amount) {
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
        description: "Transfer amount must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    if (amount > userBalance) {
      toast({
        title: "Insufficient balance",
        description: "You don't have enough balance for this transfer",
        variant: "destructive",
      });
      return;
    }

    if (form.receiverEmail === user?.email) {
      toast({
        title: "Invalid recipient",
        description: "You cannot send money to yourself",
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
      receiverEmail: form.receiverEmail,
      amount: form.amount,
      transactionToken
    });
  };

  const calculateFees = () => {
    const amount = parseFloat(form.amount || '0');
    const feeAmount = amount * 0.05; // 5% fee
    const netAmount = amount - feeAmount;
    
    return { amount, feeAmount, netAmount };
  };

  const { amount, feeAmount, netAmount } = calculateFees();

  const resetModal = () => {
    setShowConfirmation(false);
    setTermsAccepted(false);
    setTransactionToken("");
  };

  return (
    <Dialog open={open} onOpenChange={(open) => {
      onOpenChange(open);
      if (!open) resetModal();
    }}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-paper-plane text-purple-500 mr-2"></i>
            {showConfirmation ? 'Confirm P2P Transfer' : 'Send Money'}
          </DialogTitle>
        </DialogHeader>
        
        {!showConfirmation ? (
          <form onSubmit={handleInitialSubmit} className="space-y-4">
            <div className="p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-info-circle text-purple-500 mr-2"></i>
                P2P Transfer Information
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• Instant transfers to verified users</li>
                <li>• 5% platform fee deducted from sender</li>
                <li>• Secure and encrypted transactions</li>
                <li>• 24/7 customer support</li>
              </ul>
            </div>

            <div>
              <Label className="text-slate-300">Available Balance</Label>
              <div className="text-2xl font-bold text-white mt-1">
                ₹{parseFloat(user?.inrBalance || '0').toFixed(2)}
              </div>
            </div>

            <div>
              <Label htmlFor="receiver-email" className="text-slate-300">
                Recipient Email *
              </Label>
              <Input
                id="receiver-email"
                type="email"
                placeholder="Enter recipient's email address"
                value={form.receiverEmail}
                onChange={(e) => setForm({...form, receiverEmail: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white mt-2"
                required
              />
            </div>

            <div>
              <Label htmlFor="transfer-amount" className="text-slate-300">
                Transfer Amount (INR) *
              </Label>
              <Input
                id="transfer-amount"
                type="number"
                placeholder="Enter amount to send"
                value={form.amount}
                onChange={(e) => setForm({...form, amount: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white mt-2"
                min="1"
                max={user?.inrBalance}
                step="0.01"
                required
              />
            </div>

            {form.amount && parseFloat(form.amount) > 0 && (
              <div className="p-4 bg-slate-850 rounded-lg">
                <h4 className="text-white font-medium mb-3">Transfer Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Amount to Send:</span>
                    <span className="text-white">₹{amount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Platform Fee (5%):</span>
                    <span className="text-white">₹{feeAmount.toFixed(2)}</span>
                  </div>
                  <Separator className="bg-slate-700" />
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-300">Recipient Gets:</span>
                    <span className="text-white">₹{netAmount.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
                Important Notes
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• Double-check recipient email address</li>
                <li>• Transfers cannot be reversed once confirmed</li>
                <li>• Minimum transfer: ₹1.00</li>
                <li>• Maximum transfer: ₹1,00,000 per transaction</li>
              </ul>
            </div>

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
                disabled={getTransactionTokenMutation.isPending || !form.receiverEmail || !form.amount}
                className="flex-1 bg-purple-500 hover:bg-purple-600"
              >
                {getTransactionTokenMutation.isPending ? "Processing..." : "Continue"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-slate-850 rounded-lg">
              <h4 className="text-white font-medium mb-3">Transfer Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Recipient:</span>
                  <span className="text-white font-medium">{form.receiverEmail}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Amount:</span>
                  <span className="text-white">₹{amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Platform Fee (5%):</span>
                  <span className="text-white">₹{feeAmount.toFixed(2)}</span>
                </div>
                <Separator className="bg-slate-700" />
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-300">Recipient Gets:</span>
                  <span className="text-white text-lg">₹{netAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-shield-alt text-green-500 mr-2"></i>
                Security Features
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• End-to-end encryption</li>
                <li>• Transaction confirmation token</li>
                <li>• Fraud protection enabled</li>
                <li>• Real-time notifications</li>
              </ul>
            </div>

            <div className="flex items-start space-x-3">
              <Checkbox 
                id="terms" 
                checked={termsAccepted}
                onCheckedChange={setTermsAccepted}
                className="mt-1"
              />
              <label htmlFor="terms" className="text-sm text-slate-300">
                I agree to the <span className="text-purple-400 hover:underline cursor-pointer">Terms of Service</span> and confirm this P2P transfer. I understand that this transaction cannot be reversed and the recipient information is correct.
              </label>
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
                onClick={handleConfirmTransfer}
                disabled={!termsAccepted || sendTransferMutation.isPending}
                className="flex-1 bg-purple-500 hover:bg-purple-600"
              >
                {sendTransferMutation.isPending ? "Processing..." : "Confirm Transfer"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
