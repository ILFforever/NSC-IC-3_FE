export default function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 24"
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 12 H14 L18 6 L22 18 L26 12 H40" />
      <path d="M44 12 a4 4 0 0 1 8 0 a4 4 0 0 1 8 0 c0 4 -8 8 -8 8 s-8 -4 -8 -8 z" fill="currentColor" stroke="none" opacity="0.85" />
    </svg>
  );
}
