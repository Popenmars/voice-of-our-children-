import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import {
  AppLayoutContent,
  ChatAwareFooter,
} from "@/components/layout/chat-aware-layout";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main id="main-content" className="flex-1">
        <AppLayoutContent>{children}</AppLayoutContent>
      </main>
      <ChatAwareFooter>
        <PublicFooter />
      </ChatAwareFooter>
    </div>
  );
}
