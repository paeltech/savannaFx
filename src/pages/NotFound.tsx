import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import BrandLogo from "@/components/brand/BrandLogo";
import ShieldContour from "@/components/brand/ShieldContour";
import { Reveal } from "@/components/dashboard/motion";
import { Button } from "@/components/ui/button";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";

const NotFound = () => {
  const location = useLocation();
  const { session } = useSupabaseSession();

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname,
    );
  }, [location.pathname]);

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-background">
      <ShieldContour
        className="absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,transparent_22%,black_70%)]"
        innerSize={320}
        spacing={70}
        strokeWidth={1.2}
        opacityRange={[0.4, 0.1]}
        reveal
      />
      <header className="p-4 sm:p-6">
        <Link to="/" className="inline-block rounded-md" aria-label="SavannaFX home">
          <BrandLogo width={140} label="" />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-24 text-center">
        <Reveal className="max-w-lg">
          <p className="type-overline text-primary">Error 404</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight [text-wrap:balance] sm:text-5xl">This page is off the map.</h1>
          <p className="mt-4 text-foreground-secondary">
            The address may be mistyped, or the page may have moved.
          </p>
          <Button asChild size="lg" className="mt-8 font-bold">
            <Link to={session ? "/dashboard" : "/"}>{session ? "Go to dashboard" : "Back to home"}</Link>
          </Button>
        </Reveal>
      </main>
    </div>
  );
};

export default NotFound;
