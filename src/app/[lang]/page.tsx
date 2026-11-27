import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "./dictionaries";
import { alternates, siteUrl } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const d = await getDictionary(lang);
  return {
    title: d.meta.homeTitle,
    description: d.meta.homeDesc,
    alternates: alternates(lang),
    openGraph: { title: d.meta.homeTitle, description: d.meta.homeDesc, url: `/${lang}`, locale: lang },
    twitter: { title: d.meta.homeTitle, description: d.meta.homeDesc },
  };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);

  // Structured data only states what the demo actually contains. No address, rating or phone is invented.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    name: "BarberFlow Demo Barbershop",
    description: d.meta.homeDesc,
    url: `${siteUrl}/${lang}`,
    inLanguage: lang,
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "18:00" },
    ],
    hasOfferCatalog: { "@type": "OfferCatalog", name: d.services.title, url: `${siteUrl}/${lang}/services` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="bg-charcoal text-[#f5efe4]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#e0b25a]">{d.home.eyebrow}</p>
            <h1 className="text-4xl font-bold leading-tight md:text-6xl">{d.home.title}</h1>
            <p className="mt-5 max-w-lg text-lg text-[#d8cdbb]">{d.home.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${lang}/book`} className="btn !bg-[#e0b25a] !border-[#e0b25a] !text-[#1b1613]">
                {d.home.cta}
              </Link>
              <Link href={`/${lang}/services`} className="btn btn-ghost !text-[#f5efe4] !border-[#f5efe4]">
                {d.home.seeServices}
              </Link>
            </div>
          </div>
          <div aria-hidden="true" className="relative mx-auto aspect-[4/5] w-full max-w-sm">
            <svg viewBox="0 0 320 400" className="h-full w-full">
              <rect width="320" height="400" rx="8" fill="#2a2320" />
              <circle cx="160" cy="150" r="70" fill="#e0b25a" opacity=".16" />
              <path d="M70 330 L250 70" stroke="#e0b25a" strokeWidth="14" strokeLinecap="round" />
              <path d="M110 330 L290 70" stroke="#f5efe4" strokeWidth="6" strokeLinecap="round" opacity=".7" />
              <rect x="40" y="340" width="240" height="10" rx="5" fill="#e0b25a" />
            </svg>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-3" aria-label="Why BarberFlow">
        {[
          [d.home.why1, d.home.why1d],
          [d.home.why2, d.home.why2d],
          [d.home.why3, d.home.why3d],
        ].map(([t, text]) => (
          <div key={t} className="card">
            <h2 className="text-xl font-bold">{t}</h2>
            <p className="mt-2 text-muted">{text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-2">
        <div className="card">
          <h2 className="text-xl font-bold">{d.home.hoursTitle}</h2>
          <p className="mt-2">{d.home.hours}</p>
          <p>{d.home.closed}</p>
        </div>
        <div className="card">
          <h2 className="text-xl font-bold">{d.home.locationTitle}</h2>
          <p className="mt-2 text-muted">{d.home.location}</p>
        </div>
      </section>
    </>
  );
}
