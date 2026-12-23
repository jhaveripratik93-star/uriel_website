import RequestForm from "./RequestForm";
import Breadcrumb from "@/components/Breadcrumb";

export const metadata = { title: "Request a Design | Uriel Diamonds" };

const steps = [
  { t: "Share your idea", d: "Describe the piece and add any reference photos." },
  { t: "Vinay customises it", d: "You receive tailored design options to choose from." },
  { t: "Crafted for you", d: "The approved design is made by hand and delivered." },
];

const TYPES = ["Ring", "Earrings", "Chain", "Bracelet", "Other"];

// Laid out like engagengrow's dark "demo" section: text and steps on the left, a light form card on the right.
export default function RequestPage({ searchParams }) {
  // "Enquire about this piece" links pre-fill the form.
  const type = TYPES.includes(searchParams?.type) ? searchParams.type : "";
  const item = typeof searchParams?.item === "string" ? searchParams.item.slice(0, 100) : "";
  const defaults = { type, details: item ? `I am interested in: ${item}\n\n` : "" };

  return (
    <>
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Request a Design" }]} dark />
      <section className="hero-bg on-dark">
        <div className="wrap grid items-start gap-14 pb-24 pt-14 sm:pt-20 lg:grid-cols-2 lg:gap-20">
          <div className="lg:sticky lg:top-28">
            <span className="eyebrow">Bespoke service</span>
            <h1 className="h1 mt-5">Tell us what <em>you imagine</em>.</h1>
            <p className="lead">Vinay will review your idea personally and come back to you with customised design options.</p>

            <ol className="mt-12 grid list-none gap-7">
              {steps.map((s, i) => (
                <li key={s.t} className="flex gap-5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-peacock-400 font-serif text-xl text-peacock-400" aria-hidden="true">{i + 1}</span>
                  <span>
                    <strong className="block font-serif text-[19px] font-medium text-ivory-50">{s.t}</strong>
                    <span className="mt-1 block text-sm text-ivory-200/70">{s.d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="form-card">
            <h2 className="text-[28px]">Your request</h2>
            <p className="mt-1.5 text-[14.5px] text-ink-muted">Fields marked * are required.</p>
            <div className="mt-8">
              <RequestForm defaults={defaults} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
