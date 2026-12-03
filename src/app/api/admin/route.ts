import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function decodeJwtRole(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return typeof payload?.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables."
    );
  }

  const jwtRole = decodeJwtRole(serviceKey);
  if (jwtRole && jwtRole !== "service_role") {
    throw new Error(
      `SUPABASE_SERVICE_ROLE_KEY is set to role "${jwtRole}" instead of "service_role". Paste your Supabase service_role key in Vercel/env.`
    );
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function maskPhone(phone: string) {
  const clean = phone.replace(/\s+/g, "");
  if (clean.length < 6) return clean;
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

function toGhanaIntlPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.startsWith("233")) return digits;
  return `233${digits}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body?.action || "");
    const supabase = getAdminSupabase();

    const { data: settings, error: readErr } = await supabase
      .from("admin_settings")
      .select("pin_code, admin_phone, reset_otp, otp_expires_at")
      .eq("id", 1)
      .maybeSingle();

    if (readErr) {
      return NextResponse.json(
        { error: `Database error reading admin_settings: ${readErr.message}` },
        { status: 500 }
      );
    }

    const currentPin = String(settings?.pin_code || "2026").trim();
    const currentPhone = String(settings?.admin_phone || "0506680765").trim();

    if (action === "get_masked_phone") {
      return NextResponse.json({ maskedPhone: maskPhone(currentPhone) });
    }

    if (action === "verify_pin") {
      const pin = String(body?.pin || "").trim();
      if (pin !== currentPin) {
        return NextResponse.json({ error: "Incorrect Admin PIN." }, { status: 401 });
      }
      return NextResponse.json({ ok: true, adminPhone: currentPhone });
    }

    if (action === "request_otp") {
      const enteredDigits = String(body?.phone || "").replace(/\D/g, "");
      const savedDigits = currentPhone.replace(/\D/g, "");

      if (!enteredDigits || enteredDigits.slice(-9) !== savedDigits.slice(-9)) {
        return NextResponse.json(
          {
            error: `Phone number does not match registered admin number (${maskPhone(
              currentPhone
            )}).`,
          },
          { status: 400 }
        );
      }

      const code = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      const { error } = await supabase.from("admin_settings").upsert(
        {
          id: 1,
          pin_code: currentPin,
          admin_phone: currentPhone,
          reset_otp: code,
          otp_expires_at: expiresAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      const intl = toGhanaIntlPhone(currentPhone);
      const msg = `🔐 *CHOP2DOOR Admin PIN Reset*\n\nYour 6-digit verification OTP is: *${code}*\n\nThis code expires in 10 minutes. Enter it on the CHOP2DOOR Admin unlock screen to set your new PIN.`;
      const waUrl = `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;

      return NextResponse.json({
        ok: true,
        waUrl,
        maskedPhone: maskPhone(currentPhone),
      });
    }

    if (action === "reset_with_otp") {
      const otp = String(body?.otp || "").trim();
      const newPin = String(body?.newPin || "").trim();

      if (otp.length !== 6) {
        return NextResponse.json({ error: "Enter the 6-digit OTP code." }, { status: 400 });
      }
      if (newPin.length < 4) {
        return NextResponse.json(
          { error: "New PIN must be at least 4 digits." },
          { status: 400 }
        );
      }
      if (!settings?.reset_otp || String(settings.reset_otp).trim() !== otp) {
        return NextResponse.json({ error: "Invalid OTP code." }, { status: 400 });
      }
      if (
        settings.otp_expires_at &&
        new Date(settings.otp_expires_at).getTime() < Date.now()
      ) {
        return NextResponse.json(
          { error: "This OTP has expired. Request a new one." },
          { status: 400 }
        );
      }

      const { error } = await supabase
        .from("admin_settings")
        .update({
          pin_code: newPin,
          reset_otp: null,
          otp_expires_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ ok: true, adminPhone: currentPhone });
    }

    if (action === "change_pin") {
      const oldPin = String(body?.currentPin || "").trim();
      const newPin = String(body?.newPin || "").trim();
      const newPhone = String(body?.adminPhone || "").trim();

      if (oldPin !== currentPin) {
        return NextResponse.json(
          { error: "Current Admin PIN is incorrect." },
          { status: 401 }
        );
      }
      if (newPin.length < 4) {
        return NextResponse.json(
          { error: "New PIN must be at least 4 characters." },
          { status: 400 }
        );
      }
      if (newPhone.replace(/\D/g, "").length < 9) {
        return NextResponse.json(
          { error: "Enter a valid Ghana recovery phone number." },
          { status: 400 }
        );
      }

      const { error } = await supabase.from("admin_settings").upsert(
        {
          id: 1,
          pin_code: newPin,
          admin_phone: newPhone,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ ok: true, adminPhone: newPhone });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
