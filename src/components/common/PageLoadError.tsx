/** Shown when a page's code could not be downloaded, for example while offline. */
const PageLoadError = () => (
  <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
    <h1 className="text-2xl font-extrabold">This page couldn't load</h1>
    <p className="text-muted-foreground">Check your connection and try again.</p>
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="rounded-md bg-primary px-5 py-2.5 font-bold text-primary-foreground"
    >
      Try again
    </button>
  </main>
);

export default PageLoadError;
