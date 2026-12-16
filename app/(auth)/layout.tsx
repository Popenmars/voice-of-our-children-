import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main id="main-content" className="flex-1">
        <div className="container-page flex justify-center py-12 sm:py-16">
          <div className="w-full max-w-lg">{children}</div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
