"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Lock,
  Save,
  Package,
  ClipboardList,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  ExternalLink,
  AlertCircle,
  Trash2,
  MapPin,
  Camera,
} from "lucide-react";
import Link from "next/link";

type Variant = { id: number; product_id: number; unit_label: string; price_ghc: number };
type Product = {
  id: number;
  name: string;
  notes: string | null;
  in_stock: boolean;
  image_url: string | null;
  product_variants: Variant[];
};
type Order = {
  id: number;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  delivery_zone: string;
  landmark: string | null;
  delivery_window: string;
  items_summary: Array<{
    productName: string;
    variety?: string;
    prepService?: string;
    unitLabel: string;
    priceGhc: number;
    quantity: number;
  }>;
  subtotal_ghc: number;
  status: string;
  momo_transaction_id: string | null;
  payment_screenshot_url: string | null;
  payment_confirmed: boolean;
  latitude: number | null;
  longitude: number | null;
  google_maps_url: string | null;
  created_at: string;
};

const ADMIN_PIN = "2026";

function getGhanaMarketPhotoByName(name: string, customUrl: string | null): string {
  if (customUrl) return customUrl;
  const query = name.toLowerCase();

  if (query.includes("yellow maize") || query.includes("yellow corn"))
    return "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=700&q=80";
  if (query.includes("white maize") || query.includes("white corn") || query.includes("maize") || query.includes("corn"))
    return "https://images.unsplash.com/photo-1601593768799-76d6d282e3bf?auto=format&fit=crop&w=700&q=80";
  if (query.includes("bambara"))
    return "https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=700&q=80";
  if (query.includes("soya") || query.includes("soy"))
    return "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80";
  if (query.includes("bean"))
    return "https://images.unsplash.com/photo-1551462147-ff29053bfc14?auto=format&fit=crop&w=700&q=80";
  if (query.includes("millet") || query.includes("tombrown") || query.includes("wheat"))
    return "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=700&q=80";
  if (query.includes("gari"))
    return "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&w=700&q=80";
  if (query.includes("rice"))
    return "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=80";
  if (query.includes("groundnut") || query.includes("peanut"))
    return "https://images.unsplash.com/photo-1567892320421-1c657571ea4a?auto=format&fit=crop&w=700&q=80";
  if (query.includes("agushie") || query.includes("akatiwa") || query.includes("werewere"))
    return "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=700&q=80";
  if (query.includes("konkonte") || query.includes("cassava"))
    return "https://images.unsplash.com/photo-1598511757337-fe2cafc31ba0?auto=format&fit=crop&w=700&q=80";
  if (query.includes("yam") || query.includes("cocoyam"))
    return "https://images.unsplash.com/photo-1596097635121-14b63b7a0c19?auto=format&fit=crop&w=700&q=80";
  if (query.includes("plantain"))
    return "https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=700&q=80";
  if (query.includes("potato"))
    return "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=700&q=80";
  if (query.includes("tomato"))
    return "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=700&q=80";
  if (query.includes("pepper"))
    return "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=700&q=80";
  if (query.includes("onion") || query.includes("shallot"))
    return "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=700&q=80";
  if (query.includes("okro") || query.includes("okra"))
    return "https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?auto=format&fit=crop&w=700&q=80";
  if (query.includes("garden egg") || query.includes("aubergine"))
    return "https://images.unsplash.com/photo-1615484477778-ca3b77940c25?auto=format&fit=crop&w=700&q=80";
  if (query.includes("kontomire") || query.includes("spinach") || query.includes("ayoyo") || query.includes("gboma"))
    return "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=700&q=80";
  if (query.includes("cabbage") || query.includes("lettuce"))
    return "https://images.unsplash.com/photo-1594282486552-05b4d80fbb9f?auto=format&fit=crop&w=700&q=80";
  if (query.includes("carrot"))
    return "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=700&q=80";
  if (query.includes("ginger") || query.includes("garlic"))
    return "https://images.unsplash.com/photo-1615485500704-8e990f9900f7?auto=format&fit=crop&w=700&q=80";
  if (query.includes("kako") || query.includes("koobi") || query.includes("momoni") || query.includes("smoked") || query.includes("herring"))
    return "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=700&q=80";
  if (query.includes("tilapia") || query.includes("fish") || query.includes("mackerel"))
    return "https://images.unsplash.com/photo-1534604973900-c43ab4c2e0ab?auto=format&fit=crop&w=700&q=80";
  if (query.includes("chicken") || query.includes("poultry"))
    return "https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=700&q=80";
  if (query.includes("beef") || query.includes("meat") || query.includes("goat") || query.includes("wele"))
    return "https://images.unsplash.com/photo-1603048297172-c92544798d5a?auto=format&fit=crop&w=700&q=80";
  if (query.includes("egg"))
    return "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=700&q=80";
  if (query.includes("palm oil") || query.includes("zomi"))
    return "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=700&q=80";
  if (query.includes("oil") || query.includes("frytol"))
    return "https://images.unsplash.com/photo-1620706857370-e1b9770e8bb1?auto=format&fit=crop&w=700&q=80";
  if (query.includes("sobolo"))
    return "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=700&q=80";
  if (query.includes("brukina") || query.includes("zomkom"))
    return "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=700&q=80";
  if (query.includes("sugar") || query.includes("salt"))
    return "https://images.unsplash.com/photo-1581441363689-1f3c3c414635?auto=format&fit=crop&w=700&q=80";

  return "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=700&q=80";
}

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);

  const [tab, setTab] = useState<"ORDERS" | "PRICES">("ORDERS");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [editedNames, setEditedNames] = useState<Record<number, string>>({});
  const [editedPrices, setEditedPrices] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savingProductId, setSavingProductId] = useState<number | null>(null);
  const [uploadingPhotoId, setUploadingPhotoId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const [{ data: prods }, { data: ords }] = await Promise.all([
      supabase.from("products").select("*, product_variants(*)").order("name"),
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
    ]);

    if (prods) {
      setProducts(prods);
      const priceMap: Record<number, string> = {};
      const nameMap: Record<number, string> = {};
      prods.forEach((p: Product) => {
        nameMap[p.id] = p.name;
        p.product_variants?.forEach((v) => {
          priceMap[v.id] = String(v.price_ghc);
        });
      });
      setEditedNames(nameMap);
      setEditedPrices(priceMap);
    }
    if (ords) setOrders(ords);
    setLoading(false);
  };

  useEffect(() => {
    if (unlocked) fetchData();
  }, [unlocked]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === ADMIN_PIN) {
      setUnlocked(true);
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const notify = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const saveProductName = async (product: Product) => {
    const nextName = (editedNames[product.id] || "").trim();
    if (!nextName || nextName === product.name) return;

    setSavingProductId(product.id);
    const { error } = await supabase
      .from("products")
      .update({ name: nextName })
      .eq("id", product.id);

    setSavingProductId(null);
    if (!error) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, name: nextName } : p))
      );
      notify(`Renamed to "${nextName}" and updated photo!`);
    }
  };

  const saveVariantPrice = async (variantId: number) => {
    const newPrice = parseFloat(editedPrices[variantId]);
    if (isNaN(newPrice) || newPrice < 0) return;

    setSavingId(variantId);
    const { error } = await supabase
      .from("product_variants")
      .update({ price_ghc: newPrice })
      .eq("id", variantId);

    setSavingId(null);
    if (!error) {
      notify("Price updated successfully!");
      fetchData();
    }
  };

  const toggleStock = async (product: Product) => {
    const nextStock = !product.in_stock;
    const { error } = await supabase
      .from("products")
      .update({ in_stock: nextStock })
      .eq("id", product.id);

    if (!error) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, in_stock: nextStock } : p))
      );
      notify(`${product.name} marked as ${nextStock ? "In Stock" : "Out of Stock"}`);
    }
  };

  const handleProductPhotoUpload = async (product: Product, file: File) => {
    setUploadingPhotoId(product.id);
    const ext = file.name.split(".").pop() || "jpg";
    const filePath = `product-${product.id}-${Date.now()}.${ext}`;

    const { error: uploadErr } = await supabase.storage
      .from("product-photos")
      .upload(filePath, file);

    if (!uploadErr) {
      const { data: urlData } = supabase.storage
        .from("product-photos")
        .getPublicUrl(filePath);

      const { error: dbErr } = await supabase
        .from("products")
        .update({ image_url: urlData.publicUrl })
        .eq("id", product.id);

      if (!dbErr) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, image_url: urlData.publicUrl } : p))
        );
        notify(`Updated custom photo for ${product.name}!`);
      }
    }
    setUploadingPhotoId(null);
  };

  const confirmPaymentReceived = async (order: Order) => {
    const { error } = await supabase
      .from("orders")
      .update({ payment_confirmed: true, status: "Payment Confirmed - Ready to Shop" })
      .eq("id", order.id);

    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, payment_confirmed: true, status: "Payment Confirmed - Ready to Shop" }
            : o
        )
      );
      notify(`Payment confirmed for ${order.order_code}! Order unlocked for fulfillment.`);
    }
  };

  const updateOrderStatus = async (orderId: number, newStatus: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (!error) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      notify(`Order moved to: ${newStatus}`);
    }
  };

  const clearDeliveredOrder = async (order: Order) => {
    const confirmed = window.confirm(
      `Clear order ${order.order_code} (${order.customer_name}) from your dashboard?`
    );
    if (!confirmed) return;

    const { error } = await supabase.from("orders").delete().eq("id", order.id);
    if (!error) {
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      notify(`Order ${order.order_code} cleared.`);
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-stone-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="bg-white rounded-2xl shadow-md border border-stone-200 p-6 w-full max-w-sm space-y-4"
        >
          <div className="flex items-center gap-2 text-emerald-800">
            <Lock className="w-5 h-5" />
            <h1 className="font-extrabold text-lg">CHOP2DOOR Admin</h1>
          </div>
          <p className="text-xs text-stone-500">
            Enter your admin PIN to verify MoMo payments, update prices & photos, and manage orders.
          </p>
          <input
            type="password"
            placeholder="Enter PIN (2026)"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {pinError && <p className="text-xs text-red-600">Incorrect PIN. Try again.</p>}
          <button
            type="submit"
            className="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition"
          >
            Unlock Dashboard
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Admin Header */}
      <header className="bg-emerald-900 text-white px-4 py-4 shadow">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold">CHOP2DOOR • Owner Dashboard</h1>
            <p className="text-xs text-emerald-200">Confirm MoMo receipts, manage prices/photos & fulfill orders</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchData}
              className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-xs font-semibold px-3 py-2 rounded-lg"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <Link
              href="/"
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold px-3 py-2 rounded-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              View Store
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {statusMessage && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            {statusMessage}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setTab("ORDERS")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
              tab === "ORDERS"
                ? "bg-emerald-800 text-white"
                : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            Customer Orders ({orders.length})
          </button>
          <button
            onClick={() => setTab("PRICES")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
              tab === "PRICES"
                ? "bg-emerald-800 text-white"
                : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            <Package className="w-4 h-4" />
            Names, Prices & Photos ({products.length})
          </button>
        </div>

        {/* ORDERS TAB */}
        {tab === "ORDERS" && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-500 text-sm">
                No customer orders recorded yet.
              </div>
            ) : (
              orders.map((order) => {
                const mapsHref =
                  order.google_maps_url ||
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${order.landmark ? order.landmark + ", " : ""}${order.delivery_zone}, Cape Coast, Ghana`
                  )}`;

                const canClear = order.status === "Delivered" || order.status === "Cancelled";

                return (
                  <div
                    key={order.id}
                    className={`bg-white rounded-2xl border p-5 shadow-sm space-y-3 ${
                      order.payment_confirmed ? "border-emerald-200" : "border-amber-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <span className="font-extrabold text-emerald-900 mr-2">{order.order_code}</span>
                        <span className="font-bold text-stone-900">{order.customer_name}</span>
                        <span className="text-xs text-stone-500 ml-2">({order.customer_phone})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-stone-900">
                          GH₵ {Number(order.subtotal_ghc).toFixed(2)}
                        </span>
                        {order.payment_confirmed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            MoMo Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Awaiting MoMo Verification
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1 text-xs">
                        <p className="text-stone-700">
                          <strong>MoMo Txn ID:</strong>{" "}
                          {order.momo_transaction_id || "Not entered (check WhatsApp screenshot)"}
                        </p>
                        {order.payment_screenshot_url ? (
                          <a
                            href={order.payment_screenshot_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-800 font-bold hover:underline"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            View Uploaded MoMo Screenshot
                          </a>
                        ) : (
                          <p className="text-stone-500">
                            No screenshot uploaded on website (check WhatsApp chat).
                          </p>
                        )}
                      </div>

                      {!order.payment_confirmed ? (
                        <button
                          onClick={() => confirmPaymentReceived(order)}
                          className="bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow transition"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          Confirm Payment Received
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-stone-500">Stage:</span>
                          <select
                            value={order.status}
                            onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                            className="text-xs font-bold border border-emerald-300 rounded-lg px-2.5 py-1.5 bg-emerald-50 text-emerald-950"
                          >
                            <option value="Payment Confirmed - Ready to Shop">
                              Payment Confirmed - Ready to Shop
                            </option>
                            <option value="Shopping at Market">Shopping at Market</option>
                            <option value="Out for Delivery">Out for Delivery</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>

                          {canClear && (
                            <button
                              onClick={() => clearDeliveredOrder(order)}
                              className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                              title="Remove completed order from dashboard"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Clear Order
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                      <p>
                        <strong>Area:</strong> {order.delivery_zone}
                        {order.landmark ? ` • ${order.landmark}` : ""} | <strong>Slot:</strong>{" "}
                        {order.delivery_window}
                      </p>
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold px-3 py-1.5 rounded-lg border border-blue-200 transition"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        {order.latitude ? "Navigate GPS Pin (Google Maps)" : "Open Area in Google Maps"}
                      </a>
                    </div>

                    <ul className="text-xs text-stone-700 space-y-1 bg-stone-50 p-3 rounded-xl">
                      {order.items_summary?.map((item, i) => (
                        <li key={i}>
                          • <strong>{item.productName}</strong>{" "}
                          {[item.variety, item.prepService].filter(Boolean).join(" | ")} —{" "}
                          {item.unitLabel} × {item.quantity} (GH₵{" "}
                          {(item.priceGhc * item.quantity).toFixed(2)})
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* NAMES, PRICES, PHOTOS & STOCK TAB */}
        {tab === "PRICES" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {products.map((product) => {
              const liveDraftName = editedNames[product.id] ?? product.name;
              const previewPhoto = getGhanaMarketPhotoByName(liveDraftName, product.image_url);

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3"
                >
                  {/* Live Photo Preview (updates immediately as you type a new name) */}
                  <div className="relative h-28 w-full rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                    <img
                      src={previewPhoto}
                      alt={liveDraftName}
                      className="w-full h-full object-cover transition-all duration-300"
                    />
                    <div className="absolute top-2 right-2 flex items-center gap-1.5">
                      <label
                        className="cursor-pointer bg-white/95 hover:bg-white text-stone-800 text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow transition"
                        title="Upload your own market photo"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>{uploadingPhotoId === product.id ? "Uploading..." : "Custom Photo"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleProductPhotoUpload(product, file);
                          }}
                        />
                      </label>
                      <button
                        onClick={() => toggleStock(product)}
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg shadow transition ${
                          product.in_stock
                            ? "bg-emerald-700 text-white"
                            : "bg-red-600 text-white"
                        }`}
                      >
                        {product.in_stock ? "In Stock" : "Out of Stock"}
                      </button>
                    </div>
                  </div>

                  {/* Editable Product Name (changing name automatically changes the matched photo) */}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={liveDraftName}
                      onChange={(e) =>
                        setEditedNames((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      className="flex-1 text-sm font-bold text-stone-900 border border-stone-300 rounded-lg px-2.5 py-1.5"
                      placeholder="Foodstuff name"
                    />
                    <button
                      onClick={() => saveProductName(product)}
                      disabled={savingProductId === product.id || liveDraftName.trim() === product.name}
                      className="bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold px-2.5 py-1.5 rounded-lg transition"
                      title="Save new name"
                    >
                      Save Name
                    </button>
                  </div>

                  <div className="space-y-2">
                    {[...(product.product_variants || [])]
                      .sort((a, b) => a.price_ghc - b.price_ghc)
                      .map((variant) => (
                        <div key={variant.id} className="flex items-center justify-between gap-2">
                          <span className="text-xs text-stone-600 flex-1">{variant.unit_label}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-stone-400">GH₵</span>
                            <input
                              type="number"
                              step="0.50"
                              value={editedPrices[variant.id] ?? variant.price_ghc}
                              onChange={(e) =>
                                setEditedPrices((prev) => ({
                                  ...prev,
                                  [variant.id]: e.target.value,
                                }))
                              }
                              className="w-20 text-xs font-bold border border-stone-300 rounded-lg px-2 py-1.5 text-right"
                            />
                            <button
                              onClick={() => saveVariantPrice(variant.id)}
                              disabled={savingId === variant.id}
                              className="bg-emerald-800 hover:bg-emerald-700 text-white p-1.5 rounded-lg"
                              title="Save price"
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}