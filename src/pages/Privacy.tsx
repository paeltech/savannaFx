import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Lock } from "lucide-react";
import PageFooter from "@/components/PageFooter";
import SiteHeader from "@/components/SiteHeader";
import ShieldContour from "@/components/brand/ShieldContour";
import { Reveal } from "@/components/dashboard/motion";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/** Date the policy text last changed. Update it whenever the wording changes. */
const LAST_UPDATED = "February 7, 2026";

const sections = [
  "1. Information We Collect",
  "2. How We Use Your Information",
  "3. Information Sharing and Disclosure",
  "4. Data Security",
  "5. Data Retention",
  "6. Your Rights and Choices",
  "7. Cookies and Tracking Technologies",
  "8. Third-Party Services",
  "9. International Data Transfers",
  "10. Children's Privacy",
  "11. Financial Services Disclaimer",
  "12. Changes to This Privacy Policy",
  "13. Contact Us",
];

const menuLinks = [
  { label: "Home", to: "/" },
  { label: "Signals", to: "/dashboard/signals" },
  { label: "Analysis", to: "/dashboard/trade-analysis" },
  { label: "Courses", to: "/dashboard/course" },
  { label: "Mentorship", to: "/dashboard/one-on-one" },
];

const Contents = () => (
  <ol className="space-y-0.5">
    {sections.map((title, index) => (
      <li key={title}>
        <a
          href={`#section-${index + 1}`}
          className="type-body-small block rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground"
        >
          {title}
        </a>
      </li>
    ))}
  </ol>
);

