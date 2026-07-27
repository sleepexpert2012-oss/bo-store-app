import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const shared = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  strokeWidth: 1.8,
  viewBox: "0 0 24 24",
};

export function LeafIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...shared} {...props}>
      <path d="M19.7 4.3C13.2 4.8 7.3 7 5.2 11.1c-1.5 3-.4 6.1 2.4 7.2 3.8 1.5 7.7-1.9 9.7-5.7 1.5-2.8 2.1-5.7 2.4-8.3Z" />
      <path d="M4.3 20c2.8-4.8 6.7-8.4 11.8-10.6" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...shared} {...props}>
      <path d="m5 12.5 4.2 4.2L19 7" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...shared} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.8v4.8l3.2 1.8" />
    </svg>
  );
}

export function ArrowIcon(props: IconProps) {
  return (
    <svg aria-hidden="true" {...shared} {...props}>
      <path d="M5 12h14M14 7l5 5-5 5" />
    </svg>
  );
}
