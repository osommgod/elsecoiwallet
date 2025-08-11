import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface ForgotPasswordModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ForgotPasswordModal({ open, onOpenChange }: ForgotPasswordModalProps) {
  const { forgotPassword, isForgotPasswordLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      return;
    }

    forgotPassword(email);
    setIsSubmitted(true);
  };

  const handleClose = () => {
    onOpenChange(false);
    setEmail("");
    setIsSubmitted(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-lock text-yellow-500 mr-2"></i>
            Reset Password
          </DialogTitle>
        </DialogHeader>
        
        {!isSubmitted ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-info-circle text-blue-500 mr-2"></i>
                Password Reset
              </h4>
              <p className="text-sm text-slate-300">
                Enter your email address and we'll send you a new temporary password. 
                You can change it after logging in.
              </p>
            </div>

            <div>
              <Label htmlFor="reset-email" className="text-slate-300">
                Email Address *
              </Label>
              <Input
                id="reset-email"
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white mt-2"
                required
              />
              <p className="text-slate-500 text-xs mt-1">
                Enter the email address associated with your account
              </p>
            </div>

            <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
                Important Notes
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• A new password will be sent to your email</li>
                <li>• Check your spam folder if you don't see the email</li>
                <li>• The new password is temporary - change it after login</li>
                <li>• Contact support if you don't receive the email</li>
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
                disabled={isForgotPasswordLoading || !email}
                className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-slate-900"
              >
                {isForgotPasswordLoading ? "Sending..." : "Reset Password"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-check text-green-500 text-2xl"></i>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">Reset Email Sent!</h3>
              <p className="text-slate-300 text-sm">
                If an account with that email exists, we've sent you a new temporary password.
              </p>
            </div>

            <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-envelope text-green-500 mr-2"></i>
                Next Steps
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• Check your email for the new password</li>
                <li>• Use the new password to log in</li>
                <li>• Change your password immediately after login</li>
                <li>• Update your password manager</li>
              </ul>
            </div>

            <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <h4 className="text-white font-medium mb-2 flex items-center">
                <i className="fas fa-question-circle text-blue-500 mr-2"></i>
                Didn't receive the email?
              </h4>
              <ul className="text-sm text-slate-300 space-y-1">
                <li>• Check your spam/junk folder</li>
                <li>• Make sure the email address is correct</li>
                <li>• Wait a few minutes and try again</li>
                <li>• Contact support for assistance</li>
              </ul>
            </div>

            <Button 
              onClick={handleClose}
              className="w-full bg-blue-500 hover:bg-blue-600"
            >
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