const Privacy: React.FC = () => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader
        onOpenMenu={() => setMenuOpen(true)}
        onOpenSignup={() => navigate("/signup")}
        onOpenLogin={() => navigate("/login")}
      />

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-72 bg-card">
          <SheetHeader className="text-left">
            <SheetTitle>Menu</SheetTitle>
            <SheetDescription className="sr-only">Site navigation</SheetDescription>
          </SheetHeader>
          <nav aria-label="Site" className="mt-6 flex flex-col gap-1">
            {menuLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-md px-3 py-3 text-foreground-secondary transition-colors hover:bg-surface-raised hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </SheetContent>
      </Sheet>

      <main>
        <header className="relative isolate overflow-hidden border-b border-border">
          <ShieldContour
            className="absolute inset-y-0 right-0 -z-10 w-full opacity-40 [mask-image:linear-gradient(to_left,black_30%,transparent)] md:w-1/2 md:opacity-100"
            centerX={0.7}
            centerY={0.65}
            innerSize={120}
            spacing={44}
            strokeWidth={1.2}
            opacityRange={[0.6, 0.12]}
          />
          <Reveal className="mx-auto max-w-6xl px-5 pb-12 pt-32 sm:px-8 md:pb-16 md:pt-40">
            <Link to="/" className="type-label inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground">
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to home
            </Link>
            <h1 className="mt-8 text-4xl font-extrabold tracking-tight sm:text-6xl">Privacy Policy</h1>
            <p className="type-body-small mt-4 text-muted-foreground">Last updated: {LAST_UPDATED}</p>
          </Reveal>
        </header>

        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 sm:px-8 md:py-14 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Contents" className="hidden lg:block">
            <div className="sticky top-32 -ml-3 max-h-[calc(100vh-9rem)] overflow-y-auto">
              <p className="type-overline mb-3 px-3 text-foreground-subtle">Contents</p>
              <Contents />
            </div>
          </nav>
          <details
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) event.currentTarget.open = false;
            }}
            className="rounded-xl border border-border bg-card lg:hidden">
            <summary className="type-label cursor-pointer px-5 py-4">Contents</summary>
            <nav aria-label="Contents" className="px-2 pb-3">
              <Contents />
            </nav>
          </details>

          <article className="max-w-3xl space-y-10">
            <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
              <p className="text-lg leading-8 text-foreground-secondary">
                At SavannaFX, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our website, mobile application, and services. By using our services, you consent to the data practices described in this policy.
              </p>
            </div>

            {/* Section 1 */}
            <section id="section-1" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">1. Information We Collect</h2>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">1.1 Personal Information</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We collect information that you provide directly to us when you:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li>Create an account (name, email address, phone number)</li>
                <li>Subscribe to our trading signals service</li>
                <li>Purchase premium features or services</li>
                <li>Contact us for support or inquiries</li>
                <li>Participate in surveys, contests, or promotions</li>
                <li>Update your profile or preferences</li>
              </ul>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">1.2 Payment Information</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                When you make purchases or subscribe to our services, we collect:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li>Payment method details (processed securely through third-party payment processors)</li>
                <li>Billing address and contact information</li>
                <li>Transaction history and subscription details</li>
                <li>Purchase preferences and usage patterns</li>
              </ul>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">1.3 Usage Information</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We automatically collect certain information about your device and how you interact with our services:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li>Device information (model, operating system, unique device identifiers)</li>
                <li>IP address and location data (with your permission)</li>
                <li>Browser type and version</li>
                <li>Pages visited, features used, and time spent on our services</li>
                <li>Search queries and navigation patterns</li>
                <li>Error logs and performance data</li>
              </ul>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">1.4 Trading and Financial Data</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                When you use our trading signals and analysis services, we may collect:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li>Trading preferences and risk tolerance</li>
                <li>Signal interaction history</li>
                <li>Analysis purchase history</li>
                <li>Subscription status and usage</li>
                <li>Notification preferences (WhatsApp, email, Telegram)</li>
              </ul>
            </section>

            {/* Section 2 */}
            <section id="section-2" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">2. How We Use Your Information</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We use the collected information for the following purposes:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li><strong className="font-bold text-foreground">Service Delivery:</strong> To provide, maintain, and improve our trading signals, analysis, and educational services</li>
                <li><strong className="font-bold text-foreground">Transaction Processing:</strong> To process payments, manage subscriptions, and send transaction-related information</li>
                <li><strong className="font-bold text-foreground">Communication:</strong> To send you trading signals, market analyses, educational content, and service updates via WhatsApp, email, or Telegram (based on your preferences)</li>
                <li><strong className="font-bold text-foreground">Customer Support:</strong> To respond to your inquiries, provide technical support, and address issues</li>
                <li><strong className="font-bold text-foreground">Personalization:</strong> To customize your experience, recommend relevant content, and improve our services</li>
                <li><strong className="font-bold text-foreground">Security:</strong> To detect, prevent, and address technical issues, fraud, or security threats</li>
                <li><strong className="font-bold text-foreground">Legal Compliance:</strong> To comply with legal obligations, enforce our terms of service, and protect our rights</li>
                <li><strong className="font-bold text-foreground">Analytics:</strong> To analyze usage patterns, improve our services, and develop new features</li>
              </ul>
            </section>

            {/* Section 3 */}
            <section id="section-3" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">3. Information Sharing and Disclosure</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We do not sell your personal information. We may share your information in the following situations:
              </p>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">3.1 Service Providers</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We share information with trusted third-party service providers who assist in our operations:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li><strong className="font-bold text-foreground">Supabase:</strong> Our database and authentication provider (hosted infrastructure)</li>
                <li><strong className="font-bold text-foreground">Facebook/Meta WhatsApp Business API:</strong> For sending WhatsApp notifications (phone numbers and message content)</li>
                <li><strong className="font-bold text-foreground">Payment Processors:</strong> For processing payments and managing subscriptions (Google Play Billing, payment gateways)</li>
                <li><strong className="font-bold text-foreground">Email Service Providers:</strong> For sending transactional and marketing emails</li>
                <li><strong className="font-bold text-foreground">Analytics Providers:</strong> For analyzing usage and improving our services</li>
              </ul>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">3.2 Legal Requirements</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We may disclose your information if required by law or in response to:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li>Court orders, subpoenas, or legal processes</li>
                <li>Government requests or regulatory requirements</li>
                <li>Enforcement of our terms of service or policies</li>
                <li>Protection of our rights, property, or safety</li>
              </ul>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">3.3 Business Transfers</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                In the event of a merger, acquisition, or sale of assets, your information may be transferred to the acquiring entity.
              </p>

              <h3 className="type-h4 mb-3 mt-8 text-foreground">3.4 With Your Consent</h3>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We may share your information with your explicit consent or at your direction.
              </p>
            </section>

            {/* Section 4 */}
            <section id="section-4" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">4. Data Security</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li><strong className="font-bold text-foreground">Encryption:</strong> Data is encrypted in transit using SSL/TLS and at rest using industry-standard encryption protocols</li>
                <li><strong className="font-bold text-foreground">Access Controls:</strong> Role-based access controls and authentication mechanisms</li>
                <li><strong className="font-bold text-foreground">Secure Infrastructure:</strong> Hosted on secure cloud infrastructure with regular security updates</li>
                <li><strong className="font-bold text-foreground">Regular Audits:</strong> Security assessments and vulnerability testing</li>
              </ul>
              <div className="my-6 flex gap-3 rounded-lg border border-border bg-card p-4">
                <Lock aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary" />
                <p className="text-sm leading-6 text-foreground-secondary">
                  Your data is protected using industry-standard security measures. However, no method of transmission over the Internet or electronic storage is 100% secure. While we strive to protect your information, we cannot guarantee absolute security.
                </p>
              </div>
            </section>

            {/* Section 5 */}
            <section id="section-5" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">5. Data Retention</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We retain your personal information for as long as necessary to fulfill the purposes outlined in this Privacy Policy, unless a longer retention period is required or permitted by law:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li><strong className="font-bold text-foreground">Active Accounts:</strong> Data is retained while your account is active</li>
                <li><strong className="font-bold text-foreground">Subscription Data:</strong> Retained for the duration of your subscription and for a reasonable period afterward for record-keeping</li>
                <li><strong className="font-bold text-foreground">Transaction Records:</strong> Retained as required by law (typically 7 years for financial records)</li>
                <li><strong className="font-bold text-foreground">Deleted Accounts:</strong> Data may be retained in backups for up to 90 days before permanent deletion</li>
              </ul>
            </section>

            {/* Section 6 */}
            <section id="section-6" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">6. Your Rights and Choices</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                Depending on your location, you may have certain rights regarding your personal information:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li><strong className="font-bold text-foreground">Access:</strong> Request access to your personal information</li>
                <li><strong className="font-bold text-foreground">Correction:</strong> Request correction of inaccurate or incomplete data</li>
                <li><strong className="font-bold text-foreground">Deletion:</strong> Request deletion of your data (subject to legal requirements)</li>
                <li><strong className="font-bold text-foreground">Portability:</strong> Request a copy of your data in a portable format</li>
                <li><strong className="font-bold text-foreground">Objection:</strong> Object to or restrict certain processing activities</li>
                <li><strong className="font-bold text-foreground">Withdraw Consent:</strong> Withdraw consent at any time (where processing is based on consent)</li>
                <li><strong className="font-bold text-foreground">Opt-Out:</strong> Unsubscribe from marketing communications or adjust notification preferences</li>
              </ul>
              <p className="mb-4 leading-7 text-foreground-secondary">
                To exercise these rights, you can:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li>
                  <strong className="font-bold text-foreground">Request Account Deletion:</strong>{" "}
                  <Link to="/dashboard/delete-account" className="text-primary underline underline-offset-4 hover:text-primary-hover">
                    Delete your account and data
                  </Link>{" "}
                  directly from your dashboard (requires login)
                </li>
                <li>
                  <strong className="font-bold text-foreground">Contact Us:</strong> Email us at{" "}
                  <a href="mailto:info@savannafx.co" className="text-primary underline underline-offset-4 hover:text-primary-hover">
                    info@savannafx.co
                  </a>{" "}
                  for other data requests
                </li>
              </ul>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We will respond to your request within 30 days.
              </p>
            </section>

            {/* Section 7 */}
            <section id="section-7" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">7. Cookies and Tracking Technologies</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We use cookies and similar tracking technologies to collect and store information about your preferences and usage patterns:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li><strong className="font-bold text-foreground">Essential Cookies:</strong> Required for the website to function properly (authentication, security)</li>
                <li><strong className="font-bold text-foreground">Analytics Cookies:</strong> Help us understand how visitors interact with our website</li>
                <li><strong className="font-bold text-foreground">Preference Cookies:</strong> Remember your settings and preferences</li>
              </ul>
              <p className="mb-4 leading-7 text-foreground-secondary">
                You can control cookies through your browser settings. However, disabling certain cookies may limit your ability to use some features of our services.
              </p>
            </section>

            {/* Section 8 */}
            <section id="section-8" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">8. Third-Party Services</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                Our services integrate with third-party services that have their own privacy policies:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li><strong className="font-bold text-foreground">Supabase:</strong> <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 hover:text-primary-hover">Privacy Policy</a></li>
                <li><strong className="font-bold text-foreground">Facebook/Meta WhatsApp:</strong> <a href="https://www.facebook.com/privacy/explanation" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 hover:text-primary-hover">Privacy Policy</a></li>
                <li><strong className="font-bold text-foreground">Google Play:</strong> <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 hover:text-primary-hover">Privacy Policy</a></li>
                <li><strong className="font-bold text-foreground">Payment Processors:</strong> Subject to their respective privacy policies</li>
              </ul>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We encourage you to review the privacy policies of these third-party services. We are not responsible for the privacy practices of third parties.
              </p>
            </section>

            {/* Section 9 */}
            <section id="section-9" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">9. International Data Transfers</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                Your information may be transferred to and processed in countries other than your country of residence. These countries may have data protection laws that differ from those in your country. We ensure appropriate safeguards are in place to protect your information in accordance with this Privacy Policy.
              </p>
            </section>

            {/* Section 10 */}
            <section id="section-10" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">10. Children's Privacy</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                Our services are not intended for children under 18 years of age. We do not knowingly collect personal information from children. If you become aware that a child has provided us with personal information, please contact us immediately. If we discover that we have collected information from a child, we will delete it promptly.
              </p>
            </section>

            {/* Section 11 */}
            <section id="section-11" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">11. Financial Services Disclaimer</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                SavannaFX provides educational information and trading signals for informational purposes only. We are not a financial advisor, and the information provided should not be considered as financial advice. Trading in financial markets involves substantial risk of loss and is not suitable for all investors. Always conduct your own research and consult with a qualified financial advisor before making any trading decisions.
              </p>
            </section>

            {/* Section 12 */}
            <section id="section-12" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">12. Changes to This Privacy Policy</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                We may update this Privacy Policy from time to time to reflect changes in our practices, technology, legal requirements, or other factors. We will notify you of any material changes by:
              </p>
              <ul className="mb-4 list-disc space-y-2 pl-5 leading-7 text-foreground-secondary marker:text-primary">
                <li>Posting the updated Privacy Policy on this page</li>
                <li>Updating the "Last updated" date</li>
                <li>Sending you an email notification (for significant changes)</li>
                <li>Displaying a notice on our website or mobile app</li>
              </ul>
              <p className="mb-4 leading-7 text-foreground-secondary">
                Your continued use of our services after any changes constitutes acceptance of the updated Privacy Policy.
              </p>
            </section>

            {/* Section 13 */}
            <section id="section-13" className="scroll-mt-32 border-t border-border pt-10">
              <h2 className="type-h2 mb-5 text-foreground">13. Contact Us</h2>
              <p className="mb-4 leading-7 text-foreground-secondary">
                If you have any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:
              </p>
              <div className="rounded-xl border border-border bg-card p-6">
                <p className="type-h4 mb-3 text-foreground">SavannaFX</p>
                <p className="mb-2 text-foreground-secondary">
                  <strong className="font-bold text-foreground">Email:</strong> <a href="mailto:info@savannafx.co" className="text-primary underline underline-offset-4 hover:text-primary-hover">info@savannafx.co</a>
                </p>
                <p className="mb-2 text-foreground-secondary">
                  <strong className="font-bold text-foreground">Phone:</strong> <a href="tel:+255716885996" className="text-primary underline underline-offset-4 hover:text-primary-hover">+255716885996</a>
                </p>
                <p className="mb-2 text-foreground-secondary">
                  <strong className="font-bold text-foreground">Location:</strong> Dar es salaam, Tanzania
                </p>
                <p className="text-foreground-secondary">
                  <strong className="font-bold text-foreground">Website:</strong> <a href="https://www.savannafx.co" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4 hover:text-primary-hover">www.savannafx.co</a>
                </p>
              </div>
            </section>

            {/* Consent Statement */}
            <div className="rounded-xl border border-border bg-card p-6">
              <p className="text-sm leading-6 text-muted-foreground">
                By using SavannaFX's website, mobile application, and services, you consent to the collection and use of your information as described in this Privacy Policy. If you do not agree with this policy, please do not use our services.
              </p>
            </div>
          </article>
        </div>
      </main>

      <PageFooter />
    </div>
  );
};

export default Privacy;
