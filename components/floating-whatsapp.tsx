export default function FloatingWhatsApp({ phoneNumber }: { phoneNumber: string }) {
  const digits = phoneNumber.replace(/\D/g, "");
  if (!digits) return null;

  return <a
    href={`https://wa.me/${digits}`}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Contact us on WhatsApp (opens in a new tab)"
    className="fixed bottom-[calc(16px+env(safe-area-inset-bottom))] left-1/2 z-50 inline-flex min-h-[60px] min-w-[200px] max-w-[calc(100%-32px)] -translate-x-1/2 items-center justify-center gap-3 rounded-full bg-[#1bce5e] px-6 py-3 text-xl font-extrabold text-white shadow-lg transition-colors hover:bg-[#159c47] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-800"
  >
    <svg viewBox="0 0 24 24" className="h-7 w-7 shrink-0" fill="none" aria-hidden="true">
      <path d="M20 11.5a8.5 8.5 0 0 1-12.4 7.6L3 20.5l1.4-4.6A8.5 8.5 0 1 1 20 11.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 7.5c-.7.8-.3 2.9 1.6 4.8 1.9 1.9 4 2.3 4.8 1.6l.9-1.1-2-1.1-.8.7c-.9-.3-2-1.4-2.3-2.3l.7-.8-1.1-2L8 7.5Z" fill="currentColor" />
    </svg>
    <span>WhatsApp</span>
  </a>;
}
