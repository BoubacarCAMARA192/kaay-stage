import { cn } from "@/lib/utils";

export function Alert({
  tone = "info",
  className,
  children,
}: {
  tone?: "info" | "success" | "error" | "warning";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-lg border px-4 py-3 text-sm",
        {
          "border-sky-200 bg-sky-50 text-sky-900": tone === "info",
          "border-emerald-200 bg-emerald-50 text-emerald-900": tone === "success",
          "border-red-200 bg-red-50 text-red-900": tone === "error",
          "border-amber-200 bg-amber-50 text-amber-900": tone === "warning",
        },
        className,
      )}
    >
      {children}
    </div>
  );
}
