import Link from "next/link";
import { readDb } from "@/lib/db";
import JourneyCard from "@/components/JourneyCard";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Design Transformations | Uriel Diamonds",
  description: "See how a client's idea becomes a finished diamond jewel: the request, Vinay's customisation, and the final piece.",
};

export default async function Transformations() {
  const db = await readDb();
  const list = db.journeys.filter((j) => j.published);

  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Transformations" }]}
        eyebrow="Design transformations"
        title={<>From a client&apos;s idea to <em>a finished jewel</em>.</>}
        intro="Every piece starts with a request. Vinay reimagines it with his own designs, and the approved jewel is crafted by hand."
      />

      {list.length === 0 ? (
        <p className="block-pad text-center text-ink-muted">New transformations are coming soon.</p>
      ) : (
        // Each transformation gets its own section, alternating ivory tones like engagengrow's .alt sections.
        list.map((j, n) => (
          <section key={j.id} aria-label={j.title} className={`block-pad ${n % 2 === 1 ? "alt" : ""}`}>
            <Reveal className="wrap">
              <p className="mb-3 text-center font-serif text-[18px] italic text-peacock-600">No. {String(n + 1).padStart(2, "0")}</p>
              <JourneyCard journey={j} />
            </Reveal>
          </section>
        ))
      )}

      <section className="bg-ivory-200 py-24 text-center sm:py-[130px]">
        <div className="wrap">
          <span className="eyebrow">Your turn</span>
          <h2 className="h2 mx-auto max-w-[760px]">Tell us what you imagine. <em>Vinay will design it.</em></h2>
          <Link href="/request" className="btn-ink mt-10">Request your own transformation</Link>
        </div>
      </section>
    </>
  );
}
