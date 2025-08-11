import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LoanApplyModal from "@/components/modals/loan-apply";

interface Loan {
  id: string;
  amount: string;
  termMonths: number;
  interestRate: string;
  totalRepayment: string;
  status: string;
  appliedAt: string;
  approvedAt?: string;
  dueDate?: string;
  repaidAt?: string;
}

export default function Loans() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showLoanModal, setShowLoanModal] = useState(false);

  const { data: loans = [], isLoading } = useQuery<Loan[]>({
    queryKey: ['/api/v1/loans'],
    queryFn: () => apiGet('/api/v1/loans'),
  });

  const { data: activeLoans = [] } = useQuery<Loan[]>({
    queryKey: ['/api/v1/loans/active'],
    queryFn: () => apiGet('/api/v1/loans/active'),
  });

  const repayLoanMutation = useMutation({
    mutationFn: (loanId: string) => apiPost(`/api/v1/loans/${loanId}/repay`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/loans'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/loans/active'] });
      queryClient.invalidateQueries({ queryKey: ['/api/v1/users/me'] });
      toast({
        title: "Loan repaid successfully",
        description: "Your loan has been repaid and marked as completed.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Repayment failed",
        description: error.message || "Failed to process loan repayment",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffInDays = Math.floor((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diffInDays;
  };

  const getStatusBadge = (status: string) => {
    const variants: { [key: string]: "default" | "secondary" | "destructive" | "outline" } = {
      pending: "outline",
      approved: "default",
      active: "default",
      repaid: "secondary",
      defaulted: "destructive",
      rejected: "destructive"
    };
    
    const colors: { [key: string]: string } = {
      pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
      approved: "bg-blue-500/10 text-blue-500 border-blue-500/20",
      active: "bg-green-500/10 text-green-500 border-green-500/20",
      repaid: "bg-gray-500/10 text-gray-400 border-gray-500/20",
      defaulted: "bg-red-500/10 text-red-500 border-red-500/20",
      rejected: "bg-red-500/10 text-red-500 border-red-500/20"
    };

    return (
      <Badge variant={variants[status] || "outline"} className={colors[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const handleRepayLoan = (loanId: string, amount: string) => {
    const elsecoinPrice = 847.32; // TODO: Get from real-time API
    const requiredElsecoin = parseFloat(amount) / elsecoinPrice;
    const userElsecoin = parseFloat(user?.elsecoinBalance || '0');

    if (userElsecoin < requiredElsecoin) {
      toast({
        title: "Insufficient ElseCoin balance",
        description: `You need ${requiredElsecoin.toFixed(8)} ElseCoin to repay this loan. Current balance: ${userElsecoin.toFixed(8)} ElseCoin.`,
        variant: "destructive",
      });
      return;
    }

    if (window.confirm(`Repay loan with ${requiredElsecoin.toFixed(8)} ElseCoin (₹${amount})?`)) {
      repayLoanMutation.mutate(loanId);
    }
  };

  const activeLoansTotal = activeLoans.reduce((sum, loan) => sum + parseFloat(loan.totalRepayment), 0);
  const repaidLoansCount = loans.filter(loan => loan.status === 'repaid').length;

  return (
    <div className="space-y-6">
      {/* Loan Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-hand-holding-usd text-blue-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Active Loans</p>
              <p className="text-2xl font-bold text-white">{activeLoans.length}</p>
              <p className="text-sm text-slate-500">₹{activeLoansTotal.toFixed(2)} total</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-check-circle text-green-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Repaid Loans</p>
              <p className="text-2xl font-bold text-white">{repaidLoansCount}</p>
              <p className="text-sm text-slate-500">Successfully completed</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-percentage text-yellow-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Interest Rate</p>
              <p className="text-2xl font-bold text-white">7%</p>
              <p className="text-sm text-slate-500">Per annum</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Apply for New Loan */}
      <Card className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-blue-500/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Need a loan?</h3>
              <p className="text-slate-400">Apply for a loan with competitive interest rates and flexible terms.</p>
              <div className="flex items-center space-x-4 mt-2 text-sm text-slate-300">
                <span>• 7% annual interest</span>
                <span>• Quick approval</span>
                <span>• Flexible terms</span>
              </div>
            </div>
            <Button 
              onClick={() => setShowLoanModal(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white"
            >
              <i className="fas fa-plus mr-2"></i>
              Apply for Loan
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Loans List */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">My Loans</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="active" className="w-full">
            <TabsList className="grid w-full grid-cols-4 bg-slate-700">
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="repaid">Repaid</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>
            
            <TabsContent value="active" className="mt-6">
              {activeLoans.length === 0 ? (
                <div className="text-center py-12">
                  <i className="fas fa-hand-holding-usd text-4xl text-slate-500 mb-4"></i>
                  <p className="text-slate-400 text-lg">No active loans</p>
                  <p className="text-slate-500 text-sm">Apply for a loan to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeLoans.map((loan) => {
                    const daysUntilDue = loan.dueDate ? getDaysUntilDue(loan.dueDate) : null;
                    const isOverdue = daysUntilDue !== null && daysUntilDue < 0;
                    
                    return (
                      <div key={loan.id} className="p-6 bg-slate-850 rounded-lg border border-slate-700">
                        <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-3">
                              <h3 className="text-lg font-semibold text-white">₹{parseFloat(loan.amount).toFixed(2)}</h3>
                              {getStatusBadge(loan.status)}
                              {daysUntilDue !== null && (
                                <Badge variant={isOverdue ? "destructive" : daysUntilDue <= 15 ? "outline" : "secondary"}>
                                  {isOverdue ? `Overdue by ${Math.abs(daysUntilDue)} days` : `Due in ${daysUntilDue} days`}
                                </Badge>
                              )}
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <span className="text-slate-400">Term:</span>
                                <p className="text-white">{loan.termMonths} months</p>
                              </div>
                              <div>
                                <span className="text-slate-400">Interest Rate:</span>
                                <p className="text-white">{parseFloat(loan.interestRate).toFixed(1)}% p.a.</p>
                              </div>
                              <div>
                                <span className="text-slate-400">Total Repayment:</span>
                                <p className="text-white font-semibold">₹{parseFloat(loan.totalRepayment).toFixed(2)}</p>
                              </div>
                              <div>
                                <span className="text-slate-400">Due Date:</span>
                                <p className="text-white">{loan.dueDate ? formatDate(loan.dueDate) : 'N/A'}</p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex flex-col space-y-2">
                            <Button
                              onClick={() => handleRepayLoan(loan.id, loan.totalRepayment)}
                              disabled={repayLoanMutation.isPending}
                              className="bg-green-500 hover:bg-green-600 text-white"
                            >
                              {repayLoanMutation.isPending ? "Processing..." : "Repay Now"}
                            </Button>
                            <p className="text-xs text-slate-400 text-center">
                              Requires {(parseFloat(loan.totalRepayment) / 847.32).toFixed(8)} ElseCoin
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="pending" className="mt-6">
              <div className="space-y-4">
                {loans.filter(loan => loan.status === 'pending').length === 0 ? (
                  <div className="text-center py-12">
                    <i className="fas fa-clock text-4xl text-slate-500 mb-4"></i>
                    <p className="text-slate-400 text-lg">No pending loan applications</p>
                  </div>
                ) : (
                  loans.filter(loan => loan.status === 'pending').map((loan) => (
                    <div key={loan.id} className="p-6 bg-slate-850 rounded-lg border border-slate-700">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="text-lg font-semibold text-white">₹{parseFloat(loan.amount).toFixed(2)}</h3>
                            {getStatusBadge(loan.status)}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="text-slate-400">Term:</span>
                              <p className="text-white">{loan.termMonths} months</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Applied:</span>
                              <p className="text-white">{formatDate(loan.appliedAt)}</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Total Repayment:</span>
                              <p className="text-white font-semibold">₹{parseFloat(loan.totalRepayment).toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <p className="text-slate-400 text-sm">Awaiting approval</p>
                          <i className="fas fa-clock text-yellow-500 text-2xl mt-2"></i>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="repaid" className="mt-6">
              <div className="space-y-4">
                {loans.filter(loan => loan.status === 'repaid').length === 0 ? (
                  <div className="text-center py-12">
                    <i className="fas fa-check-circle text-4xl text-slate-500 mb-4"></i>
                    <p className="text-slate-400 text-lg">No repaid loans yet</p>
                  </div>
                ) : (
                  loans.filter(loan => loan.status === 'repaid').map((loan) => (
                    <div key={loan.id} className="p-6 bg-slate-850 rounded-lg border border-slate-700">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="text-lg font-semibold text-white">₹{parseFloat(loan.amount).toFixed(2)}</h3>
                            {getStatusBadge(loan.status)}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-slate-400">Term:</span>
                              <p className="text-white">{loan.termMonths} months</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Applied:</span>
                              <p className="text-white">{formatDate(loan.appliedAt)}</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Repaid:</span>
                              <p className="text-white">{loan.repaidAt ? formatDate(loan.repaidAt) : 'N/A'}</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Total Paid:</span>
                              <p className="text-white font-semibold">₹{parseFloat(loan.totalRepayment).toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <i className="fas fa-check-circle text-green-500 text-2xl"></i>
                          <p className="text-green-500 text-sm mt-1">Completed</p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="all" className="mt-6">
              {isLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse p-6 bg-slate-850 rounded-lg">
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <div className="h-6 bg-slate-700 rounded w-24"></div>
                          <div className="h-5 bg-slate-700 rounded w-16"></div>
                        </div>
                        <div className="grid grid-cols-4 gap-4">
                          <div className="h-4 bg-slate-700 rounded"></div>
                          <div className="h-4 bg-slate-700 rounded"></div>
                          <div className="h-4 bg-slate-700 rounded"></div>
                          <div className="h-4 bg-slate-700 rounded"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : loans.length === 0 ? (
                <div className="text-center py-12">
                  <i className="fas fa-hand-holding-usd text-4xl text-slate-500 mb-4"></i>
                  <p className="text-slate-400 text-lg">No loans yet</p>
                  <p className="text-slate-500 text-sm">Apply for your first loan to get started</p>
                  <Button 
                    onClick={() => setShowLoanModal(true)}
                    className="mt-4 bg-blue-500 hover:bg-blue-600"
                  >
                    Apply Now
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {loans.map((loan) => (
                    <div key={loan.id} className="p-6 bg-slate-850 rounded-lg border border-slate-700">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center space-x-3">
                            <h3 className="text-lg font-semibold text-white">₹{parseFloat(loan.amount).toFixed(2)}</h3>
                            {getStatusBadge(loan.status)}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-slate-400">Term:</span>
                              <p className="text-white">{loan.termMonths} months</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Applied:</span>
                              <p className="text-white">{formatDate(loan.appliedAt)}</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Interest:</span>
                              <p className="text-white">{parseFloat(loan.interestRate).toFixed(1)}% p.a.</p>
                            </div>
                            <div>
                              <span className="text-slate-400">Total Repayment:</span>
                              <p className="text-white font-semibold">₹{parseFloat(loan.totalRepayment).toFixed(2)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Loan Application Modal */}
      <LoanApplyModal open={showLoanModal} onOpenChange={setShowLoanModal} />
    </div>
  );
}
