import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiPost } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface KycSubmission {
  id: string;
  fullName: string;
  panNumber: string;
  aadhaarNumber: string;
  address: string;
  status: string;
}

interface KycUpdateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  existingKyc?: KycSubmission | null;
}

export default function KycUpdateModal({ open, onOpenChange, onSuccess, existingKyc }: KycUpdateModalProps) {
  const { toast } = useToast();
  
  const [form, setForm] = useState({
    fullName: existingKyc?.fullName || "",
    panNumber: existingKyc?.panNumber || "",
    aadhaarNumber: existingKyc?.aadhaarNumber || "",
    address: existingKyc?.address || "",
  });

  const submitKycMutation = useMutation({
    mutationFn: (data: any) => apiPost('/api/v1/kyc/submit', data),
    onSuccess: () => {
      onSuccess();
      toast({
        title: "KYC submitted successfully",
        description: "Your KYC documents have been submitted for review. You'll be notified once processed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "KYC submission failed",
        description: error.message || "Failed to submit KYC documents",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!form.fullName || !form.panNumber || !form.aadhaarNumber || !form.address) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // PAN number validation (basic format check)
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(form.panNumber.toUpperCase())) {
      toast({
        title: "Invalid PAN number",
        description: "Please enter a valid PAN number (e.g., ABCDE1234F)",
        variant: "destructive",
      });
      return;
    }

    // Aadhaar number validation (basic format check)
    const aadhaarRegex = /^[0-9]{12}$/;
    if (!aadhaarRegex.test(form.aadhaarNumber.replace(/\s/g, ''))) {
      toast({
        title: "Invalid Aadhaar number",
        description: "Please enter a valid 12-digit Aadhaar number",
        variant: "destructive",
      });
      return;
    }

    submitKycMutation.mutate({
      fullName: form.fullName.trim(),
      panNumber: form.panNumber.toUpperCase().trim(),
      aadhaarNumber: form.aadhaarNumber.replace(/\s/g, '').trim(),
      address: form.address.trim(),
    });
  };

  const handleClose = () => {
    onOpenChange(false);
    // Reset form to existing KYC data or empty
    setForm({
      fullName: existingKyc?.fullName || "",
      panNumber: existingKyc?.panNumber || "",
      aadhaarNumber: existingKyc?.aadhaarNumber || "",
      address: existingKyc?.address || "",
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-id-card text-blue-500 mr-2"></i>
            {existingKyc ? 'Update KYC' : 'Submit KYC'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-info-circle text-blue-500 mr-2"></i>
              KYC Verification
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• All information must match your official documents</li>
              <li>• KYC verification is required for full access</li>
              <li>• Review typically takes 24-48 hours</li>
              <li>• Ensure all details are accurate and complete</li>
            </ul>
          </div>

          <div>
            <Label htmlFor="full-name" className="text-slate-300">
              Full Name (as per PAN Card) *
            </Label>
            <Input
              id="full-name"
              type="text"
              placeholder="Enter your full name"
              value={form.fullName}
              onChange={(e) => setForm({...form, fullName: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              required
            />
          </div>

          <div>
            <Label htmlFor="pan-number" className="text-slate-300">
              PAN Number *
            </Label>
            <Input
              id="pan-number"
              type="text"
              placeholder="ABCDE1234F"
              value={form.panNumber}
              onChange={(e) => setForm({...form, panNumber: e.target.value.toUpperCase()})}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              maxLength={10}
              required
            />
            <p className="text-slate-500 text-xs mt-1">
              Enter your 10-character PAN number
            </p>
          </div>

          <div>
            <Label htmlFor="aadhaar-number" className="text-slate-300">
              Aadhaar Number *
            </Label>
            <Input
              id="aadhaar-number"
              type="text"
              placeholder="1234 5678 9012"
              value={form.aadhaarNumber}
              onChange={(e) => {
                // Format Aadhaar number with spaces
                const value = e.target.value.replace(/\D/g, '');
                const formatted = value.replace(/(\d{4})(\d{4})(\d{4})/, '$1 $2 $3');
                setForm({...form, aadhaarNumber: formatted});
              }}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              maxLength={14}
              required
            />
            <p className="text-slate-500 text-xs mt-1">
              Enter your 12-digit Aadhaar number
            </p>
          </div>

          <div>
            <Label htmlFor="address" className="text-slate-300">
              Residential Address *
            </Label>
            <Textarea
              id="address"
              placeholder="Enter your complete residential address"
              value={form.address}
              onChange={(e) => setForm({...form, address: e.target.value})}
              className="bg-slate-700 border-slate-600 text-white mt-2"
              rows={3}
              required
            />
            <p className="text-slate-500 text-xs mt-1">
              Include street, city, state, and PIN code
            </p>
          </div>

          <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
              Important Notes
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Ensure all information matches your official documents</li>
              <li>• Providing false information may result in account suspension</li>
              <li>• You can update your KYC information if needed</li>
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
              disabled={submitKycMutation.isPending}
              className="flex-1 bg-blue-500 hover:bg-blue-600"
            >
              {submitKycMutation.isPending ? "Submitting..." : "Submit KYC"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
