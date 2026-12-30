import React from "react";
import { Link } from "react-router-dom";
import { CalendarClock, LifeBuoy, MessageSquare, ShieldCheck, Trophy, Wrench } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { FeatureList } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import BrokerVerificationForm from "@/components/forms/BrokerVerificationForm.tsx";
import { enquiryHref } from "@/utils/dashboard";

const benefits = [
  { icon: ShieldCheck, title: "VIP signal group", description: "Lifetime access to the VIP signal group." },
  { icon: MessageSquare, title: "Private Telegram group", description: "A smaller community for verified members." },
  { icon: CalendarClock, title: "Monthly live recaps", description: "Sessions that review trading performance with verified members." },
  { icon: Trophy, title: "Trading competitions", description: "Priority entry to SavannaFX trading competitions." },
  { icon: Wrench, title: "Early access to tools", description: "Try new SavannaFX tools as they are released." },
  { icon: LifeBuoy, title: "Support line", description: "Help with verification and getting set up." },
];

const steps = [
  "Ask our team for the current broker details and referral link.",
  "Open and fund a live trading account through that link.",
  "Send us your account email so we can verify it.",
];

const TradeWithSavanna: React.FC = () => {
  const [verifyOpen, setVerifyOpen] = React.useState(false);

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Tools"
        title="Trade With Savanna"
        description="Our broker partnership program for traders who open a live account through a SavannaFX referral."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
            <h2 className="type-h3 mb-6">What members receive</h2>
            <FeatureList items={benefits} />
          </section>
          <section className="rounded-xl border border-border bg-card p-5 sm:p-7">
            <h2 className="type-h3 mb-5">How it works</h2>
            <ol className="space-y-4">
              {steps.map((step, index) => (
                <li key={step} className="flex items-start gap-4 text-foreground-secondary">
                  <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary text-sm font-bold text-primary">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </section>
          <RiskNote tone="warning" title="Before you join">
            There is no separate SavannaFX fee, but the program requires a funded live account. Money you deposit stays in
            your broker account and can be lost through trading.
          </RiskNote>
        </div>

        <aside className="space-y-6 rounded-xl border border-border bg-card p-6 lg:sticky lg:top-24">
          <div>
            <h2 className="type-h4">New to the program</h2>
            <p className="type-body-small mb-4 mt-1.5 text-muted-foreground">
              Contact us to check availability and get the broker referral details.
            </p>
            <Button asChild size="lg" className="w-full px-4 font-bold">
              <Link to={enquiryHref("Trade With Savanna broker registration", "trading")}>Ask about joining</Link>
            </Button>
          </div>
          <div className="border-t border-border pt-6">
            <h2 className="type-h4">Already joined</h2>
            <p className="type-body-small mb-4 mt-1.5 text-muted-foreground">
              If you opened an account with our referral link, send your details for verification.
            </p>
            <Button variant="outline" size="lg" className="w-full px-4" onClick={() => setVerifyOpen(true)}>
              Verify my account
            </Button>
          </div>
        </aside>
      </div>

      <Dialog open={verifyOpen} onOpenChange={setVerifyOpen}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl bg-card">
          <DialogHeader className="text-left">
            <DialogTitle>Verify your broker account</DialogTitle>
            <DialogDescription>Enter the email on your broker account. The other details are optional.</DialogDescription>
          </DialogHeader>
          <BrokerVerificationForm onSubmitted={() => setVerifyOpen(false)} />
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default TradeWithSavanna;
