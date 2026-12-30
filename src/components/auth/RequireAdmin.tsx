"use client";

import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useSupabaseSession } from "./SupabaseSessionProvider";
import { useAdmin } from "@/hooks/use-admin";
import { ShieldAlert } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session, loading } = useSupabaseSession();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { isAdmin, loading: checking } = useAdmin();

  if (loading || checking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking permissions...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    // Store the intended destination for redirect after login
    if (location.pathname !== "/login" && location.pathname !== "/") {
      sessionStorage.setItem("redirectAfterLogin", location.pathname);
    }
    
    // Redirect to login page on mobile, home page on desktop
    if (isMobile) {
      return <Navigate to="/login" replace />;
    }
    return <Navigate to="/" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <ShieldAlert className="w-16 h-16 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-semibold text-foreground mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You don't have permission to access this page. Admin access is required.
          </p>
          <a
            href="/dashboard"
            className="inline-block px-6 py-2 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary-hover transition-colors"
          >
            Go to Dashboard
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default RequireAdmin;
