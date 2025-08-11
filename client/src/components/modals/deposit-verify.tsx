import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPost } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface DepositVerifyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function DepositVerifyModal({ open, onOpenChange }: DepositVerifyModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [form, setForm] = useState({
    amount: "",
    txHash: "",
    screenshot: "",
  });

  const depositMutation = useMutation({
    mutationFn: (data: any) => apiPost('/api/v1/transactions/deposit-verify', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/users/me'] });
      onOpenChange(false);
      setForm({ amount: "", txHash: "", screenshot: "" });
      toast({
        title: "Deposit submitted",
        description: "Your deposit has been submitted for verification. You'll be notified once it's processed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Deposit submission failed",
        description: error.message || "Failed to submit deposit verification",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.amount || !form.txHash) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const metadata: any = {};
    if (form.screenshot) {
      metadata.screenshot = form.screenshot;
    }

    depositMutation.mutate({
      amount: form.amount,
      txHash: form.txHash,
      metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-plus text-green-500 mr-2"></i>
            Verify Deposit
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-info-circle text-blue-500 mr-2"></i>
              Deposit Instructions
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Transfer funds to our designated crypto wallet</li>
              <li>• Copy the transaction hash from your wallet</li>
              <li>• Submit this form with transaction details</li>
              <li>• Verification typically takes 1-2 hours</li>
            </ul>
          </div>

          <div>
            <Label htmlFor="deposit-amount" className="text-slate-300">
              Deposit Amount (INR) *
            </Label>
            <Input
              id="deposit-amount"
              type="number"
              placeholder="Enter the amount you deposited"
              value={form.amount}
              onChange={(e) => setForm({...form, amount: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              min="1"
              step="0.01"
              required
            />
          </div>

          <div>
            <Label htmlFor="tx-hash" className="text-slate-300">
              Transaction Hash/ID *
            </Label>
            <Input
              id="tx-hash"
              type="text"
              placeholder="Enter the crypto transaction hash"
              value={form.txHash}
              onChange={(e) => setForm({...form, txHash: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              required
            />
            <p className="text-slate-500 text-xs mt-1">
              Find this in your wallet's transaction history
            </p>
          </div>

          <div>
            <Label htmlFor="screenshot" className="text-slate-300">
              Screenshot/Notes (Optional)
            </Label>
            <Textarea
              id="screenshot"
              placeholder="Add any additional notes or upload screenshot link..."
              value={form.screenshot}
              onChange={(e) => setForm({...form, screenshot: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              rows={3}
            />
            <p className="text-slate-500 text-xs mt-1">
              You can paste an image link or add notes to help with verification
            </p>
          </div>

          <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
              Important Notes
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Double-check all details before submitting</li>
              <li>• Incorrect information may delay verification</li>
              <li>• You'll receive an email notification once verified</li>
              <li>• Contact support if you need assistance</li>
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
              disabled={depositMutation.isPending || !form.amount || !form.txHash}
              className="flex-1 bg-green-500 hover:bg-green-600"
            >
              {depositMutation.isPending ? "Submitting..." : "Submit for Verification"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
