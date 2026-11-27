import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { BookingError, cancelBookingByToken, createBooking, getAvailability } from "@/lib/booking";

// Runs against the demo database (seeded). Uses a future Wednesday so "now" never interferes.
function nextWednesday() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 14);
  while (d.getUTCDay() !== 3) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
const date = nextWednesday();
const email = "integration-test@example.com";
let serviceId = "";
let jonasId = "";

beforeAll(async () => {
  serviceId = (await db.service.findUniqueOrThrow({ where: { slug: "cut-and-style-90" } })).id;
  jonasId = (await db.barber.findUniqueOrThrow({ where: { slug: "jonas" } })).id;
  await db.booking.deleteMany({ where: { customer: { email } } });
});
afterAll(async () => {
  await db.booking.deleteMany({ where: { customer: { email } } });
  await db.customer.deleteMany({ where: { email } });
  await db.$disconnect();
});

const req = (startMin: number) => ({ serviceId, barberId: jonasId, date, startMin, name: "Test Customer", email, locale: "en" as const });

describe("90-minute haircut demo workflow", () => {
  let token = "";
  it("offers 14:00 before booking", async () => {
    const [jonas] = await getAvailability(serviceId, date, jonasId);
    expect(jonas.slots).toContain(14 * 60);
  });
  it("books 14:00 and persists it", async () => {
    const b = await createBooking(req(14 * 60));
    token = b.token;
    expect(b.endsAt.getTime() - b.startsAt.getTime()).toBe(90 * 60_000);
    expect(await db.booking.count({ where: { id: b.id } })).toBe(1);
  });
  it("makes the chosen slot (and overlapping ones) unavailable", async () => {
    const [jonas] = await getAvailability(serviceId, date, jonasId);
    for (const t of [13 * 60 + 30, 14 * 60, 15 * 60]) expect(jonas.slots).not.toContain(t);
    expect(jonas.slots).toContain(15 * 60 + 30);
  });
  it("rejects an overlapping booking", async () => {
    await expect(createBooking(req(15 * 60))).rejects.toMatchObject({ code: "SLOT_TAKEN" });
  });
  it("lets only one of two simultaneous bookings win", async () => {
    const results = await Promise.allSettled([createBooking(req(9 * 60)), createBooking(req(9 * 60 + 15))]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const failed = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(failed.reason).toBeInstanceOf(BookingError);
  });
  it("reopens the slot after cancellation", async () => {
    await cancelBookingByToken(token);
    const [jonas] = await getAvailability(serviceId, date, jonasId);
    expect(jonas.slots).toContain(14 * 60);
  });
  it("rejects invalid input", async () => {
    await expect(createBooking({ ...req(14 * 60), email: "nope" })).rejects.toMatchObject({ code: "INVALID" });
  });
});
