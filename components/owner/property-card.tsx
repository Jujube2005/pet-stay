import { BedDouble, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PropertyCover } from "@/components/owner/property-cover";
import type { OwnerProperty } from "@/lib/owner-dashboard";

function statusStyle(status: string) {
  if (status === "Approved") return "bg-[#e4ebe0] text-[#6f8e70]";
  if (status === "Pending") return "bg-[#f5eddb] text-[#9a7846]";
  if (status === "Rejected") return "bg-[#f2e2de] text-[#a55f52]";
  return "bg-[#eee9e4] text-[#786a63]";
}

export function PropertyCard({ property }: { property: OwnerProperty }) {
  const location = [...new Set([property.address, property.district, property.province].filter(Boolean))].join(", ");

  return (
    <Card className="overflow-hidden rounded-2xl border-0 bg-transparent shadow-none">
      <PropertyCover name={property.name} imageUrl={property.coverImage} />

      <div className="px-3 pb-2 pt-3 sm:px-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-medium text-[#63463f] sm:text-[17px]">{property.name}</h2>
            <p className="mt-1 flex min-w-0 items-start gap-1.5 text-sm text-[#63463f]">
              <MapPin size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span className="line-clamp-2">{location || "Location not provided"}</span>
            </p>
          </div>
          <Badge variant="secondary" className={`mt-0.5 shrink-0 rounded-full border-0 px-3 py-1 text-xs font-medium ${statusStyle(property.approvalStatus)}`}>
            {property.approvalStatus}
          </Badge>
        </div>
        {property.description && <p className="mt-2 line-clamp-2 text-sm leading-5 text-[#88766e]">{property.description}</p>}
        <div className="mt-3 flex items-center gap-5 border-t border-[#cfc8c2] px-1 pt-3 text-sm text-[#63463f]">
          <span className="inline-flex items-center gap-1.5">
            <BedDouble size={19} className="text-[#ba7355]" aria-hidden="true" />
            {property.roomCount} {property.roomCount === 1 ? "Room" : "Rooms"}
          </span>
        </div>
      </div>
    </Card>
  );
}
