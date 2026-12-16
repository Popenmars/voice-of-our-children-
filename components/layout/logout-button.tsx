"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { Spinner } from "@/components/ui/feedback";

export function LogoutButton({
  variant = "ghost",
  size = "sm",
  className,
  label = "Sign out",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          await logoutAction();
          router.push("/");
          router.refresh();
        });
      }}
    >
      {pending ? <Spinner /> : <LogOut className="h-4 w-4" aria-hidden="true" />}
      {label}
    </Button>
  );
}
