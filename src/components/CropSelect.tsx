"use client";

import { CROPS } from "@/lib/crops";
import { useI18n } from "@/lib/i18n";
import { useProfile } from "@/lib/profile";
import { Chip } from "./ui";

export function CropSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { t } = useI18n();
  const p = useProfile();
  const mine = p.crops.map((f) => f.cropId);
  return (
    <div className="scroll-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {[...CROPS].sort((a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id))).map((c) => (
        <Chip key={c.id} active={value === c.id} onClick={() => onChange(c.id)}><span>{c.icon}</span> {t(c.name)}</Chip>
      ))}
    </div>
  );
}
