import { Link } from "react-router-dom";
import BrandLogo from "@/components/brand/BrandLogo";
import RiskNote from "@/components/common/RiskNote";
import { CONTACT_EMAIL, ENQUIRY_PATH, STARTS } from "@/components/landing/content";
import { MemberLink } from "@/components/landing/ui";

const linkClass = "inline-flex min-h-[36px] items-center text-foreground-secondary transition-colors duration-fast hover:text-primary";
const headingClass = "mb-3 text-sm font-bold text-foreground";

const PageFooter = () => (
  <footer className="border-t border-border bg-background text-[15px] text-muted-foreground">
    <div className="mx-auto max-w-[1600px] px-[clamp(1.25rem,5vw,4.5rem)] pb-8 pt-14 md:pt-16">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link to="/" aria-label="SavannaFX home" className="-ml-[9px] -mt-2 inline-flex">
            <BrandLogo width={164} label="" />
          </Link>
          <p className="mt-3 max-w-[34ch]">Trading education for people who want to understand the market and make informed, disciplined decisions.</p>
        </div>

        <nav aria-label="Learn">
          <h2 className={headingClass}>Learn</h2>
          <ul>
            {STARTS.map((s) => (
              <li key={s.id}>
                <MemberLink to={s.to} className={linkClass}>
                  {s.name}
                </MemberLink>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Account">
          <h2 className={headingClass}>Account</h2>
          <ul>
            <li><MemberLink to="/dashboard" className={linkClass}>Dashboard</MemberLink></li>
            <li><MemberLink to="/dashboard/lot-size" className={linkClass}>Lot size calculator</MemberLink></li>
            <li><MemberLink to={ENQUIRY_PATH} className={linkClass}>Send an enquiry</MemberLink></li>
            <li><Link to="/privacy" className={linkClass}>Privacy Policy</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className={headingClass}>Contact</h2>
          <address className="not-italic">
            <ul>
              <li><a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a></li>
              <li><a href="tel:+255716885996" className={linkClass}>+255 716 885 996</a></li>
              <li className="flex min-h-[36px] items-center">Dar es Salaam, Tanzania</li>
            </ul>
          </address>
        </div>
      </div>

      <RiskNote title="Risk Disclaimer:" className="mt-12 border-border-strong p-5 text-[15px] leading-relaxed md:p-6 [&_div]:text-foreground-secondary">
        Trading in financial markets involves substantial risk of loss and is not suitable for all investors. Past performance is not indicative of future results. The information provided on this website is for educational purposes only and should not be considered as financial advice. Always conduct your own research and consult with a qualified financial advisor before making any trading decisions. SavannaFX does not guarantee any specific results or profits from trading activities.
      </RiskNote>

      <p className="mt-8 text-sm">© {new Date().getFullYear()} SavannaFX. All rights reserved.</p>
    </div>
  </footer>
);

export default PageFooter;
