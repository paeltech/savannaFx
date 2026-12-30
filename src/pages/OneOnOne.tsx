import React from "react";
import { Link } from "react-router-dom";
import {
  Award,
  BarChart3,
  BookMarked,
  Brain,
  CalendarClock,
  Check,
  ClipboardList,
  Megaphone,
  ShieldCheck,
  SlidersHorizontal,
  Video,
} from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Reveal } from "@/components/dashboard/motion";
import { FeatureList } from "@/components/dashboard/ui";
import ShieldContour from "@/components/brand/ShieldContour";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { enquiryHref } from "@/utils/dashboard";

const ENQUIRY = enquiryHref("One-on-One Mentorship enquiry", "mentorship");

const program = [
  { icon: Video, title: "Five private sessions", description: "One-on-one coaching over Zoom, with lifetime access to the recordings." },
  { icon: SlidersHorizontal, title: "Strategy refinement", description: "Review the approach you already use and make its rules clearer and more consistent." },
  { icon: BarChart3, title: "Chart and journal reviews", description: "Go through your journal and individual trades with a mentor to see what to keep and what to change." },
  { icon: Brain, title: "Trading psychology", description: "Recognize the emotional habits that affect your decisions and build routines to manage them." },
  { icon: ClipboardList, title: "A personal trading plan", description: "Write down your watchlist, entry and exit rules, and risk limits." },
  { icon: Award, title: "Certificate of completion", description: "A record that you completed mentorship with SavannaFX." },
];

const extras = [
  { icon: CalendarClock, title: "60 days of follow-up", description: "Direct access for questions after your sessions end." },
  { icon: ShieldCheck, title: "VIP signal group", description: "Lifetime access to the VIP signal group." },
  { icon: BookMarked, title: "Funded Trader Blueprint", description: "A guide to preparing for funded trader evaluations." },
  { icon: Megaphone, title: "Mentorship shoutout", description: "Recognition on SavannaFX channels when you finish." },
];

const summary = [
  ["Format", "Private Zoom sessions"],
  ["Sessions", "5"],
  ["Recordings", "Lifetime access"],
  ["Follow-up", "60 days"],
];

const OneOnOne: React.FC = () => (
  <DashboardLayout>
    <section className="relative isolate overflow-hidden rounded-xl border border-border bg-card">
      <ShieldContour
        className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 [mask-image:linear-gradient(to_left,black_50%,transparent)] md:block"
        centerX={0.62}
        centerY={0.5}
        innerSize={130}
        spacing={46}
        strokeWidth={1.3}
        opacityRange={[0.75, 0.15]}
        reveal
      />
      <div className="max-w-xl p-6 sm:p-10">
        <p className="type-overline text-primary">One-on-One Mentorship</p>
        <h1 className="mt-4 text-3xl font-extrabold leading-[1.1] tracking-tight [text-wrap:balance] sm:text-[44px]">
          Build your process with a mentor.
        </h1>
        <p className="type-body-large mt-4 text-foreground-secondary">
          Five private sessions on your strategy, risk and decision-making, shaped around how you trade.
        </p>
        <Button asChild size="lg" className="mt-7 font-bold">
          <Link to={ENQUIRY}>Enquire about mentorship</Link>
        </Button>
      </div>
    </section>

    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-10">
        <Reveal index={1}>
          <h2 className="type-h3">Who it is for</h2>
          <p className="mt-3 max-w-prose leading-7 text-foreground-secondary">
            Traders who are ready to look honestly at their own decisions. The program suits you if you want structured
            feedback, a written plan and a clearer way to manage risk and pressure.
          </p>
        </Reveal>
        <Reveal index={2}>
          <h2 className="type-h3 mb-6">What the sessions cover</h2>
          <FeatureList items={program} />
        </Reveal>
        <Reveal index={3}>
          <div className="rounded-xl border border-border bg-card p-5 sm:p-7">
            <h2 className="type-h3 mb-6">Also included</h2>
            <FeatureList items={extras} />
          </div>
        </Reveal>
      </div>

      <aside className="rounded-xl border border-border bg-card p-6 lg:sticky lg:top-24">
        <h2 className="type-h4">Program details</h2>
        <dl className="mt-4 divide-y divide-border text-sm">
          {summary.map(([term, value]) => (
            <div key={term} className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 border-t border-border pt-5">
          <p className="type-numeric-large">$1,500</p>
          <p className="type-body-small mt-1 text-muted-foreground">One-time fee</p>
        </div>
        <Button asChild size="lg" className="mt-5 w-full px-4 font-bold">
          <Link to={ENQUIRY}>Enquire about mentorship</Link>
        </Button>
        <p className="type-caption mt-3 flex gap-2 text-muted-foreground">
          <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
          Sending an enquiry lets you ask questions before you commit.
        </p>
      </aside>
    </div>

    <RiskNote className="mt-10" title="About outcomes">
      Mentorship is education. It does not guarantee profits or funding, and trading involves substantial risk of loss.
    </RiskNote>
  </DashboardLayout>
);

export default OneOnOne;
