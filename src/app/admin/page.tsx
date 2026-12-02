"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Lock,
  Unlock,
  RefreshCw,
  CheckCircle2,
  ClipboardList,
  ShoppingCart,
  Package,
  MessageCircle,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  Search,
  AlertCircle,
  Eye,
  X,
  Save,
  Trash2,
} from "lucide-react";

type OrderItemSummary = {
  productName: string;
  variety?: string;
  prepService?: string;
  unitLabel: string;
  priceGhc: number;
  quantity: number;
};

type Order = {
  id: number;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  delivery_zone: string;
  landmark: string | null;
  delivery_window: string;
  items_summary: OrderItemSummary[] | null;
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

type Variant = {
  id: number;
  product_id: number;
  unit_label: string;
  price_ghc: number;
};

type Product = {
  id: number;
  name: string;
  category?: string | null;
  in_stock: boolean;
  product_variants: Variant[];
};

type AggregatedMarketItem = {
  key: string;
  productName: string;
  variety: string;
  prepService: string;
  unitLabel: string;
  totalQty: number;
  orderCodes: string[];
};

const ORDER_STATUSES = [
  "Awaiting MoMo Verification",
  "Shopping & Milling at Market",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

const DEFAULT_ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || "2026";
const ADMIN_SESSION_KEY = "chop2door_admin_unlocked_v1";

export default function AdminDashboard() {
  // Auth / PIN state
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryMsg, setRecoveryMsg] = useState<string | null>(null);

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<"orders" | "shopping" | "catalog">("orders");

  // Data state
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Order filters & actions
  const [statusFilter, setStatusFilter] = useState<string>("Active");
  const [orderSearch, setOrderSearch] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);
  const [adminNotice, setAdminNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);

  // Screenshot preview modal
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  // Market shopping list checked items (persisted per session)
  const [checkedMarketKeys, setCheckedMarketKeys] = useState<Record<string, boolean>>({});
  const [copiedMarketList, setCopiedMarketList] = useState(false);
  const [includeUnverifiedInList, setIncludeUnverifiedInList] = useState(true);

  // Catalog price edits
  const [variantPriceEdits, setVariantPriceEdits] = useState<Record<number, string>>({});
  const [savingProductId, setSavingProductId] = useState<number | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "true") {
        setUnlocked(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const loadAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    const [ordersRes, productsRes] = await Promise.all([
      supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("products")
        .select("*, product_variants(*)")
        .order("name"),
    ]);

    if (ordersRes.data) {
      setOrders(ordersRes.data as Order[]);
    }

    if (productsRes.data) {
      const prods = productsRes.data as Product[];
      setProducts(prods);
      const priceMap: Record<number, string> = {};
      prods.forEach((p) => {
        (p.product_variants || []).forEach((v) => {
          priceMap[v.id] = String(v.price_ghc);
        });
      });
      setVariantPriceEdits(priceMap);
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (unlocked) {
      loadAllData();
    }
  }, [unlocked]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === DEFAULT_ADMIN_PIN) {
      setUnlocked(true);
      setPinError(null);
      try {
        window.sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
      } catch {
        // Ignore storage errors
      }
    } else {
      setPinError("Incorrect Admin PIN. Please try again.");
    }
  };

  const handlePinRecovery = async () => {
    setRecoveryLoading(true);
    setRecoveryMsg(null);
    try {
      const res = await fetch("/api/admin-pin/recovery", { method: "POST" });
      if (res.ok) {
        setRecoveryMsg("Recovery PIN sent to your admin email.");
      } else {
        setRecoveryMsg("Could not send recovery email. Check your SMTP/API config.");
      }
    } catch {
      setRecoveryMsg("Recovery endpoint unreachable.");
    }
    setRecoveryLoading(false);
  };

  // Daily Reconciliation Metrics
  const metrics = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todaysOrders = orders.filter(
      (o) => new Date(o.created_at).toDateString() === todayStr && o.status !== "Cancelled"
    );
    const activeOrders = orders.filter(
      (o) => o.status !== "Delivered" && o.status !== "Cancelled"
    );
    const pendingVerification = activeOrders.filter((o) => !o.payment_confirmed);

    const todayTotal = todaysOrders.reduce((s, o) => s + Number(o.subtotal_ghc || 0), 0);
    const todayVerifiedTotal = todaysOrders
      .filter((o) => o.payment_confirmed)
      .reduce((s, o) => s + Number(o.subtotal_ghc || 0), 0);

    return {
      todayCount: todaysOrders.length,
      todayTotal,
      todayVerifiedTotal,
      activeCount: activeOrders.length,
      pendingVerificationCount: pendingVerification.length,
    };
  }, [orders]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter === "Active") {
        if (o.status === "Delivered" || o.status === "Cancelled") return false;
      } else if (statusFilter !== "All") {
        if (o.status !== statusFilter) return false;
      }

      const q = orderSearch.toLowerCase().trim();
      if (!q) return true;
      return (
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.delivery_zone.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, orderSearch]);

  // Market Shopping List Aggregator
  const marketShoppingList = useMemo(() => {
    const map = new Map<string, AggregatedMarketItem>();

    const eligibleOrders = orders.filter((o) => {
      if (o.status === "Delivered" || o.status === "Cancelled") return false;
      if (!includeUnverifiedInList && !o.payment_confirmed) return false;
      return true;
    });

    eligibleOrders.forEach((order) => {
      (order.items_summary || []).forEach((item) => {
        const variety = (item.variety || "").trim();
        const prepService = (item.prepService || "").trim();
        const unitLabel = (item.unitLabel || "").trim();
        const key = `${item.productName}|${variety}|${prepService}|${unitLabel}`;

        const existing = map.get(key);
        if (existing) {
          existing.totalQty += Number(item.quantity || 1);
          if (!existing.orderCodes.includes(order.order_code)) {
            existing.orderCodes.push(order.order_code);
          }
        } else {
          map.set(key, {
            key,
            productName: item.productName,
            variety,
            prepService,
            unitLabel,
            totalQty: Number(item.quantity || 1),
            orderCodes: [order.order_code],
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      a.productName.localeCompare(b.productName)
    );
  }, [orders, includeUnverifiedInList]);

  const handleCopyMarketList = async () => {
    if (marketShoppingList.length === 0) return;
    const lines = marketShoppingList.map(
      (item, idx) =>
        `${idx + 1}. ${item.productName}${item.variety ? ` (${item.variety})` : ""}${
          item.prepService ? ` [${item.prepService}]` : ""
        } — ${item.totalQty} × ${item.unitLabel} (Orders: ${item.orderCodes.join(", ")})`
    );
    const text = `🛒 *CHOP2DOOR KOTOKURABA / ABURA MARKET LIST*\n\n${lines.join("\n")}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedMarketList(true);
      setTimeout(() => setCopiedMarketList(false), 2500);
    } catch {
      // Ignore clipboard error
    }
  };

  // Order Update & Delete Handlers
  const updateOrderStatus = async (order: Order, newStatus: string) => {
    setUpdatingOrderId(order.id);
    setAdminNotice(null);
    const updates: Partial<Order> = { status: newStatus };
    if (newStatus === "Shopping & Milling at Market" && !order.payment_confirmed) {
      updates.payment_confirmed = true;
    }

    const { error } = await supabase
      .from("orders")
      .update(updates)
      .eq("id", order.id);

    if (!error) {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, ...updates } : o))
      );
    } else {
      setAdminNotice({ type: "error", text: `Failed to update status: ${error.message}` });
    }
    setUpdatingOrderId(null);
  };

  const togglePaymentConfirmed = async (order: Order) => {
    setUpdatingOrderId(order.id);
    setAdminNotice(null);
    const nextPaid = !order.payment_confirmed;
    const nextStatus =
      nextPaid && order.status === "Awaiting MoMo Verification"
        ? "Shopping & Milling at Market"
        : order.status;

    const { error } = await supabase
      .from("orders")
      .update({ payment_confirmed: nextPaid, status: nextStatus })
      .eq("id", order.id);

    if (!error) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? { ...o, payment_confirmed: nextPaid, status: nextStatus }
            : o
        )
      );
    } else {
      setAdminNotice({ type: "error", text: `Failed to update payment: ${error.message}` });
    }
    setUpdatingOrderId(null);
  };

  const deleteOrder = async (order: Order) => {
    const confirmed = window.confirm(
      `Delete order ${order.order_code} (${order.customer_name} — GH₵ ${Number(
        order.subtotal_ghc
      ).toFixed(2)}) permanently? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingOrderId(order.id);
    setAdminNotice(null);

    const { error } = await supabase
      .from("orders")
      .delete()
      .eq("id", order.id);

    if (error) {
      setAdminNotice({
        type: "error",
        text: `Could not delete order ${order.order_code}: ${error.message}. Ensure Supabase DELETE policy is enabled on orders.`,
      });
    } else {
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      setAdminNotice({
        type: "success",
        text: `Order ${order.order_code} has been permanently deleted.`,
      });
      setTimeout(() => setAdminNotice(null), 3500);
    }
    setDeletingOrderId(null);
  };

  // Format Ghana Phone for wa.me
  const formatGhanaWhatsAppUrl = (order: Order) => {
    const digits = order.customer_phone.replace(/\D/g, "");
    const intlPhone = digits.startsWith("0")
      ? `233${digits.slice(1)}`
      : digits.startsWith("233")
      ? digits
      : `233${digits}`;

    let statusText = `Your CHOP2DOOR order *${order.order_code}* status is now: *${order.status}*.`;
    if (order.status === "Shopping & Milling at Market") {
      statusText = `Hello ${order.customer_name}! Your MoMo payment for order *${order.order_code}* (GH₵ ${Number(
        order.subtotal_ghc
      ).toFixed(2)}) is confirmed. We are currently shopping & milling your items at the market for your *${
        order.delivery_window
      }* delivery slot.`;
    } else if (order.status === "Out for Delivery") {
      statusText = `Hello ${order.customer_name}! Great news—your CHOP2DOOR order *${order.order_code}* is now *Out for Delivery* to *${order.delivery_zone}*. Please keep your phone close!`;
    } else if (order.status === "Delivered") {
      statusText = `Hello ${order.customer_name}! Your CHOP2DOOR order *${order.order_code}* has been *Delivered*. Thank you for shopping with us in Cape Coast!`;
    }

    return `https://wa.me/${intlPhone}?text=${encodeURIComponent(statusText)}`;
  };

  // Catalog Management Handlers
  const toggleProductStock = async (product: Product) => {
    setSavingProductId(product.id);
    const nextStock = !product.in_stock;
    const { error } = await supabase
      .from("products")
      .update({ in_stock: nextStock })
      .eq("id", product.id);

    if (!error) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, in_stock: nextStock } : p))
      );
    }
    setSavingProductId(null);
  };

  const saveVariantPrices = async (product: Product) => {
    setSavingProductId(product.id);
    for (const v of product.product_variants || []) {
      const parsed = parseFloat(variantPriceEdits[v.id]);
      if (!Number.isNaN(parsed) && parsed !== Number(v.price_ghc)) {
        await supabase
          .from("product_variants")
          .update({ price_ghc: parsed })
          .eq("id", v.id);
      }
    }
    await loadAllData(true);
    setSavingProductId(null);
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
    );
  }, [products, catalogSearch]);

  // PIN Lock Screen
  if (!unlocked) {
    return (
      <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-900 text-amber-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="font-extrabold text-lg text-emerald-950">CHOP2DOOR Admin</h1>
            <p className="text-xs text-stone-500">
              Enter your Admin PIN to manage market orders, shopping lists & prices
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              placeholder="Enter Admin PIN"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full text-center tracking-widest font-extrabold text-base border border-stone-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
            {pinError && (
              <p className="text-xs text-red-600 text-center font-semibold">{pinError}</p>
            )}
            <button
              type="submit"
              className="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold text-sm py-3 rounded-xl transition"
            >
              Unlock Dashboard
            </button>
          </form>

          <div className="pt-2 border-t border-stone-100 text-center space-y-2">
            <button
              type="button"
              onClick={handlePinRecovery}
              disabled={recoveryLoading}
              className="text-xs font-bold text-emerald-800 hover:underline"
            >
              {recoveryLoading ? "Sending recovery email..." : "Forgot PIN? Email Recovery"}
            </button>
            {recoveryMsg && (
              <p className="text-[11px] text-stone-600">{recoveryMsg}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 pb-12">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-emerald-950 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="bg-amber-400 text-emerald-950 font-black text-[10px] px-2 py-0.5 rounded">
              ADMIN DESK
            </span>
            <h1 className="font-extrabold text-base sm:text-lg tracking-tight">
              CHOP2DOOR Operations
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadAllData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-xs font-bold px-3 py-2 rounded-xl transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setUnlocked(false);
                try {
                  window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
                } catch {
                  // Ignore
                }
              }}
              className="inline-flex items-center gap-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold px-3 py-2 rounded-xl transition"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        {adminNotice && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-bold flex items-center justify-between gap-2 ${
              adminNotice.type === "error"
                ? "bg-red-50 border-red-300 text-red-800"
                : "bg-emerald-50 border-emerald-300 text-emerald-900"
            }`}
          >
            <span>{adminNotice.text}</span>
            <button
              type="button"
              onClick={() => setAdminNotice(null)}
              className="p-1 rounded hover:bg-black/5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Daily Sales & MoMo Reconciliation Summary */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
            <span className="text-[11px] font-bold text-stone-500 uppercase">
              Today&apos;s Revenue
            </span>
            <p className="text-xl sm:text-2xl font-black text-emerald-950 mt-1">
              GH₵ {metrics.todayTotal.toFixed(2)}
            </p>
            <span className="text-[11px] text-stone-500">
              Across {metrics.todayCount} order(s) today
            </span>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
            <span className="text-[11px] font-bold text-stone-500 uppercase">
              Verified MoMo Today
            </span>
            <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
              GH₵ {metrics.todayVerifiedTotal.toFixed(2)}
            </p>
            <span className="text-[11px] text-emerald-700 font-semibold">
              Confirmed in wallet
            </span>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
            <span className="text-[11px] font-bold text-stone-500 uppercase">
              Pending MoMo Check
            </span>
            <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
              {metrics.pendingVerificationCount}
            </p>
            <span className="text-[11px] text-stone-500">
              Awaiting receipt check
            </span>
          </div>

          <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
            <span className="text-[11px] font-bold text-stone-500 uppercase">
              Active Deliveries
            </span>
            <p className="text-xl sm:text-2xl font-black text-blue-800 mt-1">
              {metrics.activeCount}
            </p>
            <span className="text-[11px] text-stone-500">
              Open orders in queue
            </span>
          </div>
        </section>

        {/* Main Workspace Tabs */}
        <div className="grid grid-cols-3 gap-2 bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "orders"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Orders ({metrics.activeCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("shopping")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "shopping"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Market List ({marketShoppingList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "catalog"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Stock & Prices</span>
          </button>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
            Loading CHOP2DOOR orders and market inventory...
          </div>
        ) : activeTab === "orders" ? (
          /* ================= TAB 1: ORDERS & WHATSAPP DISPATCH ================= */
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by C2D code, customer name, phone, or Cape Coast area..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {["Active", "All", ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                      statusFilter === st
                        ? "bg-emerald-800 text-white"
                        : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
                No orders match the selected filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4"
                  >
                    {/* Header Row */}
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-base text-emerald-950">
                            {order.order_code}
                          </span>
                          <span
                            className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                              order.payment_confirmed
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {order.payment_confirmed ? "MoMo Verified ✓" : "Unverified MoMo"}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-stone-800 mt-0.5">
                          {order.customer_name} • {order.customer_phone}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {new Date(order.created_at).toLocaleString("en-GH", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-lg font-black text-emerald-900 block">
                          GH₵ {Number(order.subtotal_ghc).toFixed(2)}
                        </span>
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                          {order.delivery_window}
                        </span>
                      </div>
                    </div>

                    {/* Delivery & Notes */}
                    <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3 text-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold text-stone-900 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                          {order.delivery_zone}
                        </span>
                        {order.google_maps_url && (
                          <a
                            href={order.google_maps_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 font-bold hover:underline"
                          >
                            Open GPS Pin <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {order.landmark && (
                        <p className="text-stone-700">
                          <strong>Landmark / Notes:</strong> {order.landmark}
                        </p>
                      )}
                      {order.momo_transaction_id && (
                        <p className="text-stone-700">
                          <strong>MoMo Txn ID:</strong> {order.momo_transaction_id}
                        </p>
                      )}
                    </div>

                    {/* Ordered Items List */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                        Items to Shop & Mill
                      </p>
                      <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl px-3">
                        {(order.items_summary || []).map((item, idx) => (
                          <div
                            key={`${item.productName}-${idx}`}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-stone-900">
                                {item.quantity} × {item.productName}
                              </span>
                              <span className="text-stone-600 block text-[11px]">
                                {[item.variety, item.prepService, item.unitLabel]
                                  .filter(Boolean)
                                  .join(" • ")}
                              </span>
                            </div>
                            <span className="font-extrabold text-stone-800 shrink-0">
                              GH₵ {(Number(item.priceGhc) * Number(item.quantity)).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Controls */}
                    <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={updatingOrderId === order.id}
                          onClick={() => togglePaymentConfirmed(order)}
                          className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-2 rounded-xl transition ${
                            order.payment_confirmed
                              ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                              : "bg-amber-500 hover:bg-amber-400 text-stone-950"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {order.payment_confirmed ? "MoMo Confirmed" : "Verify MoMo"}
                        </button>

                        {order.payment_screenshot_url && (
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(order.payment_screenshot_url)}
                            className="inline-flex items-center gap-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold px-3 py-2 rounded-xl"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Receipt
                          </button>
                        )}

                        <a
                          href={formatGhanaWhatsAppUrl(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold px-3 py-2 rounded-xl"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
                          Notify on WhatsApp
                        </a>

                        <button
                          type="button"
                          disabled={deletingOrderId === order.id}
                          onClick={() => deleteOrder(order)}
                          title="Delete Order Permanently"
                          className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-bold px-2.5 py-2 rounded-xl transition disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{deletingOrderId === order.id ? "Deleting..." : "Delete"}</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-bold text-stone-500">Status:</label>
                        <select
                          disabled={updatingOrderId === order.id}
                          value={order.status}
                          onChange={(e) => updateOrderStatus(order, e.target.value)}
                          className="text-xs font-extrabold border border-stone-300 rounded-xl px-3 py-2 bg-white"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : activeTab === "shopping" ? (
          /* ================= TAB 2: KOTOKURABA / ABURA MARKET SHOPPING LIST ================= */
          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <h2 className="font-extrabold text-base sm:text-lg text-emerald-950">
                  Kotokuraba & Abura Market Shopping Checklist
                </h2>
                <p className="text-xs text-stone-500">
                  Combined quantities across all open orders—tap items as you buy & mill them
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 bg-stone-100 px-3 py-2 rounded-xl cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeUnverifiedInList}
                    onChange={(e) => setIncludeUnverifiedInList(e.target.checked)}
                    className="accent-emerald-700"
                  />
                  <span>Include unverified orders</span>
                </label>

                <button
                  type="button"
                  onClick={handleCopyMarketList}
                  disabled={marketShoppingList.length === 0}
                  className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 disabled:bg-stone-300 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition"
                >
                  {copiedMarketList ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-amber-300" />
                      Copied List!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-amber-300" />
                      Copy Market List
                    </>
                  )}
                </button>
              </div>
            </div>

            {marketShoppingList.length === 0 ? (
              <div className="py-12 text-center text-sm text-stone-500">
                No active market items to shop right now.
              </div>
            ) : (
              <div className="divide-y divide-stone-200">
                {marketShoppingList.map((item) => {
                  const isChecked = !!checkedMarketKeys[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`py-3.5 px-2 flex items-start justify-between gap-3 cursor-pointer rounded-xl transition ${
                        isChecked ? "bg-emerald-50/70 opacity-60" : "hover:bg-stone-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setCheckedMarketKeys((prev) => ({
                              ...prev,
                              [item.key]: !prev[item.key],
                            }))
                          }
                          className="mt-1 w-4 h-4 accent-emerald-700"
                        />
                        <div>
                          <p
                            className={`font-extrabold text-sm ${
                              isChecked ? "line-through text-stone-500" : "text-stone-900"
                            }`}
                          >
                            {item.productName}
                            {item.variety ? ` (${item.variety})` : ""}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {item.prepService && (
                              <span className="bg-amber-100 text-amber-950 text-[11px] font-extrabold px-2 py-0.5 rounded">
                                {item.prepService}
                              </span>
                            )}
                            <span className="text-[11px] text-stone-500">
                              Orders: {item.orderCodes.join(", ")}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="inline-block bg-emerald-900 text-amber-300 font-black text-xs px-3 py-1 rounded-lg">
                          {item.totalQty} × {item.unitLabel}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          /* ================= TAB 3: STOCK & PRICE MANAGER ================= */
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4">
              <div className="relative">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search product name or category to update stock or prices..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {filteredCatalog.map((product) => (
                <div
                  key={product.id}
                  className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                    <div>
                      <h3 className="font-extrabold text-sm text-stone-900">{product.name}</h3>
                      {product.category && (
                        <span className="text-[10px] font-bold uppercase text-stone-500">
                          {product.category}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={savingProductId === product.id}
                      onClick={() => toggleProductStock(product)}
                      className={`text-xs font-extrabold px-3 py-1.5 rounded-full transition ${
                        product.in_stock
                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                          : "bg-red-100 text-red-700 hover:bg-red-200"
                      }`}
                    >
                      {product.in_stock ? "In Stock ✓" : "Out of Stock"}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {[...(product.product_variants || [])]
                      .sort((a, b) => a.price_ghc - b.price_ghc)
                      .map((variant) => (
                        <div
                          key={variant.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-semibold text-stone-700 truncate">
                            {variant.unit_label}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-stone-400 font-bold">GH₵</span>
                            <input
                              type="number"
                              step="0.50"
                              value={variantPriceEdits[variant.id] ?? variant.price_ghc}
                              onChange={(e) =>
                                setVariantPriceEdits((prev) => ({
                                  ...prev,
                                  [variant.id]: e.target.value,
                                }))
                              }
                              className="w-20 text-right font-extrabold border border-stone-300 rounded-lg px-2 py-1"
                            />
                          </div>
                        </div>
                      ))}
                  </div>

                  <button
                    type="button"
                    disabled={savingProductId === product.id}
                    onClick={() => saveVariantPrices(product)}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs py-2 rounded-xl transition"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingProductId === product.id ? "Saving..." : "Save Updated Prices"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* MoMo Screenshot Modal */}
      {previewImageUrl && (
        <div
          onClick={() => setPreviewImageUrl(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between">
              <span className="font-bold text-xs flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                MoMo Payment Screenshot
              </span>
              <button
                type="button"
                onClick={() => setPreviewImageUrl(null)}
                className="p-1 rounded-lg hover:bg-emerald-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-stone-900 flex items-center justify-center">
              <img
                src={previewImageUrl}
                alt="Customer MoMo Screenshot"
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
