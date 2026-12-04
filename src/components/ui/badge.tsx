import { cn } from "@/lib/utils";

type Tone = "neutral" | "green" | "amber" | "blue" | "red" | "purple";

const tones: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700",
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  blue: "bg-sky-100 text-sky-800",
  red: "bg-red-100 text-red-800",
  purple: "bg-violet-100 text-violet-800",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export const statusTone: Record<string, Tone> = {
  SENT: "blue",
  IN_REVIEW: "amber",
  PRESELECTED: "purple",
  INTERVIEW: "purple",
  ACCEPTED: "green",
  REFUSED: "red",
  DRAFT: "neutral",
  PENDING_REVIEW: "amber",
  PUBLISHED: "green",
  CLOSED: "neutral",
  REJECTED: "red",
  ARCHIVED: "neutral",
  PENDING: "amber",
  VERIFIED: "green",
  ACTIVE: "green",
  SUSPENDED: "red",
  OPEN: "amber",
  REVIEWING: "blue",
  RESOLVED: "green",
  DISMISSED: "neutral",
};
