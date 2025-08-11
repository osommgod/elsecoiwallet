import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiPost, apiGet } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

interface LoanApplyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface Loan {
  id: string;
  status: string;
}

export default function LoanApplyModal({ open, onOpenChange }: LoanApplyModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [form, setForm] = useState({
    amount: "",
    termMonths: "",
  });

  // Get user's loan history to check eligibility for 12-month terms
  const { data: userLoans = [] } = useQuery<Loan[]>({
    queryKey: ['/api/v1/loans'],
    queryFn: () => apiGet('/api/v1/loans'),
    enabled: open,
  });

  const applyLoanMutation = useMutation({
    mutationFn: (data: any) => apiPost('/api/v1/loans/apply', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/loans'] });
      onOpenChange(false);
      setForm({ amount: "", termMonths: "" });
      toast({
        title: "Loan application submitted",
        description: "Your loan application has been submitted and is pending admin approval.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Loan application failed",
        description: error.message || "Failed to submit loan application",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.amount || !form.termMonths) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const amount = parseFloat(form.amount);
    if (amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Loan amount must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    applyLoanMutation.mutate({
      amount: form.amount,
      termMonths: parseInt(form.termMonths),
      interestRate: "7.00"
    });
  };

  const calculateTotalRepayment = () => {
    if (!form.amount || !form.termMonths) return 0;
    
    const principal = parseFloat(form.amount);
    const rate = 0.07; // 7% annual interest
    const timeInYears = parseInt(form.termMonths) / 12;
    const totalRepayment = principal * (1 + (rate * timeInYears));
    
    return totalRepayment;
  };

  const getInterestAmount = () => {
    if (!form.amount) return 0;
    return calculateTotalRepayment() - parseFloat(form.amount);
  };

  // Check eligibility for 12-month loans
  const successfulLoans = userLoans.filter(loan => loan.status === 'repaid').length;
  const canApplyFor12Months = successfulLoans >= 2;

  const termOptions = [
    { value: "3", label: "3 months", available: true },
    { value: "6", label: "6 months", available: true },
    { 
      value: "12", 
      label: "12 months", 
      available: canApplyFor12Months,
      restriction: !canApplyFor12Months ? "Requires 2 successful loan repayments" : null
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-hand-holding-usd text-yellow-500 mr-2"></i>
            Apply for Loan
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-info-circle text-blue-500 mr-2"></i>
              Loan Information
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Interest rate: 7% per annum (simple interest)</li>
              <li>• No EMI - Full repayment at maturity</li>
              <li>• Quick approval process</li>
              <li>• Collateral-based lending</li>
            </ul>
          </div>

          <div>
            <Label htmlFor="loan-amount" className="text-slate-300">
              Loan Amount (INR) *
            </Label>
            <Input
              id="loan-amount"
              type="number"
              placeholder="Enter loan amount"
              value={form.amount}
              onChange={(e) => setForm({...form, amount: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              min="1000"
              step="1000"
              required
            />
            <p className="text-slate-500 text-xs mt-1">
              Minimum loan amount: ₹1,000
            </p>
          </div>

          <div>
            <Label className="text-slate-300">Repayment Term *</Label>
            <RadioGroup
              value={form.termMonths}
              onValueChange={(value) => setForm({...form, termMonths: value})}
              className="mt-2"
            >
              {termOptions.map((option) => (
                <div key={option.value} className="flex items-center space-x-2">
                  <RadioGroupItem 
                    value={option.value} 
                    id={`term-${option.value}`}
                    disabled={!option.available}
                    className="text-blue-500"
                  />
                  <Label 
                    htmlFor={`term-${option.value}`} 
                    className={`${option.available ? 'text-slate-300' : 'text-slate-500'} cursor-pointer`}
                  >
                    {option.label}
                    {option.restriction && (
                      <span className="text-xs text-slate-500 block">
                        {option.restriction}
                      </span>
                    )}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {form.amount && form.termMonths && (
            <div className="p-4 bg-slate-850 rounded-lg">
              <h4 className="text-white font-medium mb-3">Loan Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Principal Amount:</span>
                  <span className="text-white">₹{parseFloat(form.amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Term:</span>
                  <span className="text-white">{form.termMonths} months</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Interest Rate:</span>
                  <span className="text-white">7% per annum</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Interest Amount:</span>
                  <span className="text-white">₹{getInterestAmount().toFixed(2)}</span>
                </div>
                <Separator className="bg-slate-700" />
                <div className="flex justify-between font-semibold">
                  <span className="text-slate-300">Total Repayment:</span>
                  <span className="text-white text-lg">₹{calculateTotalRepayment().toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
              Loan Terms & Conditions
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Loan approval is subject to admin review</li>
              <li>• Repayment in full is required at maturity</li>
              <li>• Late payments may result in additional charges</li>
              <li>• Your ElseCoin balance may be used as collateral</li>
              <li>• First 2 loans are limited to 3 or 6 month terms</li>
            </ul>
          </div>

          {!canApplyFor12Months && (
            <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-lock text-blue-500 mr-2"></i>
                Unlock 12-Month Terms
              </h4>
              <p className="text-sm text-slate-300">
                Successfully repay 2 loans to unlock 12-month loan terms. 
                You currently have {successfulLoans} successful repayment{successfulLoans !== 1 ? 's' : ''}.
              </p>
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
              disabled={applyLoanMutation.isPending || !form.amount || !form.termMonths}
              className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-slate-900"
            >
              {applyLoanMutation.isPending ? "Submitting..." : "Apply for Loan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
