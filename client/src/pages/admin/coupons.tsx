import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

interface Coupon {
  id: string;
  code: string;
  type: string;
  value: string;
  usesLeft: number | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  creator?: {
    username: string;
    email: string;
  };
}

export default function Coupons() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);
  
  const [couponForm, setCouponForm] = useState({
    type: "single-use",
    value: "",
    usesLeft: "",
    expiresAt: "",
  });

  const { data: coupons = [], isLoading } = useQuery<Coupon[]>({
    queryKey: ['/api/v1/admin/coupons'],
    queryFn: () => apiGet('/api/v1/admin/coupons'),
  });

  const createCouponMutation = useMutation({
    mutationFn: (data: any) => apiPost('/api/v1/admin/coupons/generate', data),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/admin/coupons'] });
      setShowCreateModal(false);
      setCouponForm({
        type: "single-use",
        value: "",
        usesLeft: "",
        expiresAt: "",
      });
      toast({
        title: "Coupon created successfully",
        description: `Coupon code: ${data.coupon.code}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create coupon",
        description: error.message || "Failed to generate coupon",
        variant: "destructive",
      });
    },
  });

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    
    const formData = {
      ...couponForm,
      value: couponForm.value,
      usesLeft: couponForm.type === 'multi-use' && couponForm.usesLeft ? parseInt(couponForm.usesLeft) : null,
      expiresAt: couponForm.expiresAt || null,
    };

    createCouponMutation.mutate(formData);
  };

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCoupon(code);
      toast({
        title: "Coupon copied",
        description: "Coupon code copied to clipboard",
      });
      setTimeout(() => setCopiedCoupon(null), 2000);
    } catch (error) {
      toast({
        title: "Copy failed",
        description: "Failed to copy coupon code",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isExpired = (expiresAt: string | null) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
  };

  const isExhausted = (usesLeft: number | null) => {
    return usesLeft !== null && usesLeft <= 0;
  };

  const getCouponStatus = (coupon: Coupon) => {
    if (!coupon.isActive) return 'inactive';
    if (isExpired(coupon.expiresAt)) return 'expired';
    if (isExhausted(coupon.usesLeft)) return 'exhausted';
    return 'active';
  };

  const getStatusBadge = (coupon: Coupon) => {
    const status = getCouponStatus(coupon);
    const variants = {
      active: "bg-green-500/20 text-green-500 border-green-500/20",
      inactive: "bg-slate-500/20 text-slate-400 border-slate-500/20",
      expired: "bg-red-500/20 text-red-500 border-red-500/20",
      exhausted: "bg-yellow-500/20 text-yellow-500 border-yellow-500/20",
    };
    
    const labels = {
      active: "Active",
      inactive: "Inactive",
      expired: "Expired",
      exhausted: "Exhausted",
    };

    return (
      <Badge className={`px-2 py-1 text-xs rounded-full border ${variants[status]}`}>
        {labels[status]}
      </Badge>
    );
  };

  const activeCoupons = coupons.filter(c => getCouponStatus(c) === 'active').length;
  const expiredCoupons = coupons.filter(c => getCouponStatus(c) === 'expired').length;
  const totalValue = coupons.reduce((sum, c) => sum + parseFloat(c.value), 0);

  return (
    <div className="space-y-6">
      {/* Header Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-ticket-alt text-purple-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Coupons</p>
              <p className="text-2xl font-bold text-white">{coupons.length}</p>
              <p className="text-sm text-slate-500">All time</p>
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
              <p className="text-sm text-slate-400">Active Coupons</p>
              <p className="text-2xl font-bold text-white">{activeCoupons}</p>
              <p className="text-sm text-slate-500">Available for use</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-times-circle text-red-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Expired</p>
              <p className="text-2xl font-bold text-white">{expiredCoupons}</p>
              <p className="text-sm text-slate-500">No longer valid</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <i className="fas fa-coins text-blue-500 text-xl"></i>
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400">Total Value</p>
              <p className="text-2xl font-bold text-white">₹{totalValue.toFixed(2)}</p>
              <p className="text-sm text-slate-500">ElseCoin equivalent</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create Coupon Section */}
      <Card className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-500/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Generate New Coupon</h3>
              <p className="text-slate-400">Create coupon codes for promotions and rewards.</p>
              <div className="flex items-center space-x-4 mt-2 text-sm text-slate-300">
                <span>• Single or multi-use</span>
                <span>• Set expiration dates</span>
                <span>• Customizable values</span>
              </div>
            </div>
            <Button 
              onClick={() => setShowCreateModal(true)}
              className="bg-purple-500 hover:bg-purple-600 text-white"
            >
              <i className="fas fa-plus mr-2"></i>
              Generate Coupon
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Coupons List */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center">
              <i className="fas fa-ticket-alt mr-2 text-purple-500"></i>
              Coupon Management
            </CardTitle>
            <Badge className="bg-purple-500/20 text-purple-500 border-purple-500/20">
              {coupons.length} Total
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
          ) : coupons.length === 0 ? (
            <div className="text-center py-12">
              <i className="fas fa-ticket-alt text-4xl text-slate-500 mb-4"></i>
              <p className="text-slate-400 text-lg">No coupons created yet</p>
              <p className="text-slate-500 text-sm mb-4">Generate your first coupon to get started</p>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="bg-purple-500 hover:bg-purple-600"
              >
                Generate First Coupon
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {coupons.map((coupon) => (
                <div key={coupon.id} className="p-6 bg-slate-850 rounded-lg border border-slate-700 hover:bg-slate-700/50 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <div className="font-mono text-lg font-semibold text-white bg-slate-700 px-3 py-1 rounded">
                          {coupon.code}
                        </div>
                        {getStatusBadge(coupon)}
                        <Badge className="bg-blue-500/20 text-blue-500 border-blue-500/20 capitalize">
                          {coupon.type.replace('-', ' ')}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Value:</span>
                          <p className="text-white font-medium">₹{parseFloat(coupon.value).toFixed(2)}</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Uses Left:</span>
                          <p className="text-white">
                            {coupon.usesLeft === null ? 'Unlimited' : coupon.usesLeft}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400">Expires:</span>
                          <p className="text-white">
                            {coupon.expiresAt ? formatDate(coupon.expiresAt) : 'Never'}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-400">Created:</span>
                          <p className="text-white">{formatDate(coupon.createdAt)}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col lg:flex-row space-y-2 lg:space-y-0 lg:space-x-3">
                      <Button
                        onClick={() => handleCopyCoupon(coupon.code)}
                        variant="outline"
                        className="border-slate-600 text-slate-300 hover:bg-slate-700"
                      >
                        <i className={`fas ${copiedCoupon === coupon.code ? 'fa-check' : 'fa-copy'} mr-2`}></i>
                        {copiedCoupon === coupon.code ? 'Copied!' : 'Copy Code'}
                      </Button>
                      <Button
                        variant="outline"
                        className="border-slate-600 text-slate-300 hover:bg-slate-700"
                      >
                        <i className="fas fa-edit mr-2"></i>
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        className="bg-red-500/20 hover:bg-red-500/30 text-red-400 border-red-500/20"
                      >
                        <i className="fas fa-trash mr-2"></i>
                        Deactivate
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Coupon Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <i className="fas fa-plus-circle text-purple-500 mr-2"></i>
              Generate New Coupon
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleCreateCoupon} className="space-y-4">
            <div>
              <Label htmlFor="coupon-type" className="text-slate-300">Coupon Type</Label>
              <Select
                value={couponForm.type}
                onValueChange={(value) => setCouponForm({...couponForm, type: value})}
              >
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="single-use">Single Use</SelectItem>
                  <SelectItem value="multi-use">Multi Use</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="coupon-value" className="text-slate-300">Value (ElseCoin)</Label>
              <Input
                id="coupon-value"
                type="number"
                placeholder="Enter coupon value"
                value={couponForm.value}
                onChange={(e) => setCouponForm({...couponForm, value: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white mt-2"
                min="1"
                step="0.01"
                required
              />
            </div>

            {couponForm.type === 'multi-use' && (
              <div>
                <Label htmlFor="uses-left" className="text-slate-300">Number of Uses</Label>
                <Input
                  id="uses-left"
                  type="number"
                  placeholder="Enter number of uses"
                  value={couponForm.usesLeft}
                  onChange={(e) => setCouponForm({...couponForm, usesLeft: e.target.value})}
                  className="bg-slate-700 border-slate-600 text-white mt-2"
                  min="1"
                />
                <p className="text-slate-500 text-xs mt-1">Leave empty for unlimited uses</p>
              </div>
            )}

            <div>
              <Label htmlFor="expires-at" className="text-slate-300">Expiration Date (Optional)</Label>
              <Input
                id="expires-at"
                type="datetime-local"
                value={couponForm.expiresAt}
                onChange={(e) => setCouponForm({...couponForm, expiresAt: e.target.value})}
                className="bg-slate-700 border-slate-600 text-white mt-2"
              />
              <p className="text-slate-500 text-xs mt-1">Leave empty for no expiration</p>
            </div>

            <Separator className="bg-slate-700" />

            <div className="flex space-x-3">
              <Button 
                type="button"
                variant="outline" 
                onClick={() => setShowCreateModal(false)}
                className="flex-1 border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={createCouponMutation.isPending || !couponForm.value}
                className="flex-1 bg-purple-500 hover:bg-purple-600"
              >
                {createCouponMutation.isPending ? "Generating..." : "Generate Coupon"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
