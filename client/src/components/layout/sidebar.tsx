import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { useWebSocket } from "@/lib/websocket";

const navigation = [
  { name: "Dashboard", href: "/", icon: "fas fa-home" },
  { name: "Wallet", href: "/wallet", icon: "fas fa-wallet" },
  { name: "P2P Transfer", href: "/p2p", icon: "fas fa-exchange-alt" },
  { name: "Loans", href: "/loans", icon: "fas fa-hand-holding-usd" },
  { name: "Transactions", href: "/transactions", icon: "fas fa-history" },
  { name: "Profile", href: "/profile", icon: "fas fa-user-circle" },
  { name: "Settings", href: "/settings", icon: "fas fa-cog" },
];

const adminNavigation = [
  { name: "Loan Queue", href: "/admin/loans", icon: "fas fa-tasks", badge: 3 },
  { name: "KYC Approvals", href: "/admin/kyc", icon: "fas fa-user-check", badge: 5 },
  { name: "Coupons", href: "/admin/coupons", icon: "fas fa-ticket-alt" },
  { name: "Analytics", href: "/admin/analytics", icon: "fas fa-chart-line" },
];

export default function Sidebar() {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const isMobile = useIsMobile();
  const { user, logout } = useAuth();
  const { lastMessage } = useWebSocket();
  const [elsecoinPrice, setElsecoinPrice] = useState({ price: "847.32", change: "+2.4%" });

  useEffect(() => {
    if (lastMessage?.type === 'price_update') {
      setElsecoinPrice(lastMessage.data);
    }
  }, [lastMessage]);

  useEffect(() => {
    if (isMobile) {
      setIsOpen(false);
    }
  }, [location, isMobile]);

  const closeSidebar = () => setIsOpen(false);
  
  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-slate-800 text-white"
      >
        <i className="fas fa-bars"></i>
      </button>

      {/* Overlay */}
      {isOpen && isMobile && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-800/95 backdrop-blur-sm transform transition-transform duration-300 ease-in-out
        ${isMobile ? (isOpen ? 'translate-x-0' : '-translate-x-full') : 'translate-x-0'}
        lg:static lg:inset-0
      `}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-700">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-green-500 rounded-lg flex items-center justify-center">
              <i className="fas fa-coins text-white text-sm"></i>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-blue-500 to-green-500 bg-clip-text text-transparent">
              ElseCoin
            </span>
          </div>
          {isMobile && (
            <button onClick={closeSidebar} className="text-slate-400 hover:text-white">
              <i className="fas fa-times text-lg"></i>
            </button>
          )}
        </div>
        
        {/* Live Price Chart */}
        <div className="p-4 border-b border-slate-700">
          <div className="bg-slate-850 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-400">ElseCoin Price</span>
              <span className="text-xs text-green-500 flex items-center">
                <i className="fas fa-arrow-up text-xs mr-1"></i>
                {elsecoinPrice.change}
              </span>
            </div>
            <div className="text-lg font-semibold text-white">₹{elsecoinPrice.price}</div>
            <div className="h-12 bg-gradient-to-r from-blue-500/20 to-green-500/20 rounded mt-2 flex items-end justify-center">
              <div className="text-xs text-slate-500">Live Chart</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href}>
                <a className={`
                  flex items-center space-x-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors
                  ${isActive 
                    ? 'bg-blue-500/10 text-blue-500' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-700'
                  }
                `}>
                  <i className={`${item.icon} w-5`}></i>
                  <span>{item.name}</span>
                </a>
              </Link>
            );
          })}
          
          {/* Admin Section */}
          {user?.role === 'admin' && (
            <div className="pt-4 mt-4 border-t border-slate-700">
              <p className="px-4 text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                Admin Panel
              </p>
              {adminNavigation.map((item) => {
                const isActive = location === item.href;
                return (
                  <Link key={item.name} href={item.href}>
                    <a className={`
                      flex items-center space-x-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors
                      ${isActive 
                        ? 'bg-blue-500/10 text-blue-500' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-700'
                      }
                    `}>
                      <i className={`${item.icon} w-5`}></i>
                      <span>{item.name}</span>
                      {item.badge && (
                        <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                          {item.badge}
                        </span>
                      )}
                    </a>
                  </Link>
                );
              })}
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-slate-700">
          <Button
            onClick={() => logout()}
            variant="ghost"
            className="w-full justify-start text-slate-400 hover:text-white"
          >
            <i className="fas fa-sign-out-alt w-5 mr-3"></i>
            Logout
          </Button>
        </div>
      </aside>
    </>
  );
}
