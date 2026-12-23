// Shared by the home page and the admin live preview.
// Styled like engagengrow's "story" section: text on one side, a framed photo on a tinted offset panel on the other.
export default function PromoBanner({ promo }) {
  if (!promo?.headline) return null;
  const cta = promo.ctaLabel && promo.ctaLink && (
    <a href={promo.ctaLink} className="btn-ink mt-9">{promo.ctaLabel}</a>
  );

  return (
    <section aria-label="Promotion" className="bg-ivory-200 py-[84px] sm:py-[120px]">
      <div className={`wrap grid items-center gap-12 ${promo.image ? "lg:grid-cols-[1fr_1.15fr] lg:gap-[72px]" : "text-center"}`}>
        <div>
          {promo.eyebrow && <span className="eyebrow">{promo.eyebrow}</span>}
          <h2 className={`h2 ${promo.image ? "" : "mx-auto max-w-[760px]"}`}>{promo.headline}</h2>
          {promo.text && <p className={`lead ${promo.image ? "" : "mx-auto"}`}>{promo.text}</p>}
          {cta}
        </div>
        {promo.image && (
          <div className="offset-panel rev flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={promo.image} alt={promo.headline} className="shot aspect-[4/3] w-full object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}
