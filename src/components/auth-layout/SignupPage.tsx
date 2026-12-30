import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import SignupForm from "@/components/SignupForm";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { PRINCIPLES, STARTS } from "@/components/landing/content";
import { loadPath, pendingDestination, setDestination, startFor } from "@/components/landing/learning-path";
import AuthLayout, { AuthLoading } from "./AuthLayout";
import { usePendingDestination } from "./use-pending-destination";

const SignupPage = () => {
  const navigate = useNavigate();
  const { session, loading } = useSupabaseSession();
  const [path] = useState(loadPath);
  const [arrival, setArrival] = useState<{ signedIn: boolean; to: string | null } | null>(null);
  usePendingDestination();

  useEffect(() => {
    if (loading || arrival) return;
    if (!session && !pendingDestination()) setDestination(startFor(path).to);
    setArrival({ signedIn: !!session, to: pendingDestination() });
  }, [loading, session, arrival, path]);

  if (!arrival) return <AuthLoading />;
  if (arrival.signedIn) return <Navigate to="/dashboard" replace />;

  const start = STARTS.find((s) => s.to === arrival.to);
  const principle = PRINCIPLES.find((p) => p.id === path.principle);

  return (
    <AuthLayout
      wide
      title="Create your account"
      description="Creating an account is free. We will email you a link to confirm it."
      line="Knowledge changes everything."
    >
      {start && (
        <dl className="mb-8 flex flex-wrap gap-x-10 gap-y-3 border-l-2 border-primary bg-card px-5 py-4">
          <div>
            <dt className="text-sm text-muted-foreground">Begin with</dt>
            <dd className="font-bold">{start.name}</dd>
          </div>
          {principle && (
            <div>
              <dt className="text-sm text-muted-foreground">Focus</dt>
              <dd className="font-bold">{principle.name}</dd>
            </div>
          )}
        </dl>
      )}
      <SignupForm onSwitchToLogin={() => navigate("/login")} />
    </AuthLayout>
  );
};

export default SignupPage;
