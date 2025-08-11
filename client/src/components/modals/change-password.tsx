import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface ChangePasswordModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ChangePasswordModal({ open, onOpenChange }: ChangePasswordModalProps) {
  const { changePassword, isChangePasswordLoading } = useAuth();
  
  const [form, setForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (form.newPassword !== form.confirmPassword) {
      return; // Error handling is done in the auth hook
    }

    changePassword(form);
    
    // Reset form on successful submission
    setForm({
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    
    // Close modal on success (handled by the auth hook's success callback)
    onOpenChange(false);
  };

  const handleClose = () => {
    onOpenChange(false);
    setForm({
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setShowPasswords({
      old: false,
      new: false,
      confirm: false,
    });
  };

  const getPasswordStrength = (password: string) => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password)) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    
    if (score === 0) return { strength: 'Very Weak', color: 'bg-red-500', width: '0%' };
    if (score === 1) return { strength: 'Weak', color: 'bg-red-400', width: '20%' };
    if (score === 2) return { strength: 'Fair', color: 'bg-yellow-500', width: '40%' };
    if (score === 3) return { strength: 'Good', color: 'bg-yellow-400', width: '60%' };
    if (score === 4) return { strength: 'Strong', color: 'bg-green-500', width: '80%' };
    return { strength: 'Very Strong', color: 'bg-green-600', width: '100%' };
  };

  const passwordStrength = getPasswordStrength(form.newPassword);
  const passwordsMatch = form.newPassword === form.confirmPassword;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <i className="fas fa-key text-blue-500 mr-2"></i>
            Change Password
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-shield-alt text-blue-500 mr-2"></i>
              Security Guidelines
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• Use at least 8 characters</li>
              <li>• Include uppercase and lowercase letters</li>
              <li>• Add numbers and special characters</li>
              <li>• Avoid common words or personal information</li>
            </ul>
          </div>

          <div>
            <Label htmlFor="old-password" className="text-slate-300">
              Current Password *
            </Label>
            <div className="relative mt-2">
              <Input
                id="old-password"
                type={showPasswords.old ? "text" : "password"}
                placeholder="Enter your current password"
                value={form.oldPassword}
                onChange={(e) => setForm({...form, oldPassword: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white pr-10"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white"
                onClick={() => setShowPasswords({...showPasswords, old: !showPasswords.old})}
              >
                <i className={`fas ${showPasswords.old ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor="new-password" className="text-slate-300">
              New Password *
            </Label>
            <div className="relative mt-2">
              <Input
                id="new-password"
                type={showPasswords.new ? "text" : "password"}
                placeholder="Enter your new password"
                value={form.newPassword}
                onChange={(e) => setForm({...form, newPassword: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white pr-10"
                minLength={6}
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white"
                onClick={() => setShowPasswords({...showPasswords, new: !showPasswords.new})}
              >
                <i className={`fas ${showPasswords.new ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </Button>
            </div>
            
            {form.newPassword && (
              <div className="mt-2">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400">Password Strength:</span>
                  <span className={`font-medium ${
                    passwordStrength.strength === 'Very Strong' || passwordStrength.strength === 'Strong' 
                      ? 'text-green-400' 
                      : passwordStrength.strength === 'Good' || passwordStrength.strength === 'Fair'
                      ? 'text-yellow-400'
                      : 'text-red-400'
                  }`}>
                    {passwordStrength.strength}
                  </span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all ${passwordStrength.color}`}
                    style={{ width: passwordStrength.width }}
                  ></div>
                </div>
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="confirm-password" className="text-slate-300">
              Confirm New Password *
            </Label>
            <div className="relative mt-2">
              <Input
                id="confirm-password"
                type={showPasswords.confirm ? "text" : "password"}
                placeholder="Confirm your new password"
                value={form.confirmPassword}
                onChange={(e) => setForm({...form, confirmPassword: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white pr-10"
                required
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-white"
                onClick={() => setShowPasswords({...showPasswords, confirm: !showPasswords.confirm})}
              >
                <i className={`fas ${showPasswords.confirm ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </Button>
            </div>
            
            {form.confirmPassword && (
              <div className="mt-1">
                {passwordsMatch ? (
                  <p className="text-xs text-green-400 flex items-center">
                    <i className="fas fa-check mr-1"></i>
                    Passwords match
                  </p>
                ) : (
                  <p className="text-xs text-red-400 flex items-center">
                    <i className="fas fa-times mr-1"></i>
                    Passwords don't match
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
            <h4 className="text-white font-medium mb-2 flex items-center">
              <i className="fas fa-exclamation-triangle text-yellow-500 mr-2"></i>
              Important
            </h4>
            <ul className="text-sm text-slate-300 space-y-1">
              <li>• You'll be logged out after changing your password</li>
              <li>• Make sure to remember your new password</li>
              <li>• Update your password manager if you use one</li>
              <li>• Don't share your password with anyone</li>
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
              disabled={
                isChangePasswordLoading || 
                !form.oldPassword || 
                !form.newPassword || 
                !form.confirmPassword ||
                !passwordsMatch ||
                form.newPassword.length < 6
              }
              className="flex-1 bg-blue-500 hover:bg-blue-600"
            >
              {isChangePasswordLoading ? "Changing..." : "Change Password"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
