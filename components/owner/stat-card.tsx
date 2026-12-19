import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const tones = {
  green: "bg-[#edf4e7] text-[#48a84d]",
  lavender: "bg-[#eeedf5] text-[#6f64d9]",
  rose: "bg-[#f1e3dd] text-[#8b594c]",
  sage: "bg-[#e3e7de] text-[#5a8a57]",
} as const;

export function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  detail,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: keyof typeof tones;
  detail: string;
}) {
  return (
    <Card className="overflow-hidden rounded-2xl border-[#e5ddd6] bg-white shadow-[0_5px_12px_rgba(64,44,34,.09)]">
      <CardContent className="flex min-h-[132px] items-center gap-4 p-5">
        <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${tones[tone]}`}>
          <Icon aria-hidden="true" size={28} strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <p className="text-3xl font-semibold tracking-tight text-[#503a34]">{value.toLocaleString()}</p>
          <p className="mt-1 text-sm font-medium text-[#63463f]">{label}</p>
          <p className="mt-1 text-xs text-[#8d7a72]">{detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}
