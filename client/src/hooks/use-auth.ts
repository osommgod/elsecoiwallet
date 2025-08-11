import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  kycStatus: string;
  fullName?: string;
  elsecoinBalance: string;
  inrBalance: string;
}

export function useAuth() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: user, isLoading, error } = useQuery<User | null>({
    queryKey: ['/api/v1/users/me'],
    queryFn: async () => {
      const res = await fetch('/api/v1/users/me', {
        credentials: "include",
      });

      if (res.status === 401) {
        return null; // Return null for unauthorized instead of throwing
      }

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`${res.status}: ${text}`);
      }

      return await res.json();
    },
    retry: false,
    staleTime: 30 * 60 * 1000, // 30 minutes - longer to prevent frequent checks
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    enabled: true, // Only run once on mount
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: { email: string; password: string }) => {
      const response = await apiRequest('POST', '/api/v1/auth/login', credentials);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/users/me'] });
      toast({
        title: "Login successful",
        description: "Welcome back!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Login failed",
        description: error.message || "Invalid credentials",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (userData: { 
      username: string; 
      email: string; 
      password: string; 
      confirmPassword: string;
      fullName?: string;
    }) => {
      const response = await apiRequest('POST', '/api/v1/auth/register', userData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/v1/users/me'] });
      toast({
        title: "Registration successful",
        description: "Welcome to ElseCoin Wallet!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Registration failed",
        description: error.message || "Failed to create account",
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('POST', '/api/v1/auth/logout');
    },
    onSuccess: () => {
      queryClient.setQueryData(['/api/v1/users/me'], null);
      queryClient.clear();
      toast({
        title: "Logged out",
        description: "You have been logged out successfully",
      });
    },
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest('POST', '/api/v1/auth/forgot-password', { email });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Password reset sent",
        description: "If the email exists, a new password has been sent",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Password reset failed",
        description: error.message || "Failed to send password reset",
        variant: "destructive",
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { 
      oldPassword: string; 
      newPassword: string; 
      confirmPassword: string;
    }) => {
      const response = await apiRequest('PUT', '/api/v1/users/change-password', data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Password changed",
        description: "Your password has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Password change failed",
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    },
  });

  return {
    user,
    isLoading,
    error,
    login: loginMutation.mutate,
    register: registerMutation.mutate,
    logout: logoutMutation.mutate,
    forgotPassword: forgotPasswordMutation.mutate,
    changePassword: changePasswordMutation.mutate,
    isLoginLoading: loginMutation.isPending,
    isRegisterLoading: registerMutation.isPending,
    isLogoutLoading: logoutMutation.isPending,
    isForgotPasswordLoading: forgotPasswordMutation.isPending,
    isChangePasswordLoading: changePasswordMutation.isPending,
  };
}
