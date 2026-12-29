export default function WaitingClock({ className = "size-10" }: { className?: string }) {
  return (
    <span role="img" aria-label="Waiting for result" className={`inline-flex shrink-0 items-center justify-center ${className}`}>
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-full w-full motion-safe:animate-spin">
        <circle cx="12" cy="12" r="9" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M12 3a9 9 0 0 1 9 9" stroke="#0891b2" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}
