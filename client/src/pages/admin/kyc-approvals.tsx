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
import { Separator } from "@/components/ui/separator";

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
  user?: {
    id: string;
    username: string;
    email: string;
    kycStatus: string;
  };
}

export default function KycApprovals() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedKyc, setSelectedKyc] = useState<KycSubmission | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");

  const { data: pendingKyc = [], isLoading } = useQuery<KycSubmission[]>({
    queryKey: ['/api/v1/admin/kyc/pending'],
    queryFn: () => apiGet('/api/v1/admin/kyc/pending'),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const approveKycMutation = useMutation({
    mutationFn: (kycId: string) => apiPost(`/api/v1/admin/kyc/${kycId}/approve`, { notes: reviewNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/admin/kyc/pending'] });
      setShowDetailsModal(false);
      setSelectedKyc(null);
      setReviewNotes("");
      toast({
        title: "KYC approved",
        description: "The KYC submission has been approved and the user has been notified.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Approval failed",
        description: error.message || "Failed to approve KYC",
        variant: "destructive",
      });
    },
  });

  const rejectKycMutation = useMutation({
    mutationFn: (kycId: string) => apiPost(`/api/v1/admin/kyc/${kycId}/reject`, { notes: reviewNotes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/admin/kyc/pending'] });
      setShowDetailsModal(false);
      setSelectedKyc(null);
      setReviewNotes("");
      toast({
        title: "KYC rejected",
        description: "The KYC submission has been rejected and the user has been notified.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Rejection failed",
        description: error.message || "Failed to reject KYC",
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

  const handleKycDetails = (kyc: KycSubmission) => {
    setSelectedKyc(kyc);
    setShowDetailsModal(true);
  };

  const handleApproveKyc = () => {
    if (selectedKyc) {
      approveKycMutation.mutate(selectedKyc.id);
    }
  };

  const handleRejectKyc = () => {
    if (selectedKyc && reviewNotes.trim()) {
      rejectKycMutation.mutate(selectedKyc.id);
    }
  };

  const maskSensitiveData = (data: string, visibleChars = 4) => {
    if (data.length <= visibleChars) return data;
    return '*'.repeat(data.length - visibleChars) + data.slice(-visibleChars);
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
              <p className="text-sm text-slate-400">Pending KYC</p>
              <p className="text-2xl font-bold text-white">{pendingKyc.length}</p>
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
                {pendingKyc.filter(kyc => getDaysAgo(kyc.submittedAt) >= 3).length}
              </p>
              <p className="text-sm text-slate-500">Over 3 days old</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-user-check text-blue-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">This Week</p>
              <p className="text-2xl font-bold text-white">
                {pendingKyc.filter(kyc => getDaysAgo(kyc.submittedAt) <= 7).length}
              </p>
              <p className="text-sm text-slate-500">New submissions</p>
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
              <p className="text-sm text-slate-400">Avg. Review Time</p>
              <p className="text-2xl font-bold text-white">
                {pendingKyc.length > 0 ? Math.round(pendingKyc.reduce((sum, kyc) => sum + getDaysAgo(kyc.submittedAt), 0) / pendingKyc.length) : 0}d
              </p>
              <p className="text-sm text-slate-500">Current queue</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* KYC Review Queue */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center">
              <i className="fas fa-user-check mr-2 text-blue-500"></i>
              KYC Review Queue
            </CardTitle>
            <Badge className="bg-yellow-500/20 text-yellow-500 border-yellow-500/20">
              {pendingKyc.length} Pending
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
                      <div className="h-6 bg-slate-700 rounded w-32"></div>
                      <div className="h-5 bg-slate-700 rounded w-16"></div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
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
          ) : pendingKyc.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-check-circle text-4xl text-green-500 mb-4"></i>
              <p className="text-slate-400 text-lg">No pending KYC submissions</p>
              <p className="text-slate-500 text-sm">All KYC documents have been reviewed and processed</p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingKyc.map((kyc) => {
                const daysAgo = getDaysAgo(kyc.submittedAt);
                const isUrgent = daysAgo >= 3;
                
                return (
                  <div key={kyc.id} className={`p-6 bg-slate-850 rounded-lg border transition-colors hover:bg-slate-700/50 ${
                    isUrgent ? 'border-red-500/30' : 'border-slate-700'
                  }`}>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-xl font-semibold text-white">{kyc.fullName}</h3>
                          <Badge className="bg-blue-500/20 text-blue-500 border-blue-500/20">
                            KYC Submission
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
                            <span className="text-slate-400">User Email:</span>
                            <p className="text-white font-medium">{kyc.user?.email}</p>
                          </div>
                          <div>
                            <span className="text-slate-400">PAN Number:</span>
                            <p className="text-white">{maskSensitiveData(kyc.panNumber)}</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Aadhaar:</span>
                            <p className="text-white">{maskSensitiveData(kyc.aadhaarNumber)}</p>
                          </div>
                          <div>
                            <span className="text-slate-400">Submitted:</span>
                            <p className="text-white">{formatDate(kyc.submittedAt)}</p>
                            <p className="text-slate-500 text-xs">{daysAgo} days ago</p>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-col lg:flex-row space-y-2 lg:space-y-0 lg:space-x-3">
                        <Button
                          onClick={() => handleKycDetails(kyc)}
                          variant="outline"
                          className="border-slate-600 text-slate-300 hover:bg-slate-700"
                        >
                          <i className="fas fa-eye mr-2"></i>
                          Review
                        </Button>
                        <Button
                          onClick={() => {
                            setSelectedKyc(kyc);
                            approveKycMutation.mutate(kyc.id);
                          }}
                          disabled={approveKycMutation.isPending}
                          className="bg-green-500 hover:bg-green-600 text-white"
                        >
                          <i className="fas fa-check mr-2"></i>
                          {approveKycMutation.isPending ? "Approving..." : "Approve"}
                        </Button>
                        <Button
                          onClick={() => {
                            setSelectedKyc(kyc);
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

      {/* KYC Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <i className="fas fa-id-card text-blue-500 mr-2"></i>
              KYC Document Review
            </DialogTitle>
          </DialogHeader>
          
          {selectedKyc && (
            <div className="space-y-6">
              {/* Personal Information */}
              <div className="p-4 bg-slate-850 rounded-lg">
                <h4 className="text-white font-medium mb-3">Personal Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Full Name:</span>
                    <p className="text-white font-semibold">{selectedKyc.fullName}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">User Account:</span>
                    <p className="text-white">{selectedKyc.user?.email}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400">Address:</span>
                    <p className="text-white">{selectedKyc.address}</p>
                  </div>
                </div>
              </div>

              {/* Identity Documents */}
              <div className="p-4 bg-slate-850 rounded-lg">
                <h4 className="text-white font-medium mb-3">Identity Documents</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                    <div>
                      <p className="text-white font-medium">PAN Card</p>
                      <p className="text-slate-400 text-sm">Number: {selectedKyc.panNumber}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <i className="fas fa-file-alt text-blue-500"></i>
                      <span className="text-sm text-slate-300">Provided</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                    <div>
                      <p className="text-white font-medium">Aadhaar Card</p>
                      <p className="text-slate-400 text-sm">Number: {selectedKyc.aadhaarNumber}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <i className="fas fa-file-alt text-blue-500"></i>
                      <span className="text-sm text-slate-300">Provided</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Submission Details */}
              <div className="p-4 bg-slate-850 rounded-lg">
                <h4 className="text-white font-medium mb-3">Submission Details</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400">Submitted On:</span>
                    <p className="text-white">{formatDate(selectedKyc.submittedAt)}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Days Pending:</span>
                    <p className="text-white">{getDaysAgo(selectedKyc.submittedAt)} days</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Current Status:</span>
                    <p className="text-white capitalize">{selectedKyc.status}</p>
                  </div>
                  <div>
                    <span className="text-slate-400">User KYC Status:</span>
                    <p className="text-white capitalize">{selectedKyc.user?.kycStatus}</p>
                  </div>
                </div>
              </div>

              {/* Review Notes */}
              <div>
                <Label htmlFor="review-notes" className="text-slate-300">
                  Review Notes (Required for rejection)
                </Label>
                <Textarea
                  id="review-notes"
                  placeholder="Add your review notes here..."
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white mt-2"
                  rows={4}
                />
                <p className="text-slate-500 text-xs mt-1">
                  These notes will be shared with the user and help them understand the decision.
                </p>
              </div>

              <Separator className="bg-slate-700" />

              {/* Action Buttons */}
              <div className="flex space-x-3">
                <Button
                  onClick={handleApproveKyc}
                  disabled={approveKycMutation.isPending}
                  className="flex-1 bg-green-500 hover:bg-green-600"
                >
                  <i className="fas fa-check mr-2"></i>
                  {approveKycMutation.isPending ? "Approving..." : "Approve KYC"}
                </Button>
                <Button
                  onClick={handleRejectKyc}
                  disabled={rejectKycMutation.isPending || !reviewNotes.trim()}
                  variant="destructive"
                  className="flex-1 bg-red-500 hover:bg-red-600"
                >
                  <i className="fas fa-times mr-2"></i>
                  {rejectKycMutation.isPending ? "Rejecting..." : "Reject KYC"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
