import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../dictionaries";
import { db } from "@/lib/db";
import { alternates, formatPrice, pick, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const d = await getDictionary(lang);
  return {
    title: d.meta.servicesTitle,
    description: d.meta.servicesDesc,
    alternates: alternates(lang, "/services"),
    openGraph: { title: d.meta.servicesTitle, description: d.meta.servicesDesc, url: `/${lang}/services`, locale: lang },
  };
}

export default async function Services({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const d = await getDictionary(lang);
  const services = await db.service.findMany({ where: { active: true }, orderBy: { priceCents: "asc" } });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: services.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: pick(s, "name", lang),
        description: pick(s, "desc", lang),
        offers: { "@type": "Offer", price: (s.priceCents / 100).toFixed(2), priceCurrency: "EUR", url: `${siteUrl}/${lang}/book?service=${s.slug}` },
      },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <h1 className="text-4xl font-bold">{d.services.title}</h1>
      <ul className="mt-8 grid gap-4">
        {services.map((s) => (
          <li key={s.id} className="card flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">{pick(s, "name", lang)}</h2>
              <p className="text-muted">{pick(s, "desc", lang)}</p>
              <p className="mt-1 text-sm">
                {s.durationMin} {d.services.minutes} · <strong>{formatPrice(s.priceCents, lang)}</strong>
              </p>
            </div>
            <Link href={`/${lang}/book?service=${s.slug}`} className="btn">
              {d.services.book}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
