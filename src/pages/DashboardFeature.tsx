import React from "react";
import { useParams, Link } from "react-router-dom";
import { Compass } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";

/** Former placeholder sections and the closest page that exists today. */
const retired: Record<string, { title: string; to?: string; label?: string }> = {
  "market-analysis": { title: "Market analysis", to: "/dashboard/trade-analysis", label: "Open trade analysis" },
  academy: { title: "Academy", to: "/dashboard/course", label: "Browse courses" },
  resources: { title: "Resources", to: "/dashboard/course", label: "Browse courses" },
  affiliates: { title: "Affiliate programs", to: "/dashboard/collaborations", label: "Open collaborations" },
  heatmap: { title: "Currency heatmap", to: "/dashboard/sentiment", label: "Open sentiment" },
  "economic-calendar": { title: "Economic calendar" },
  booking: { title: "Booking", to: "/dashboard/one-on-one", label: "See mentorship" },
};

const DashboardFeature: React.FC = () => {
  const { section = "" } = useParams<{ section: string }>();
  const known = Object.prototype.hasOwnProperty.call(retired, section) ? retired[section] : undefined;

  return (
    <DashboardLayout>
      <PageHeader title={known?.title ?? "Page not found"} />
      <EmptyState
        icon={Compass}
        title={known ? "This section isn't available" : "We couldn't find that page"}
        description={
          known?.to
            ? "You may find what you need in a related section."
            : "Head back to your overview to find what you need."
        }
        action={
          <>
            {known?.to && (
              <Button asChild>
                <Link to={known.to}>{known.label}</Link>
              </Button>
            )}
            <Button asChild variant={known?.to ? "outline" : "default"}>
              <Link to="/dashboard">Back to overview</Link>
            </Button>
          </>
        }
      />
    </DashboardLayout>
  );
};

export default DashboardFeature;
