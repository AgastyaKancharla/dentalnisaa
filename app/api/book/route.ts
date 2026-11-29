import { NextRequest, NextResponse } from "next/server";

// always run on request: availability changes as bookings come in
export const dynamic = "force-dynamic";

// This route is the single point of contact between the booking form and
// the clinic's no-code backend (Google Sheet + Apps Script Web App). See
// /docs/BOOKING_BACKEND_SETUP.md for how to create and deploy that script.
//
// Set BOOKING_WEBHOOK_URL in your environment (Vercel → Project → Settings
// → Environment Variables) to the deployed Apps Script Web App URL.

type BookingPayload = {
  name: string;
  phone: string;
  email?: string;
  treatment: string;
  day: string;
  slot: string;
  notes?: string;
  // Added for the /book multi-step flow — optional so the original
  // single-page /booking widget's payload still validates unchanged.
  appointmentId?: string;
  doctor?: string;
  reasonForVisit?: string;
  patientType?: "new" | "existing";
};

function isValidPayload(body: unknown): body is BookingPayload {
  if (!body || typeof body !== "object") return false;
  const b = body as Record<string, unknown>;
  return (
    typeof b.name === "string" &&
    b.name.trim().length > 0 &&
    typeof b.phone === "string" &&
    b.phone.trim().length > 0 &&
    typeof b.treatment === "string" &&
    typeof b.day === "string" &&
    typeof b.slot === "string" &&
    (b.appointmentId === undefined || typeof b.appointmentId === "string") &&
    (b.doctor === undefined || typeof b.doctor === "string") &&
    (b.reasonForVisit === undefined || typeof b.reasonForVisit === "string") &&
    (b.patientType === undefined || b.patientType === "new" || b.patientType === "existing")
  );
}

// The redesigned static booking page (public/book.html) sends
// { name, phone, reason, treatment, date, time, doctor }. Map those onto the
// original payload shape so the same Apps Script keeps receiving the same fields.
function normalize(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  return {
    ...r,
    treatment: str(r.treatment) || str(r.reason) || "Consultation",
    day: str(r.day) ?? str(r.date),
    slot: str(r.slot) ?? str(r.time),
    reasonForVisit: str(r.reasonForVisit) ?? str(r.reason),
  };
}

// A short booking reference shown to the patient, e.g. DN-0312-1630-7Q
function bookingId(day: string, slot: string): string {
  const d = day.replace(/[^0-9]/g, "");
  const t = slot.replace(/[^0-9]/g, "").slice(0, 4);
  const rand = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `DN-${d.slice(6, 8)}${d.slice(4, 6)}-${t}-${rand}`;
}

// The booking page asks which slots are already taken ("YYYY-MM-DD HH:MM").
// The Apps Script's doGet() returns { booked: [{ day, slot }] }; pass those through.
// Fails open: if the Sheet can't be reached, every slot is offered and the clinic confirms on WhatsApp.
export async function GET() {
  const webhookUrl = process.env.BOOKING_WEBHOOK_URL;
  if (!webhookUrl) return NextResponse.json({ taken: [] });
  try {
    const upstream = await fetch(webhookUrl, { method: "GET", cache: "no-store" });
    if (!upstream.ok) return NextResponse.json({ taken: [] });
    const data = await upstream.json();
    const booked: unknown[] = Array.isArray(data?.booked) ? data.booked : [];
    const taken = booked
      .map((b) => (b && typeof b === "object" ? (b as Record<string, unknown>) : {}))
      .filter((b) => typeof b.day === "string" && typeof b.slot === "string")
      .map((b) => `${b.day} ${b.slot}`)
      .filter((k) => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(k));
    return NextResponse.json({ taken });
  } catch {
    return NextResponse.json({ taken: [] });
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = normalize(JSON.parse(await req.text()));
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!isValidPayload(body)) {
    return NextResponse.json(
      { error: "Missing required booking fields" },
      { status: 400 }
    );
  }

  const webhookUrl = process.env.BOOKING_WEBHOOK_URL;

  if (!webhookUrl) {
    // Backend not connected yet — fail loudly in logs, but don't crash the
    // page. The widget shows the visitor a friendly "call us instead"
    // fallback in this case.
    console.error(
      "BOOKING_WEBHOOK_URL is not set — booking request was received but not forwarded:",
      body
    );
    return NextResponse.json(
      { error: "Booking backend not configured" },
      { status: 503 }
    );
  }

  const id = body.appointmentId || bookingId(body.day, body.slot);

  try {
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        // Field names here must match what the Apps Script's doPost()
        // reads (fullName / timeSlot / appointmentType) — it doesn't
        // share this file's internal naming (name / slot / treatment),
        // so this is a deliberate rename, not a passthrough.
        fullName: body.name,
        phone: body.phone,
        email: body.email || "",
        appointmentType: body.treatment,
        day: body.day,
        timeSlot: body.slot,
        notes: body.notes || "",
        // Extra fields the /book multi-step flow can send, forwarded
        // alongside in case the script is later extended to use them —
        // harmless if it currently ignores them.
        appointmentId: id,
        doctor: body.doctor,
        reasonForVisit: body.reasonForVisit,
        patientType: body.patientType,
        submittedAt: new Date().toISOString(),
        source: "dentalnisaa.com",
      }),
    });

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => "");
      console.error("Booking webhook responded with an error:", upstream.status, text);
      return NextResponse.json(
        { error: "Booking backend rejected the request" },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("Failed to reach booking webhook:", err);
    return NextResponse.json(
      { error: "Could not reach booking backend" },
      { status: 502 }
    );
  }
}
