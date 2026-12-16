import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">Page not found</p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-primary-deep">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        The page may have been moved or is no longer available. You can return home or start a
        conversation with our team.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonStyles("primary", "md")}>
          Back to home
        </Link>
        <Link href="/talk" className={buttonStyles("secondary", "md")}>
          Talk to us
        </Link>
      </div>
    </div>
  );
}
