import { useIsMobile } from "@/hooks/use-mobile";

interface User {
  id: string;
  username: string;
  email: string;
  fullName?: string;
  kycStatus: string;
}

interface HeaderProps {
  user: User;
}

export default function Header({ user }: HeaderProps) {
  const isMobile = useIsMobile();

  const getKycStatusBadge = () => {
    switch (user.kycStatus) {
      case 'approved':
        return (
          <div className="hidden md:flex items-center space-x-2 bg-green-500/10 text-green-500 px-3 py-2 rounded-lg text-sm">
            <i className="fas fa-shield-alt"></i>
            <span>KYC Verified</span>
          </div>
        );
      case 'pending':
        return (
          <div className="hidden md:flex items-center space-x-2 bg-yellow-500/10 text-yellow-500 px-3 py-2 rounded-lg text-sm">
            <i className="fas fa-clock"></i>
            <span>KYC Pending</span>
          </div>
        );
      case 'rejected':
        return (
          <div className="hidden md:flex items-center space-x-2 bg-red-500/10 text-red-500 px-3 py-2 rounded-lg text-sm">
            <i className="fas fa-times-circle"></i>
            <span>KYC Rejected</span>
          </div>
        );
      default:
        return (
          <div className="hidden md:flex items-center space-x-2 bg-slate-500/10 text-slate-400 px-3 py-2 rounded-lg text-sm">
            <i className="fas fa-info-circle"></i>
            <span>KYC Required</span>
          </div>
        );
    }
  };

  const getInitials = () => {
    if (user.fullName) {
      return user.fullName.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return user.username.slice(0, 2).toUpperCase();
  };

  return (
    <header className="bg-slate-800/95 backdrop-blur-sm border-b border-slate-700 px-4 lg:px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className={isMobile ? "ml-12" : ""}>
            <h1 className="text-xl font-semibold text-white">Dashboard</h1>
            <p className="text-sm text-slate-400">
              Welcome back, <span className="text-white">{user.fullName || user.username}</span>
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          {getKycStatusBadge()}
          
          {/* Notifications */}
          <button className="relative text-slate-400 hover:text-white">
            <i className="fas fa-bell text-xl"></i>
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
              2
            </span>
          </button>
          
          {/* User Profile */}
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-green-500 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-white">{getInitials()}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
