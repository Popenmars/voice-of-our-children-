import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "gold"
  | "danger"
  | "outline"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-white shadow-sm hover:bg-primary-dark active:bg-primary-deep disabled:bg-primary/50",
  secondary:
    "bg-white text-primary-deep border border-line shadow-sm hover:border-primary/40 hover:bg-primary-soft/60 disabled:opacity-60",
  gold: "bg-gold text-ink shadow-sm hover:bg-[#c2922c] active:bg-[#b38628] disabled:opacity-60",
  danger:
    "bg-danger text-white shadow-sm hover:bg-danger-dark active:bg-danger-dark disabled:bg-danger/50",
  outline:
    "border border-primary/30 bg-transparent text-primary hover:bg-primary-soft disabled:opacity-60",
  ghost: "bg-transparent text-ink hover:bg-black/5 disabled:opacity-50",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2",
  icon: "h-10 w-10 p-0",
};

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-full font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return <button type={type} className={buttonStyles(variant, size, className)} {...props} />;
}
