import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import ChangePasswordModal from "@/components/modals/change-password";

export default function Settings() {
  const { user, logout } = useAuth();
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [notifications, setNotifications] = useState({
    email: true,
    push: false,
    sms: false,
    transactions: true,
    security: true,
    marketing: false,
  });

  const handleNotificationChange = (key: string, value: boolean) => {
    setNotifications(prev => ({
      ...prev,
      [key]: value
    }));
  };

  return (
    <div className="space-y-6">
      {/* Security Settings */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <i className="fas fa-shield-alt mr-2 text-blue-500"></i>
            Security Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-white font-medium">Password</h4>
              <p className="text-slate-400 text-sm">Change your account password</p>
            </div>
            <Button
              onClick={() => setShowChangePasswordModal(true)}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Change Password
            </Button>
          </div>

          <Separator className="bg-slate-700" />

          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-white font-medium">Two-Factor Authentication</h4>
              <p className="text-slate-400 text-sm">Add an extra layer of security to your account</p>
            </div>
            <Button
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
              disabled
            >
              Coming Soon
            </Button>
          </div>

          <Separator className="bg-slate-700" />

          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-white font-medium">Login History</h4>
              <p className="text-slate-400 text-sm">View your recent login activity</p>
            </div>
            <Button
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              View History
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <i className="fas fa-bell mr-2 text-green-500"></i>
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="email-notifications" className="text-white font-medium">
                  Email Notifications
                </Label>
                <p className="text-slate-400 text-sm">Receive notifications via email</p>
              </div>
              <Switch
                id="email-notifications"
                checked={notifications.email}
                onCheckedChange={(checked) => handleNotificationChange('email', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="push-notifications" className="text-white font-medium">
                  Push Notifications
                </Label>
                <p className="text-slate-400 text-sm">Receive push notifications in your browser</p>
              </div>
              <Switch
                id="push-notifications"
                checked={notifications.push}
                onCheckedChange={(checked) => handleNotificationChange('push', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="sms-notifications" className="text-white font-medium">
                  SMS Notifications
                </Label>
                <p className="text-slate-400 text-sm">Receive important alerts via SMS</p>
              </div>
              <Switch
                id="sms-notifications"
                checked={notifications.sms}
                onCheckedChange={(checked) => handleNotificationChange('sms', checked)}
              />
            </div>
          </div>

          <Separator className="bg-slate-700" />

          <div className="space-y-4">
            <h4 className="text-white font-medium">Notification Types</h4>
            
            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="transaction-notifications" className="text-white font-medium">
                  Transaction Alerts
                </Label>
                <p className="text-slate-400 text-sm">Get notified of all transactions</p>
              </div>
              <Switch
                id="transaction-notifications"
                checked={notifications.transactions}
                onCheckedChange={(checked) => handleNotificationChange('transactions', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="security-notifications" className="text-white font-medium">
                  Security Alerts
                </Label>
                <p className="text-slate-400 text-sm">Important security notifications</p>
              </div>
              <Switch
                id="security-notifications"
                checked={notifications.security}
                onCheckedChange={(checked) => handleNotificationChange('security', checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label htmlFor="marketing-notifications" className="text-white font-medium">
                  Marketing Updates
                </Label>
                <p className="text-slate-400 text-sm">Promotional offers and updates</p>
              </div>
              <Switch
                id="marketing-notifications"
                checked={notifications.marketing}
                onCheckedChange={(checked) => handleNotificationChange('marketing', checked)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Preferences */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <i className="fas fa-cog mr-2 text-purple-500"></i>
            Account Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label className="text-white font-medium">Language</Label>
              <p className="text-slate-400 text-sm mb-2">Choose your preferred language</p>
              <select className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white">
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="es">Spanish</option>
              </select>
            </div>

            <div>
              <Label className="text-white font-medium">Currency</Label>
              <p className="text-slate-400 text-sm mb-2">Display currency preference</p>
              <select className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white">
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>

            <div>
              <Label className="text-white font-medium">Timezone</Label>
              <p className="text-slate-400 text-sm mb-2">Your local timezone</p>
              <select className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white">
                <option value="Asia/Kolkata">India Standard Time (IST)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">Eastern Time (ET)</option>
              </select>
            </div>

            <div>
              <Label className="text-white font-medium">Date Format</Label>
              <p className="text-slate-400 text-sm mb-2">How dates are displayed</p>
              <select className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white">
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="bg-slate-800 border-red-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <i className="fas fa-exclamation-triangle mr-2 text-red-500"></i>
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
            <h4 className="text-white font-medium mb-2">Account Deactivation</h4>
            <p className="text-slate-400 text-sm mb-4">
              Temporarily disable your account. You can reactivate it anytime by logging in.
            </p>
            <Button
              variant="outline"
              className="border-red-500/50 text-red-400 hover:bg-red-500/10"
            >
              Deactivate Account
            </Button>
          </div>

          <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
            <h4 className="text-white font-medium mb-2">Delete Account</h4>
            <p className="text-slate-400 text-sm mb-4">
              Permanently delete your account and all data. This action cannot be undone.
            </p>
            <Button
              variant="destructive"
              className="bg-red-500 hover:bg-red-600"
            >
              Delete Account
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Session Management */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <i className="fas fa-sign-out-alt mr-2 text-yellow-500"></i>
            Session Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-white font-medium">Current Session</h4>
              <p className="text-slate-400 text-sm">
                Logged in as {user?.email} • Last activity: {user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
              </p>
            </div>
            <Button
              onClick={() => logout()}
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              <i className="fas fa-sign-out-alt mr-2"></i>
              Logout
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Modals */}
      <ChangePasswordModal
        open={showChangePasswordModal}
        onOpenChange={setShowChangePasswordModal}
      />
    </div>
  );
}
