"use client";

import { usePathname } from "next/navigation";

const CHAT_ROUTE = /^\/(?:talk\/(?!resume$)[^/]+|messages\/[^/]+)$/;

export function isChatRoute(pathname: string) {
  return CHAT_ROUTE.test(pathname);
}

export function ChatAwareFooter({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isChatRoute(pathname)) return null;
  return <>{children}</>;
}

export function AppLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isChat = isChatRoute(pathname);

  return (
    <div
      className={
        isChat
          ? "container-page py-5 md:h-[calc(100dvh-4.5rem)] md:overflow-hidden md:py-4"
          : "container-page py-8 sm:py-12"
      }
    >
      {children}
    </div>
  );
}
