import Link from "next/link";

// Text logo until the client supplies the real logo file. A small diamond mark sits beside the name.
export default function Logo({ light = true, className = "" }) {
  return (
    <Link href="/" aria-label="Uriel Diamonds by Vinay Jewellers - home" className={`flex items-center gap-3 no-underline ${className}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <path d="M16 3 28 13 16 29 4 13Z" fill="none" stroke="#4dbdae" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M4 13h24M11 13l5-10 5 10-5 16Z" fill="none" stroke="#4dbdae" strokeWidth="1" strokeLinejoin="round" opacity=".7" />
      </svg>
      <span className="leading-none">
        <span className={`block font-serif text-[22px] font-medium tracking-[0.22em] ${light ? "text-ivory-50" : "text-ink-900"}`}>URIEL</span>
        <span className={`mt-1 hidden whitespace-nowrap text-[9px] sm:block font-semibold uppercase tracking-[0.3em] ${light ? "text-peacock-400" : "text-peacock-600"}`}>Diamonds · Vinay Jewellers</span>
      </span>
    </Link>
  );
}
