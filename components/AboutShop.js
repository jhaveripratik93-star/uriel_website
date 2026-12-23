import Reveal from "./Reveal";

function Icon({ d, children }) {
  return (
    <svg viewBox="0 0 24 24" className="ico mt-0.5 h-[22px] w-[22px] shrink-0 stroke-peacock-400" aria-hidden="true">
      {d ? <path d={d} /> : children}
    </svg>
  );
}

function Row({ icon, label, children }) {
  return (
    <div className="flex items-start gap-3.5">
      {icon}
      <div>
        <small className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-peacock-400">{label}</small>
        <div className="mt-0.5 text-[17px] text-ivory-50">{children}</div>
      </div>
    </div>
  );
}

const linkCls = "no-underline transition hover:text-peacock-400";

// Shown at the bottom of every page: the About story (light), then the shop's information (dark),
// laid out like engagengrow's "story" and "demo" sections.
export default function AboutShop({ about, shop }) {
  const paragraphs = about.text.split(/\n{2,}/).filter(Boolean);
  const [lead, ...rest] = paragraphs;
  const hasContact = shop.phone || shop.whatsapp || shop.email;

  return (
    <>
      <section id="about" aria-labelledby="about-title" className="alt block-pad scroll-mt-[76px]">
        <Reveal className={`wrap grid items-center gap-12 ${about.image ? "lg:grid-cols-[1fr_1.15fr] lg:gap-[72px]" : "text-center"}`}>
          <div>
            <span className="eyebrow">The house of Uriel</span>
            <h2 id="about-title" className="h2">{about.title}</h2>
            {lead && <p className={`lead ${about.image ? "" : "mx-auto"}`}>{lead}</p>}
            {rest.length > 0 && (
              <ul className={`checks ${about.image ? "" : "mx-auto max-w-[560px] text-left"}`}>
                {rest.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            )}
          </div>
          {about.image && (
            <div className="offset-panel flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={about.image} alt="" loading="lazy" className="shot aspect-[4/3] w-full object-cover" />
            </div>
          )}
        </Reveal>
      </section>

      <section id="shop" aria-labelledby="shop-title" className="dark on-dark block-pad scroll-mt-[76px]">
        <Reveal className="wrap grid items-start gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <span className="eyebrow">Visit the boutique</span>
            <h2 id="shop-title" className="h2">Come and see <em>the sparkle</em> in person.</h2>
            <p className="lead">{shop.name || "Uriel Diamonds by Vinay Jewellers"}. Every design on this site can be viewed in store.</p>
          </div>

          <div className="grid gap-6">
            {(shop.address || shop.mapUrl) && (
              <Row label="Address" icon={<Icon><path d="M12 21s-7-6.3-7-11.5A7 7 0 0 1 19 9.5C19 14.7 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></Icon>}>
                {shop.address && <span className="block whitespace-pre-line">{shop.address}</span>}
                {shop.mapUrl && <a href={shop.mapUrl} target="_blank" rel="noreferrer" className="link-arrow mt-2">Get directions</a>}
              </Row>
            )}
            {shop.phone && (
              <Row label="Phone" icon={<Icon d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />}>
                <a href={`tel:${shop.phone.replace(/[^\d+]/g, "")}`} className={linkCls}>{shop.phone}</a>
              </Row>
            )}
            {shop.whatsapp && (
              <Row label="WhatsApp" icon={<Icon d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5Z" />}>
                <a href={`https://wa.me/${shop.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className={linkCls}>Chat with us</a>
              </Row>
            )}
            {shop.email && (
              <Row label="Email" icon={<Icon><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Icon>}>
                <a href={`mailto:${shop.email}`} className={linkCls}>{shop.email}</a>
              </Row>
            )}
            {shop.hours && (
              <Row label="Opening hours" icon={<Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>}>
                <span className="block whitespace-pre-line text-[15px]">{shop.hours}</span>
              </Row>
            )}
            {!hasContact && !shop.address && !shop.hours && <p className="text-ivory-200/70">Shop details are coming soon.</p>}
          </div>
        </Reveal>
      </section>
    </>
  );
}
