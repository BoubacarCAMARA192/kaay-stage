import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    {
      "bg-emerald-700 text-white hover:bg-emerald-800": variant === "primary",
      "bg-emerald-50 text-emerald-800 hover:bg-emerald-100": variant === "secondary",
      "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50": variant === "outline",
      "text-slate-700 hover:bg-slate-100": variant === "ghost",
      "bg-red-600 text-white hover:bg-red-700": variant === "danger",
      "px-3 py-1.5 text-sm": size === "sm",
      "px-4 py-2 text-sm": size === "md",
      "px-5 py-3 text-base": size === "lg",
    },
    className,
  );
}

export function Button({
  variant,
  size,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button className={buttonVariants({ variant, size, className })} {...props} />
  );
}
