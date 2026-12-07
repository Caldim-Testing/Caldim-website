"use client";

import React from "react";
import { MapPin, Phone } from "lucide-react";
import { OFFICE_LOCATIONS } from "@/lib/officeLocations";

export type OfficeLocationsVariant = "footer" | "touch" | "channels" | "office-panel";

export interface OfficeLocationsListProps {
  variant?: OfficeLocationsVariant;
  headingAs?: "h3" | "h4" | "h5";
  className?: string;
}

const VARIANT_CONFIG: Record<
  OfficeLocationsVariant,
  {
    gridClass: string;
    cardClass: string;
    iconClass: string;
    headingClass: string;
    addressClass: string;
    phoneRowClass: string;
    linkClass: string;
  }
> = {
  footer: {
    gridClass: "grid grid-cols-1 sm:grid-cols-2 gap-3",
    cardClass:
      "rounded-xl bg-[#F8FAFC] border border-[#D9E2EE] p-3 flex flex-col justify-between gap-2 min-w-0",
    iconClass: "text-[#17191C]",
    headingClass: "font-sans text-xs font-bold text-[#17191C] tracking-tight leading-snug",
    addressClass: "font-sans text-[11.5px] text-[#56616D] leading-snug break-words",
    phoneRowClass: "pt-1.5 border-t border-[#D9E2EE]/70 flex items-center gap-1.5 text-[11.5px] font-sans",
    linkClass: "font-semibold text-[#17191C] hover:text-[#2563EB] transition-colors whitespace-nowrap",
  },
  touch: {
    gridClass: "grid grid-cols-1 sm:grid-cols-2 gap-3",
    cardClass:
      "rounded-xl bg-white border border-[#D9E2EE] p-3.5 shadow-2xs flex flex-col justify-between gap-2.5 min-w-0",
    iconClass: "text-orange-600",
    headingClass: "font-sans text-xs font-bold text-[#27313A] tracking-tight leading-snug",
    addressClass: "font-sans text-[11.5px] text-[#56616D] leading-relaxed break-words",
    phoneRowClass: "pt-2 border-t border-[#D9E2EE]/70 flex items-center gap-1.5 text-[11.5px] font-sans",
    linkClass: "font-semibold text-[#27313A] hover:text-orange-600 transition-colors whitespace-nowrap",
  },
  channels: {
    gridClass: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3",
    cardClass:
      "rounded-xl bg-[#F8FAFC] border border-[#D9E2EE] p-3.5 flex flex-col justify-between gap-2 min-w-0",
    iconClass: "text-[#2563EB]",
    headingClass: "font-sans text-xs font-bold text-[#27313A] tracking-tight leading-snug",
    addressClass: "font-sans text-xs text-[#56616D] leading-relaxed break-words",
    phoneRowClass: "pt-2 border-t border-[#D9E2EE]/70 flex items-center gap-1.5 text-xs font-sans",
    linkClass: "font-mono font-bold text-[#27313A] hover:text-[#2563EB] transition-colors whitespace-nowrap",
  },
  "office-panel": {
    gridClass: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3",
    cardClass:
      "rounded-xl bg-[#F8FAFC] border border-[#D9E2EE] p-3.5 flex flex-col justify-between gap-2 min-w-0",
    iconClass: "text-[#2563EB]",
    headingClass: "font-sans text-xs font-bold text-[#27313A] tracking-tight leading-snug",
    addressClass: "font-sans text-xs text-[#56616D] leading-relaxed break-words",
    phoneRowClass: "pt-2 border-t border-[#D9E2EE]/70 flex items-center gap-1.5 text-xs font-sans",
    linkClass: "font-mono font-bold text-[#27313A] hover:text-[#2563EB] transition-colors whitespace-nowrap",
  },
};

/**
 * Renders both Head Office and Branch Office blocks consistently across Footer and Contact sections.
 */
export const OfficeLocationsList: React.FC<OfficeLocationsListProps> = ({
  variant = "footer",
  headingAs: HeadingTag = "h4",
  className = "",
}) => {
  const styles = VARIANT_CONFIG[variant];

  return (
    <div className={`${styles.gridClass} ${className}`.trim()}>
      {OFFICE_LOCATIONS.map((office) => (
        <div key={office.id} className={styles.cardClass}>
          <div className="space-y-1.5">
            <div className="flex items-start gap-1.5">
              <MapPin
                size={14}
                className={`${styles.iconClass} shrink-0 mt-0.5`}
                aria-hidden="true"
              />
              <HeadingTag className={styles.headingClass}>{office.heading}</HeadingTag>
            </div>
            <p className={styles.addressClass}>{office.address}</p>
          </div>

          <div className={styles.phoneRowClass}>
            <Phone
              size={13}
              className={`${styles.iconClass} shrink-0`}
              aria-hidden="true"
            />
            <span className="text-[#56616D]">Office:</span>
            <a
              href={office.phoneHref}
              className={styles.linkClass}
              aria-label={`Call ${office.heading} at ${office.phoneDisplay}`}
            >
              {office.phoneDisplay}
            </a>
          </div>
        </div>
      ))}
    </div>
  );
};
