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
  KeyRound,
  LogOut,
} from "lucide-react";
import Link from "next/link";

type Variant = { id: number; product_id: number; unit_label: string; price_ghc: number };
type Product = {
  id: number;
  name: string;
  notes: string | null;
  in_stock: boolean;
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

const FALLBACK_PIN = "2026";

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<"ORDERS" | "PRICES" | "SECURITY">("ORDERS");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [editedNames, setEditedNames] = useState<Record<number, string>>({});
  const [editedPrices, setEditedPrices] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savingProductId, setSavingProductId] = useState<number | null>(null);
  const [clearingOrderId, setClearingOrderId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [currentPinInput, setCurrentPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [updatingPin, setUpdatingPin] = useState(false);

  const fetchLatestPin = async (): Promise<string> => {
    const { data, error } = await supabase
      .from("admin_settings")
      .select("pin_code")
      .eq("id", 1)
      .maybeSingle();

    if (!error && data?.pin_code) {
      return String(data.pin_code).trim();
    }
    return FALLBACK_PIN;
  };

  const fetchData = async () => {
    setLoading(true);
    setErrorMessage(null);
    const [{ data: prods, error: prodErr }, { data: ords, error: ordErr }] = await Promise.all([
      supabase.from("products").select("*, product_variants(*)").order("name"),
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
    ]);

    if (prodErr || ordErr) {
      setErrorMessage(prodErr?.message || ordErr?.message || "Failed to load admin data.");
    }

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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setPinError(false);

    const activePin = await fetchLatestPin();
    setLoggingIn(false);

    if (pinInput.trim() === activePin) {
      setUnlocked(true);
      setPinInput("");
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const handleLockDashboard = () => {
    setUnlocked(false);
    setPinInput("");
    setPinError(false);
    setTab("ORDERS");
  };

  const notify = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const showError = (msg: string) => {
    setStatusMessage(null);
    setErrorMessage(msg);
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
    if (error) {
      showError(`Could not rename item: ${error.message}`);
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, name: nextName } : p))
    );
    notify(`Renamed to "${nextName}"!`);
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
    if (error) {
      showError(`Could not update price: ${error.message}`);
      return;
    }

    notify("Price updated successfully!");
    fetchData();
  };

  const toggleStock = async (product: Product) => {
    const nextStock = !product.in_stock;
    const { error } = await supabase
      .from("products")
      .update({ in_stock: nextStock })
      .eq("id", product.id);

    if (error) {
      showError(`Could not update stock: ${error.message}`);
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, in_stock: nextStock } : p))
    );
    notify(`${product.name} marked as ${nextStock ? "In Stock" : "Out of Stock"}`);
  };

  const confirmPaymentReceived = async (order: Order) => {
    const { error } = await supabase
      .from("orders")
      .update({ payment_confirmed: true, status: "Payment Confirmed - Ready to Shop" })
      .eq("id", order.id);

    if (error) {
      showError(`Could not confirm payment: ${error.message}`);
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, payment_confirmed: true, status: "Payment Confirmed - Ready to Shop" }
          : o
      )
    );
    notify(`Payment confirmed for ${order.order_code}! Order unlocked for fulfillment.`);
  };

  const updateOrderStatus = async (orderId: number, newStatus: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      showError(`Could not update status: ${error.message}`);
      return;
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    notify(`Order moved to: ${newStatus}`);
  };

  const clearDeliveredOrder = async (order: Order) => {
    const confirmed = window.confirm(
      `Permanently clear order ${order.order_code} (${order.customer_name})?`
    );
    if (!confirmed) return;

    setClearingOrderId(order.id);
    const { data: deletedRows, error } = await supabase
      .from("orders")
      .delete()
      .eq("id", order.id)
      .select("id");

    setClearingOrderId(null);

    if (error) {
      showError(`Delete failed in database: ${error.message}`);
      return;
    }

    if (!deletedRows || deletedRows.length === 0) {
      showError("Order was not deleted in Supabase. Check the DELETE policy on public.orders.");
      return;
    }

    setOrders((prev) => prev.filter((o) => o.id !== order.id));
    notify(`Order ${order.order_code} permanently cleared.`);
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingPin(true);

    const activePin = await fetchLatestPin();
    if (currentPinInput.trim() !== activePin) {
      setUpdatingPin(false);
      showError("Current PIN is incorrect.");
      return;
    }

    const nextPin = newPinInput.trim();
    if (nextPin.length < 4) {
      setUpdatingPin(false);
      showError("New PIN must be at least 4 characters.");
      return;
    }

    if (nextPin !== confirmPinInput.trim()) {
      setUpdatingPin(false);
      showError("New PIN and confirmation do not match.");
      return;
    }

    const { data: savedRow, error } = await supabase
      .from("admin_settings")
      .upsert({ id: 1, pin_code: nextPin, updated_at: new Date().toISOString() })
      .select("pin_code")
      .single();

    setUpdatingPin(false);

    if (error || !savedRow) {
      showError(`Could not save new PIN: ${error?.message || "Database blocked update"}`);
      return;
    }

    setCurrentPinInput("");
    setNewPinInput("");
    setConfirmPinInput("");
    notify("PIN updated! Your new PIN will be required on your next login.");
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
            Enter your admin PIN to access orders, prices, and store settings.
          </p>
          <input
            type="password"
            placeholder="Enter PIN"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            required
            className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {pinError && <p className="text-xs text-red-600">Incorrect PIN. Try again.</p>}
          <button
            type="submit"
            disabled={loggingIn}
            className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl transition"
          >
            {loggingIn ? "Verifying..." : "Unlock Dashboard"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="bg-emerald-900 text-white px-4 py-4 shadow">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold">CHOP2DOOR • Owner Dashboard</h1>
            <p className="text-xs text-emerald-200">
              Confirm MoMo receipts, manage prices & orders, and update your PIN
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchData}
              className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-xs font-semibold px-3 py-2 rounded-lg"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLockDashboard}
              className="flex items-center gap-1.5 bg-emerald-950 hover:bg-emerald-800 text-xs font-semibold px-3 py-2 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              Lock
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

        {errorMessage && (
          <div className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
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
            type="button"
            onClick={() => setTab("PRICES")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
              tab === "PRICES"
                ? "bg-emerald-800 text-white"
                : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            <Package className="w-4 h-4" />
            Names, Prices & Stock ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("SECURITY")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
              tab === "SECURITY"
                ? "bg-emerald-800 text-white"
                : "bg-white border border-stone-200 text-stone-700"
            }`}
          >
            <KeyRound className="w-4 h-4" />
            Change PIN
          </button>
        </div>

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
                          type="button"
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
                              type="button"
                              disabled={clearingOrderId === order.id}
                              onClick={() => clearDeliveredOrder(order)}
                              className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {clearingOrderId === order.id ? "Clearing..." : "Clear Order"}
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

        {tab === "PRICES" && (
          <div className="grid sm:grid-cols-2 gap-4">
            {products.map((product) => {
              const liveDraftName = editedNames[product.id] ?? product.name;

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-1">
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
                        type="button"
                        onClick={() => saveProductName(product)}
                        disabled={savingProductId === product.id || liveDraftName.trim() === product.name}
                        className="bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-stone-950 text-xs font-bold px-2.5 py-1.5 rounded-lg transition"
                      >
                        Save
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleStock(product)}
                      className={`text-xs font-bold px-2.5 py-1.5 rounded-lg transition ${
                        product.in_stock
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {product.in_stock ? "In Stock" : "Out of Stock"}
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
                              type="button"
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

        {tab === "SECURITY" && (
          <div className="max-w-md bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
            <form onSubmit={handleChangePin} className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-900">
                <KeyRound className="w-5 h-5" />
                <h2 className="font-bold text-base">Change Admin PIN</h2>
              </div>
              <p className="text-xs text-stone-500">
                Set a new PIN. It will take effect immediately on your next login.
              </p>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Current PIN
                </label>
                <input
                  type="password"
                  placeholder="Enter current PIN"
                  required
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  New PIN (at least 4 characters)
                </label>
                <input
                  type="password"
                  placeholder="Enter new PIN"
                  required
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Confirm New PIN
                </label>
                <input
                  type="password"
                  placeholder="Re-enter new PIN"
                  required
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2"
                />
              </div>

              <button
                type="submit"
                disabled={updatingPin}
                className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold py-2.5 rounded-xl transition"
              >
                {updatingPin ? "Saving New PIN..." : "Update PIN"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
