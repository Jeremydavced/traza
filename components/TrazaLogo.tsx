interface TrazaLogoProps {
  className?: string;
}

export function TrazaLogo({ className = "h-7 w-7" }: TrazaLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M5 5H13V19H27V27H5V5Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
        fill="#FFFFFF"
      />
      <path
        d="M5 10H8.5M5 14.5H8.5M5 19H9.5M10 27V23.5M14.5 27V23.5M19 27V23.5M23.5 27V23.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
