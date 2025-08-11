import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Loan {
  id: string;
  amount: string;
  termMonths: number;
  interestRate: string;
  totalRepayment: string;
  status: string;
  appliedAt: string;
  user?: {
    id: string;
    username: string;
    email: string;
    fullName?: string;
  };
}

export default function LoanQueue() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [approvalNotes, setApprovalNotes] = useState("");
  const [rejectionNotes, setRejectionNotes] = useState("");

  const { data: pendingLoans = [], isLoading } = useQuery<Loan[]>({
    queryKey: ['/api/v1/admin/loans/queue'],
    queryFn: () => apiGet('/api/v1/admin/loans/queue'),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const approveLoanMutation = useMutation({
    mutationFn: (loanId: string) => apiPost(`/api/v1/admin/loans/${loanId}/approve`, { notes: approvalNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/admin/loans/queue'] });
      setShowDetailsModal(false);
      setSelectedLoan(null);
      setApprovalNotes("");
      toast({
        title: "Loan approved",
        description: "The loan has been approved and the user has been notified.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Approval failed",
        description: error.message || "Failed to approve loan",
        variant: "destructive",
      });
    },
  });

  const rejectLoanMutation = useMutation({
    mutationFn: (loanId: string) => apiPost(`/api/v1/admin/loans/${loanId}/reject`, { notes: rejectionNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/admin/loans/queue'] });
      setShowDetailsModal(false);
      setSelectedLoan(null);
      setRejectionNotes("");
      toast({
        title: "Loan rejected",
        description: "The loan has been rejected and the user has been notified.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Rejection failed",
        description: error.message || "Failed to reject loan",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getDaysAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    return diffInDays;
  };

  const handleLoanDetails = (loan: Loan) => {
    setSelectedLoan(loan);
    setShowDetailsModal(true);
  };

  const handleApproveLoan = () => {
    if (selectedLoan) {
      approveLoanMutation.mutate(selectedLoan.id);
    }
  };

  const handleRejectLoan = () => {
    if (selectedLoan) {
      rejectLoanMutation.mutate(selectedLoan.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-clock text-yellow-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Pending Loans</p>
              <p className="text-2xl font-bold text-white">{pendingLoans.length}</p>
              <p className="text-sm text-slate-500">Awaiting review</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-exclamation-triangle text-red-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Urgent Review</p>
              <p className="text-2xl font-bold text-white">
                {pendingLoans.filter(loan => getDaysAgo(loan.appliedAt) >= 2).length}
              </p>
              <p className="text-sm text-slate-500">Over 2 days old</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-rupee-sign text-blue-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Amount</p>
              <p className="text-2xl font-bold text-white">
                ₹{pendingLoans.reduce((sum, loan) => sum + parseFloat(loan.amount), 0).toFixed(2)}
              </p>
              <p className="text-sm text-slate-500">In queue</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-chart-line text-green-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Avg. Amount</p>
              <p className="text-2xl font-bold text-white">
                ₹{pendingLoans.length > 0 ? (pendingLoans.reduce((sum, loan) => sum + parseFloat(loan.amount), 0) / pendingLoans.length).toFixed(2) : '0.00'}
              </p>
              <p className="text-sm text-slate-500">Per loan</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Loan Queue */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center">
              <i className="fas fa-tasks mr-2 text-blue-500"></i>
              Loan Application Queue
            </CardTitle>
            <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/20">
              {pendingLoans.length} Pending
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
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
                    <div className="flex space-x-2">
                      <div className="h-8 bg-slate-700 rounded w-20"></div>
                      <div className="h-8 bg-slate-700 rounded w-20"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : pendingLoans.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-check-circle text-4xl text-green-500 mb-4"></i>
              <p className="text-slate-400 text-lg">No pending loan applications</p>
              <p className="text-slate-500 text-sm">All loans have been reviewed and processed</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingLoans.map((loan) => {
                const daysAgo = getDaysAgo(loan.appliedAt);
                const isUrgent = daysAgo >= 2;
                
                return (
                  <div key={loan.id} className={`p-6 bg-slate-850 rounded-lg border transition-colors hover:bg-slate-700/50 ${
                    isUrgent ? 'border-red-500/30' : 'border-slate-700'
                  }`}>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-xl font-semibold text-white">₹{parseFloat(loan.amount).toFixed(2)}</h3>
                          <Badge className="bg-blue-500/20 text-blue-500 border-blue-500/20">
                            {loan.termMonths} months
                          </Badge>
                          {isUrgent && (
                            <Badge className="bg-red-500/20 text-red-500 border-red-500/20">
                              <i className="fas fa-exclamation-triangle mr-1"></i>
                              Urgent
                            </Badge>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-slate-400">Applicant:</span>
                            <p className="text-white font-medium">
                              {loan.user?.fullName || loan.user?.username}
                            </p>
                            <p className="text-slate-500 text-xs">{loan.user?.email}</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Applied:</span>
                            <p className="text-white">{formatDate(loan.appliedAt)}</p>
                            <p className="text-slate-500 text-xs">{daysAgo} days ago</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Interest Rate:</span>
                            <p className="text-white">{parseFloat(loan.interestRate).toFixed(1)}% p.a.</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Total Repayment:</span>
                            <p className="text-white font-semibold">₹{parseFloat(loan.totalRepayment).toFixed(2)}</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-col lg:flex-row space-y-2 lg:space-y-0 lg:space-x-3">
                        <Button
                          onClick={() => handleLoanDetails(loan)}
                          variant="outline"
                          className="border-slate-600 text-slate-300 hover:bg-slate-700"
                        >
                          <i className="fas fa-eye mr-2"></i>
                          Review
                        </Button>
                        <Button
                          onClick={() => {
                            setSelectedLoan(loan);
                            approveLoanMutation.mutate(loan.id);
                          }}
                          disabled={approveLoanMutation.isPending}
                          className="bg-green-500 hover:bg-green-600 text-white"
                        >
                          <i className="fas fa-check mr-2"></i>
                          {approveLoanMutation.isPending ? "Approving..." : "Approve"}
                        </Button>
                        <Button
                          onClick={() => {
                            setSelectedLoan(loan);
                            setShowDetailsModal(true);
                          }}
                          variant="destructive"
                          className="bg-red-500 hover:bg-red-600"
                        >
                          <i className="fas fa-times mr-2"></i>
                          Reject
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Loan Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <i className="fas fa-file-alt text-blue-500 mr-2"></i>
              Loan Application Review
            </DialogTitle>
          </DialogHeader>
          
          {selectedLoan && (
            <div className="space-y-6">
              {/* Loan Details */}
              <div className="p-4 bg-slate-850 rounded-lg">
                <h4 className="text-white font-medium mb-3">Loan Details</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Amount Requested:</span>
                    <p className="text-white font-semibold">₹{parseFloat(selectedLoan.amount).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Term:</span>
                    <p className="text-white">{selectedLoan.termMonths} months</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Interest Rate:</span>
                    <p className="text-white">{parseFloat(selectedLoan.interestRate).toFixed(1)}% per annum</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Total Repayment:</span>
                    <p className="text-white font-semibold">₹{parseFloat(selectedLoan.totalRepayment).toFixed(2)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Applied On:</span>
                    <p className="text-white">{formatDate(selectedLoan.appliedAt)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Days Pending:</span>
                    <p className="text-white">{getDaysAgo(selectedLoan.appliedAt)} days</p>
                  </div>
                </div>
              </div>

              {/* Applicant Information */}
              <div className="p-4 bg-slate-850 rounded-lg">
                <h4 className="text-white font-medium mb-3">Applicant Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Full Name:</span>
                    <p className="text-white">{selectedLoan.user?.fullName || 'Not provided'}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Username:</span>
                    <p className="text-white">{selectedLoan.user?.username}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Email:</span>
                    <p className="text-white">{selectedLoan.user?.email}</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col space-y-4">
                <div>
                  <Label htmlFor="approval-notes" className="text-slate-300">
                    Approval Notes (Optional)
                  </Label>
                  <Textarea
                    id="approval-notes"
                    placeholder="Add any notes for loan approval..."
                    value={approvalNotes}
                    onChange={(e) => setApprovalNotes(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white mt-2"
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="rejection-notes" className="text-slate-300">
                    Rejection Notes (Required for rejection)
                  </Label>
                  <Textarea
                    id="rejection-notes"
                    placeholder="Provide reason for loan rejection..."
                    value={rejectionNotes}
                    onChange={(e) => setRejectionNotes(e.target.value)}
                    className="bg-slate-700 border-slate-600 text-white mt-2"
                    rows={3}
                  />
                </div>

                <div className="flex space-x-3 pt-4">
                  <Button
                    onClick={handleApproveLoan}
                    disabled={approveLoanMutation.isPending}
                    className="flex-1 bg-green-500 hover:bg-green-600"
                  >
                    {approveLoanMutation.isPending ? "Approving..." : "Approve Loan"}
                  </Button>
                  <Button
                    onClick={handleRejectLoan}
                    disabled={rejectLoanMutation.isPending || !rejectionNotes.trim()}
                    variant="destructive"
                    className="flex-1 bg-red-500 hover:bg-red-600"
                  >
                    {rejectLoanMutation.isPending ? "Rejecting..." : "Reject Loan"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
