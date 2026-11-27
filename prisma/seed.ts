import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL }) });

const services = [
  { slug: "classic-cut", durationMin: 30, priceCents: 2800, nameEn: "Classic cut", nameNl: "Klassieke knipbeurt", nameFr: "Coupe classique",
    descEn: "Scissor or clipper cut with a hot-towel finish.", descNl: "Schaar- of tondeuseknipbeurt met warme handdoek.", descFr: "Coupe aux ciseaux ou à la tondeuse, finition serviette chaude." },
  { slug: "cut-and-style-90", durationMin: 90, priceCents: 6500, nameEn: "Haircut & styling (90 min)", nameNl: "Knipbeurt & styling (90 min)", nameFr: "Coupe & coiffage (90 min)",
    descEn: "Full consultation, precision cut, wash and styling.", descNl: "Volledig adviesgesprek, precisieknipbeurt, wassen en stylen.", descFr: "Consultation complète, coupe de précision, shampoing et coiffage." },
  { slug: "beard-trim", durationMin: 30, priceCents: 2200, nameEn: "Beard trim", nameNl: "Baard trimmen", nameFr: "Taille de barbe",
    descEn: "Shape, trim and line-up with a straight razor edge.", descNl: "Vormen, trimmen en afwerken met een scheermes.", descFr: "Mise en forme et contours au rasoir droit." },
  { slug: "hot-towel-shave", durationMin: 45, priceCents: 3500, nameEn: "Hot towel shave", nameNl: "Scheerbeurt met warme handdoek", nameFr: "Rasage serviette chaude",
    descEn: "Traditional straight-razor shave.", descNl: "Traditionele scheerbeurt met open scheermes.", descFr: "Rasage traditionnel au coupe-chou." },
];

const barbers = [
  { slug: "jonas", name: "Jonas Peeters", bioEn: "Ten years of classic cuts and fades (demo profile).", bioNl: "Tien jaar ervaring met klassieke knipbeurten en fades (demoprofiel).", bioFr: "Dix ans d'expérience en coupes classiques et dégradés (profil de démonstration)." },
  { slug: "amelie", name: "Amélie Dubois", bioEn: "Specialist in beards and straight-razor work (demo profile).", bioNl: "Specialist in baarden en scheermeswerk (demoprofiel).", bioFr: "Spécialiste des barbes et du rasage au coupe-chou (profil de démonstration)." },
  { slug: "karim", name: "Karim Janssens", bioEn: "Modern styling and texture (demo profile).", bioNl: "Moderne styling en textuur (demoprofiel).", bioFr: "Coiffage moderne et textures (profil de démonstration)." },
];

async function main() {
  await db.activityLog.deleteMany();
  await db.booking.deleteMany();
  await db.customer.deleteMany();
  await db.timeOff.deleteMany();
  await db.workingHours.deleteMany();
  await db.barber.deleteMany();
  await db.service.deleteMany();
  await db.user.deleteMany();

  const hash = await bcrypt.hash("demo1234", 10);
  const owner = await db.user.create({ data: { email: "owner@barberflow.demo", name: "Demo Owner", passwordHash: hash, role: "OWNER" } });
  const barberUser = await db.user.create({ data: { email: "jonas@barberflow.demo", name: "Jonas Peeters", passwordHash: hash, role: "BARBER" } });

  for (const s of services) await db.service.create({ data: s });
  for (const [i, b] of barbers.entries()) {
    const barber = await db.barber.create({ data: { ...b, userId: i === 0 ? barberUser.id : null } });
    // Tue-Sat 09:00-18:00, lunch 12:30-13:30. Karim also works Monday, Amélie Saturday only until 16:00.
    for (const weekday of [2, 3, 4, 5, 6]) {
      await db.workingHours.create({ data: { barberId: barber.id, weekday, startMin: 540, endMin: b.slug === "amelie" && weekday === 6 ? 960 : 1080, breakStart: 750, breakEnd: 810 } });
    }
    if (b.slug === "karim") await db.workingHours.create({ data: { barberId: barber.id, weekday: 1, startMin: 600, endMin: 1080, breakStart: 750, breakEnd: 810 } });
  }
  void owner;
  console.log("Seeded: 4 services, 3 barbers, 2 users (owner@barberflow.demo / jonas@barberflow.demo, password demo1234)");
}

main().finally(() => db.$disconnect());
