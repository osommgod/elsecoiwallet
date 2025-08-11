import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import KycUpdateModal from "@/components/modals/kyc-update";
import AddAccountModal from "@/components/modals/add-account";

interface UserAccount {
  id: string;
  type: string;
  accountData: any;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

interface KycSubmission {
  id: string;
  fullName: string;
  panNumber: string;
  aadhaarNumber: string;
  address: string;
  status: string;
  submittedAt: string;
  reviewedAt?: string;
  notes?: string;
}

export default function Profile() {
  const { user } = useAuth();
  const [showKycModal, setShowKycModal] = useState(false);
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);

  const { data: userAccounts = [], isLoading: accountsLoading, refetch: refetchAccounts } = useQuery<UserAccount[]>({
    queryKey: ['/api/v1/accounts'],
    queryFn: () => apiGet('/api/v1/accounts'),
  });

  const { data: kycStatus, isLoading: kycLoading, refetch: refetchKyc } = useQuery<KycSubmission | null>({
    queryKey: ['/api/v1/kyc/status'],
    queryFn: () => apiGet('/api/v1/kyc/status'),
    retry: false,
  });

  const getKycStatusBadge = (status: string) => {
    const variants = {
      pending: "bg-yellow-500/20 text-yellow-500 border-yellow-500/20",
      approved: "bg-green-500/20 text-green-500 border-green-500/20",
      rejected: "bg-red-500/20 text-red-500 border-red-500/20",
    };
    
    return (
      <Badge className={`px-3 py-1 text-sm border ${variants[status as keyof typeof variants] || variants.pending}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'bank': return 'fas fa-university text-blue-500';
      case 'usdt': return 'fas fa-wallet text-green-500';
      case 'upi': return 'fas fa-mobile-alt text-purple-500';
      default: return 'fas fa-credit-card text-slate-400';
    }
  };

  const getAccountDisplayName = (account: UserAccount) => {
    switch (account.type) {
      case 'bank':
        return account.accountData.bankName || 'Bank Account';
      case 'usdt':
        return `USDT (${account.accountData.network || 'Unknown'})`;
      case 'upi':
        return 'UPI Account';
      default:
        return 'Account';
    }
  };

  const getAccountDetails = (account: UserAccount) => {
    switch (account.type) {
      case 'bank':
        return `****${account.accountData.accountNumber?.slice(-4) || '****'}`;
      case 'usdt':
        return `${account.accountData.address?.slice(0, 6)}...${account.accountData.address?.slice(-4)}`;
      case 'upi':
        return account.accountData.upiId;
      default:
        return 'N/A';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getInitials = () => {
    if (user?.fullName) {
      return user.fullName.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return user?.username.slice(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-6">
      {/* Profile Header */}
      <Card className="bg-slate-800 border-slate-700">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center space-y-4 md:space-y-0 md:space-x-6">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <span className="text-2xl font-bold text-white">{getInitials()}</span>
            </div>
            
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-white mb-2">
                {user?.fullName || user?.username}
              </h2>
              <p className="text-slate-400 mb-3">{user?.email}</p>
              
              <div className="flex flex-wrap items-center gap-3">
                {user?.role === 'admin' && (
                  <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/20">
                    <i className="fas fa-shield-alt mr-1"></i>
                    Administrator
                  </Badge>
                )}
                {getKycStatusBadge(user?.kycStatus || 'pending')}
                <Badge className="bg-slate-600/20 text-slate-300 border-slate-600/20">
                  Member since {formatDate(user?.createdAt || '')}
                </Badge>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-sm text-slate-400">Last Login</p>
              <p className="text-white">
                {user?.lastLogin ? formatDate(user.lastLogin) : 'Never'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* KYC Information */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-white flex items-center">
                <i className="fas fa-id-card mr-2 text-blue-500"></i>
                KYC Verification
              </CardTitle>
              <Button
                onClick={() => setShowKycModal(true)}
                variant="outline"
                size="sm"
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                {kycStatus ? 'Update KYC' : 'Submit KYC'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {kycLoading ? (
              <div className="space-y-3">
                <div className="animate-pulse">
                  <div className="h-4 bg-slate-700 rounded w-1/2 mb-2"></div>
                  <div className="h-3 bg-slate-700 rounded w-3/4"></div>
                </div>
              </div>
            ) : kycStatus ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Status:</span>
                  {getKycStatusBadge(kycStatus.status)}
                </div>
                
                <Separator className="bg-slate-700" />
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Full Name:</span>
                    <span className="text-white">{kycStatus.fullName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">PAN Number:</span>
                    <span className="text-white">****{kycStatus.panNumber.slice(-4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Aadhaar Number:</span>
                    <span className="text-white">****{kycStatus.aadhaarNumber.slice(-4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Submitted:</span>
                    <span className="text-white">{formatDate(kycStatus.submittedAt)}</span>
                  </div>
                  
                  {kycStatus.reviewedAt && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Reviewed:</span>
                      <span className="text-white">{formatDate(kycStatus.reviewedAt)}</span>
                    </div>
                  )}
                  
                  {kycStatus.notes && (
                    <div>
                      <span className="text-slate-400 block mb-1">Notes:</span>
                      <p className="text-white text-sm bg-slate-850 p-3 rounded-lg">
                        {kycStatus.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <i className="fas fa-id-card text-4xl text-slate-500 mb-4"></i>
                <p className="text-slate-400 mb-2">KYC verification required</p>
                <p className="text-slate-500 text-sm">Submit your documents to verify your identity</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Account Settings */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <i className="fas fa-cog mr-2 text-green-500"></i>
              Account Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-slate-850 rounded-lg">
              <h4 className="text-white font-medium mb-2">Security</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Password:</span>
                  <Button variant="link" className="text-blue-400 hover:text-blue-300 p-0 h-auto">
                    Change Password
                  </Button>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Two-Factor Auth:</span>
                  <span className="text-slate-500">Not enabled</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-850 rounded-lg">
              <h4 className="text-white font-medium mb-2">Account Information</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Username:</span>
                  <span className="text-white">{user?.username}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Email:</span>
                  <span className="text-white">{user?.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Account Type:</span>
                  <span className="text-white capitalize">{user?.role}</span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-850 rounded-lg">
              <h4 className="text-white font-medium mb-2">Preferences</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Language:</span>
                  <span className="text-white">English</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Currency:</span>
                  <span className="text-white">INR (₹)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Notifications:</span>
                  <span className="text-green-500">Enabled</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Linked Accounts */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center">
              <i className="fas fa-link mr-2 text-purple-500"></i>
              Linked Accounts
            </CardTitle>
            <Button
              onClick={() => setShowAddAccountModal(true)}
              className="bg-blue-500 hover:bg-blue-600"
            >
              <i className="fas fa-plus mr-2"></i>
              Add Account
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {accountsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center space-x-4 p-4 bg-slate-850 rounded-lg">
                  <div className="w-12 h-12 bg-slate-700 rounded-lg"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                    <div className="h-3 bg-slate-700 rounded w-1/2"></div>
                  </div>
                  <div className="w-20 h-6 bg-slate-700 rounded"></div>
                </div>
              ))}
            </div>
          ) : userAccounts.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-plus-circle text-4xl text-slate-500 mb-4"></i>
              <p className="text-slate-400 text-lg">No accounts linked</p>
              <p className="text-slate-500 text-sm mb-4">Add bank accounts, USDT wallets, or UPI IDs for easy transactions</p>
              <Button
                onClick={() => setShowAddAccountModal(true)}
                className="bg-blue-500 hover:bg-blue-600"
              >
                Add First Account
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {userAccounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between p-4 bg-slate-850 rounded-lg hover:bg-slate-700/50 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-slate-700 rounded-lg flex items-center justify-center">
                      <i className={getAccountIcon(account.type)}></i>
                    </div>
                    <div>
                      <p className="text-white font-medium">{getAccountDisplayName(account)}</p>
                      <p className="text-slate-400 text-sm">{getAccountDetails(account)}</p>
                      <p className="text-slate-500 text-xs">Added {formatDate(account.createdAt)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Badge className={account.isVerified ? 
                      "bg-green-500/20 text-green-500 border-green-500/20" : 
                      "bg-yellow-500/20 text-yellow-500 border-yellow-500/20"
                    }>
                      {account.isVerified ? 'Verified' : 'Pending'}
                    </Badge>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-slate-600 text-slate-400 hover:text-white hover:bg-slate-700"
                    >
                      <i className="fas fa-edit"></i>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <KycUpdateModal 
        open={showKycModal} 
        onOpenChange={setShowKycModal}
        onSuccess={() => {
          refetchKyc();
          setShowKycModal(false);
        }}
        existingKyc={kycStatus}
      />
      
      <AddAccountModal 
        open={showAddAccountModal} 
        onOpenChange={setShowAddAccountModal}
        onSuccess={() => {
          refetchAccounts();
          setShowAddAccountModal(false);
        }}
      />
    </div>
  );
}
