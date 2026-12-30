import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import SignupForm from "@/components/SignupForm";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { DEFAULT_DESTINATION, OFFERINGS } from "@/components/landing/content";
import { pendingDestination, setDestination } from "@/components/landing/learning-path";
import AuthLayout, { AuthLoading } from "./AuthLayout";
import { usePendingDestination } from "./use-pending-destination";

const SignupPage = () => {
  const navigate = useNavigate();
  const { session, loading } = useSupabaseSession();
  const [arrival, setArrival] = useState<{ signedIn: boolean; to: string | null } | null>(null);
  usePendingDestination();

  useEffect(() => {
    if (loading || arrival) return;
    if (!session && !pendingDestination()) setDestination(DEFAULT_DESTINATION);
    setArrival({ signedIn: !!session, to: pendingDestination() });
  }, [loading, session, arrival]);

  if (!arrival) return <AuthLoading />;
  if (arrival.signedIn) return <Navigate to="/dashboard" replace />;

  const start = OFFERINGS.find((o) => o.to === arrival.to);

  return (
    <AuthLayout
      wide
      title="Create your account"
      description="Creating an account is free. We will email you a link to confirm it."
      line="Become a better trader."
      back={start && arrival.to !== DEFAULT_DESTINATION ? { to: start.page, label: `Back to ${start.name.toLowerCase()}` } : undefined}
    >
      {start && (
        <dl className="mb-8 border-l-2 border-primary bg-card px-5 py-4">
          <dt className="text-sm text-muted-foreground">Begin with</dt>
          <dd className="font-bold">{start.name}</dd>
        </dl>
      )}
      <SignupForm onSwitchToLogin={() => navigate("/login")} />
    </AuthLayout>
  );
};

export default SignupPage;
