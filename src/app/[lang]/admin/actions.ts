"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

// Every mutation re-checks the session on the server. Hiding buttons in the UI is not authorization.

async function log(actor: string, action: string, entity: string, entityId?: string, detail?: string) {
  await db.activityLog.create({ data: { actor, action, entity, entityId, detail } });
}

export async function setBookingStatus(lang: string, bookingId: string, status: "COMPLETED" | "CANCELLED" | "NO_SHOW") {
  const user = await requireUser(lang);
  const booking = await db.booking.findUnique({ where: { id: bookingId }, include: { barber: true } });
  if (!booking) return;
  // Barbers may only touch their own appointments.
  if (user.role === "BARBER") {
    const mine = await db.barber.findUnique({ where: { userId: user.id } });
    if (!mine || mine.id !== booking.barberId) throw new Error("Forbidden");
  }
  await db.booking.update({
    where: { id: bookingId },
    data: { status, cancelledAt: status === "CANCELLED" ? new Date() : null },
  });
  await log(user.email, `booking.${status.toLowerCase()}`, "Booking", bookingId);
  revalidatePath(`/${lang}/admin`, "layout");
}

const serviceSchema = z.object({
  id: z.string(),
  durationMin: z.coerce.number().int().min(5).max(480),
  priceEur: z.coerce.number().min(0).max(1000),
  active: z.boolean(),
});

export async function saveService(lang: string, formData: FormData) {
  const user = await requireUser(lang, ["OWNER"]);
  const p = serviceSchema.safeParse({
    id: formData.get("id"),
    durationMin: formData.get("durationMin"),
    priceEur: formData.get("priceEur"),
    active: formData.get("active") === "on",
  });
  if (!p.success) return;
  await db.service.update({
    where: { id: p.data.id },
    data: { durationMin: p.data.durationMin, priceCents: Math.round(p.data.priceEur * 100), active: p.data.active },
  });
  await log(user.email, "service.updated", "Service", p.data.id);
  revalidatePath(`/${lang}`, "layout");
}

const toMin = (v: FormDataEntryValue | null) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v ?? ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

export async function saveHours(lang: string, formData: FormData) {
  const user = await requireUser(lang, ["OWNER"]);
  const barberId = String(formData.get("barberId"));
  for (let weekday = 0; weekday < 7; weekday++) {
    const off = formData.get(`off${weekday}`) === "on";
    const start = toMin(formData.get(`start${weekday}`));
    const end = toMin(formData.get(`end${weekday}`));
    const bs = toMin(formData.get(`bs${weekday}`));
    const be = toMin(formData.get(`be${weekday}`));
    if (off || start == null || end == null || end <= start) {
      await db.workingHours.deleteMany({ where: { barberId, weekday } });
      continue;
    }
    const validBreak = bs != null && be != null && be > bs && bs >= start && be <= end;
    const data = { startMin: start, endMin: end, breakStart: validBreak ? bs : null, breakEnd: validBreak ? be : null };
    await db.workingHours.upsert({
      where: { barberId_weekday: { barberId, weekday } },
      update: data,
      create: { barberId, weekday, ...data },
    });
  }
  await log(user.email, "hours.updated", "Barber", barberId);
  revalidatePath(`/${lang}`, "layout");
}

export async function addTimeOff(lang: string, formData: FormData) {
  const user = await requireUser(lang, ["OWNER"]);
  const barberId = String(formData.get("barberId"));
  const from = new Date(`${formData.get("from")}T00:00:00.000Z`);
  const to = new Date(`${formData.get("to")}T23:59:59.000Z`);
  if (isNaN(+from) || isNaN(+to) || to < from) return;
  await db.timeOff.create({ data: { barberId, startsAt: from, endsAt: to, reason: String(formData.get("reason") ?? "").slice(0, 120) || null } });
  await log(user.email, "timeoff.added", "Barber", barberId);
  revalidatePath(`/${lang}`, "layout");
}

export async function removeTimeOff(lang: string, id: string) {
  const user = await requireUser(lang, ["OWNER"]);
  await db.timeOff.delete({ where: { id } });
  await log(user.email, "timeoff.removed", "TimeOff", id);
  revalidatePath(`/${lang}`, "layout");
}
