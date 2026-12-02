import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const COOKIE_NAME = "c2d_admin_session";

function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

function getSecret() {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "chop2door-session-secret"
  );
}

function hashPin(pin: string) {
  return crypto.createHmac("sha256", getSecret()).update(`pin:${pin}`).digest("hex");
}

function signSessionToken(pinHash: string) {
  return crypto.createHmac("sha256", getSecret()).update(`session:${pinHash}`).digest("hex");
}

async function getActivePinHash(): Promise<string> {
  const fallbackPin = (
    process.env.ADMIN_PIN ||
    process.env.NEXT_PUBLIC_ADMIN_PIN ||
    "2026"
  ).trim();
  const fallbackHash = hashPin(fallbackPin);

  try {
    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from("admin_settings")
      .select("pin_hash")
      .eq("id", 1)
      .maybeSingle();

    if (!error && data?.pin_hash) {
      return String(data.pin_hash);
    }
  } catch {
    // Fall back to environment PIN if table isn't seeded yet
  }
  return fallbackHash;
}

async function isAuthorized(req: NextRequest): Promise<boolean> {
  const cookieVal = req.cookies.get(COOKIE_NAME)?.value;
  if (!cookieVal) return false;
  const activeHash = await getActivePinHash();
  return cookieVal === signSessionToken(activeHash);
}

export async function GET(req: NextRequest) {
  const authenticated = await isAuthorized(req);
  return NextResponse.json({ authenticated });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === "login") {
      const submittedPin = String(body.pin || "").trim();
      const activeHash = await getActivePinHash();
      if (!submittedPin || hashPin(submittedPin) !== activeHash) {
        return NextResponse.json(
          { error: "Incorrect Admin PIN." },
          { status: 401 }
        );
      }

      const res = NextResponse.json({ ok: true });
      res.cookies.set(COOKIE_NAME, signSessionToken(activeHash), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return res;
    }

    if (action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.delete(COOKIE_NAME);
      return res;
    }

    if (!(await isAuthorized(req))) {
      return NextResponse.json(
        { error: "Session expired. Please unlock with your Admin PIN." },
        { status: 401 }
      );
    }

    const supabase = getServerSupabase();

    if (action === "change_pin") {
      const currentPin = String(body.currentPin || "").trim();
      const newPin = String(body.newPin || "").trim();

      if (newPin.length < 4) {
        return NextResponse.json(
          { error: "New PIN must be at least 4 characters." },
          { status: 400 }
        );
      }

      const activeHash = await getActivePinHash();
      if (hashPin(currentPin) !== activeHash) {
        return NextResponse.json(
          { error: "Current Admin PIN is incorrect." },
          { status: 400 }
        );
      }

      const nextHash = hashPin(newPin);
      const { error } = await supabase
        .from("admin_settings")
        .upsert(
          { id: 1, pin_hash: nextHash, updated_at: new Date().toISOString() },
          { onConflict: "id" }
        );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      const res = NextResponse.json({ ok: true });
      res.cookies.set(COOKIE_NAME, signSessionToken(nextHash), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return res;
    }

    if (action === "load_all") {
      const [ordersRes, productsRes] = await Promise.all([
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("products").select("*, product_variants(*)").order("name"),
      ]);

      if (ordersRes.error) {
        return NextResponse.json({ error: ordersRes.error.message }, { status: 400 });
      }
      return NextResponse.json({
        orders: ordersRes.data || [],
        products: productsRes.data || [],
      });
    }

    if (action === "update_order") {
      const { id, updates } = body;
      const { error } = await supabase.from("orders").update(updates).eq("id", id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_orders") {
      const ids: number[] = Array.isArray(body.ids) ? body.ids : [];
      if (ids.length === 0) return NextResponse.json({ ok: true });
      const { error } = await supabase.from("orders").delete().in("id", ids);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === "create_product") {
      const { product, variant } = body;
      const { data: createdProd, error: prodErr } = await supabase
        .from("products")
        .insert(product)
        .select()
        .single();

      if (prodErr || !createdProd) {
        return NextResponse.json(
          { error: prodErr?.message || "Could not create product." },
          { status: 400 }
        );
      }

      const { error: varErr } = await supabase.from("product_variants").insert({
        product_id: createdProd.id,
        unit_label: variant.unit_label,
        price_ghc: variant.price_ghc,
      });

      if (varErr) {
        return NextResponse.json({ error: varErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, product: createdProd });
    }

    if (action === "toggle_stock") {
      const { id, in_stock } = body;
      const { error } = await supabase
        .from("products")
        .update({ in_stock })
        .eq("id", id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === "update_variants") {
      const updates: Array<{ id: number; price_ghc: number }> = body.updates || [];
      for (const u of updates) {
        const { error } = await supabase
          .from("product_variants")
          .update({ price_ghc: u.price_ghc })
          .eq("id", u.id);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "add_variant") {
      const { product_id, unit_label, price_ghc } = body;
      const { error } = await supabase
        .from("product_variants")
        .insert({ product_id, unit_label, price_ghc });
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_variant") {
      const { id } = body;
      const { error } = await supabase.from("product_variants").delete().eq("id", id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error" },
      { status: 500 }
    );
  }
}
