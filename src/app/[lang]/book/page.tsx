import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "../dictionaries";
import { BookingForm } from "./BookingForm";
import { db } from "@/lib/db";
import { alternates, formatPrice, pick } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[lang]/book">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const d = await getDictionary(lang);
  return {
    title: d.meta.bookTitle,
    description: d.meta.bookDesc,
    alternates: alternates(lang, "/book"),
    openGraph: { title: d.meta.bookTitle, description: d.meta.bookDesc, url: `/${lang}/book`, locale: lang },
  };
}

export default async function Book({ params, searchParams }: PageProps<"/[lang]/book">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const d = await getDictionary(lang);
  const [services, barbers] = await Promise.all([
    db.service.findMany({ where: { active: true }, orderBy: { priceCents: "asc" } }),
    db.barber.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-4xl font-bold">{d.book.title}</h1>
      <BookingForm
        lang={lang}
        dict={d.book}
        services={services.map((s) => ({ id: s.id, slug: s.slug, name: pick(s, "name", lang), durationMin: s.durationMin, price: formatPrice(s.priceCents, lang) }))}
        barbers={barbers.map((b) => ({ id: b.id, slug: b.slug, name: b.name }))}
        initialService={one(sp.service)}
        initialBarber={one(sp.barber)}
      />
    </div>
  );
}
