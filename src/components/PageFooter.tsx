import { Link } from "react-router-dom";
import BrandLogo from "@/components/brand/BrandLogo";
import RiskNote from "@/components/common/RiskNote";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import {
  ABOUT_PATH,
  BRAND_SIGNATURE,
  BROKERS_PATH,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  OFFERINGS,
  SOCIAL_LINKS,
  STORE_LINKS,
} from "@/components/landing/content";
import { ActLink, JumpLink } from "@/components/landing/ui";

const linkClass = "inline-flex min-h-[36px] items-center text-foreground-secondary transition-colors duration-fast hover:text-primary";
const headingClass = "mb-3 text-sm font-bold text-foreground";
const external = [...SOCIAL_LINKS, ...STORE_LINKS].filter((l) => l.href);

const PageFooter = () => {
  const { session } = useSupabaseSession();
  return (
    <footer className="theme-dark border-t border-border bg-background text-[15px] text-muted-foreground">
      <div className="mx-auto max-w-[1600px] px-[clamp(1.25rem,5vw,4.5rem)] pb-8 pt-14 md:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.8fr_1fr_1fr_1.2fr]">
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" aria-label="SavannaFX home" className="-ml-[9px] -mt-2 inline-flex">
              <BrandLogo width={164} label="" />
            </Link>
            <p className="mt-3 text-xl font-bold text-primary">{BRAND_SIGNATURE}</p>
            <p className="mt-2 max-w-[40ch] text-foreground-secondary">
              Forex education, market insights, trading tools and mentorship for a more informed generation of traders. Born in Tanzania.
            </p>
          </div>

          <nav aria-label="Explore">
            <h2 className={headingClass}>Explore</h2>
            <ul>
              {OFFERINGS.map((o) => (
                <li key={o.id}>
                  <Link to={session ? o.to : o.page} className={linkClass}>
                    {o.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="SavannaFX">
            <h2 className={headingClass}>SavannaFX</h2>
            <ul>
              <li><Link to={ABOUT_PATH} className={linkClass}>About us</Link></li>
              <li>
                {session ? (
                  <Link to={`${ABOUT_PATH}#approach`} className={linkClass}>Our approach</Link>
                ) : (
                  <ActLink to="approach" className={linkClass}>Our approach</ActLink>
                )}
              </li>
              <li><Link to="/privacy" className={linkClass}>Privacy policy</Link></li>
              <li><JumpLink to="risk-disclosure" className={linkClass}>Risk disclosure</JumpLink></li>
            </ul>
          </nav>

          <div id="contact" tabIndex={-1} className="site-anchor col-span-2 self-start lg:col-span-1">
            <h2 className={headingClass}>Connect</h2>
            <ul>
              <li><a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>Contact</a></li>
              <li><Link to={BROKERS_PATH} className={linkClass}>Broker partnerships</Link></li>
              {external.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{l.label}</a>
                </li>
              ))}
            </ul>
            <address className="mt-3 border-t border-border pt-3 not-italic">
              <ul>
                <li><a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a></li>
                <li><a href={CONTACT_PHONE.href} className={linkClass}>{CONTACT_PHONE.label}</a></li>
                <li className="flex min-h-[36px] items-center">Dar es Salaam, Tanzania</li>
              </ul>
            </address>
          </div>
        </div>

        <div id="risk-disclosure" tabIndex={-1} className="site-anchor mt-12">
          <RiskNote title="Risk Disclaimer:" className="border-border-strong p-5 text-[15px] leading-relaxed md:p-6 [&_div]:text-foreground-secondary">
            Trading in financial markets involves substantial risk of loss and is not suitable for all investors. Past performance is not indicative of future results. The information provided on this website is for educational purposes only and should not be considered as financial advice. Always conduct your own research and consult with a qualified financial advisor before making any trading decisions. SavannaFX does not guarantee any specific results or profits from trading activities.
          </RiskNote>
        </div>

        <p className="mt-8 text-sm">© {new Date().getFullYear()} SavannaFX. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default PageFooter;
