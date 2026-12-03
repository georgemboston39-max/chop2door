"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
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
  EyeOff,
  X,
  Save,
  Trash2,
  Plus,
  Download,
  Printer,
  TrendingUp,
  KeyRound,
  Smartphone,
  Star,
  UserCheck,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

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
  market_cost_ghc?: number | null;
  milling_pack_ghc?: number | null;
  rider_fee_ghc?: number | null;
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
  varieties?: string[] | null;
  prep_services?: string[] | null;
  notes?: string | null;
  in_stock: boolean;
  product_variants: Variant[];
};

type CustomerReview = {
  id: number;
  customer_name: string;
  delivery_zone: string | null;
  order_code: string | null;
  rating: number;
  comment: string;
  is_visible: boolean;
  created_at: string;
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

type ExpenseDraft = {
  market: string;
  milling: string;
  rider: string;
};

const ORDER_STATUSES = [
  "Awaiting MoMo Verification",
  "Shopping & Milling at Market",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

function toGhanaIntlPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.startsWith("233")) return digits;
  return `233${digits}`;
}

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [adminPhone, setAdminPhone] = useState("");
  const [pinInput, setPinInput] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  // Forgot PIN / OTP Reset state (on Lock Screen)
  const [forgotMode, setForgotMode] = useState(false);
  const [verifyPhoneInput, setVerifyPhoneInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [resetNewPin, setResetNewPin] = useState("");
  const [resetConfirmPin, setResetConfirmPin] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpNotice, setOtpNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [whatsAppOtpUrl, setWhatsAppOtpUrl] = useState<string | null>(null);

  // Change PIN & Recovery Phone Modal state (inside Unlocked Dashboard)
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [editAdminPhone, setEditAdminPhone] = useState("");
  const [changingPin, setChangingPin] = useState(false);
  const [changePinError, setChangePinError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"orders" | "shopping" | "catalog" | "profit" | "reviews">("orders");

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [statusFilter, setStatusFilter] = useState<string>("Active");
  const [orderSearch, setOrderSearch] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<number | null>(null);
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [copiedTicketId, setCopiedTicketId] = useState<number | null>(null);
  const [adminNotice, setAdminNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const [checkedMarketKeys, setCheckedMarketKeys] = useState<Record<string, boolean>>({});
  const [copiedMarketList, setCopiedMarketList] = useState(false);
  const [includeUnverifiedInList, setIncludeUnverifiedInList] = useState(true);

  const [variantPriceEdits, setVariantPriceEdits] = useState<Record<number, string>>({});
  const [savingProductId, setSavingProductId] = useState<number | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");

  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCategory, setNewProdCategory] = useState("Grains & Cereals");
  const [newProdVarieties, setNewProdVarieties] = useState("");
  const [newProdPrepServices, setNewProdPrepServices] = useState("");
  const [newProdNotes, setNewProdNotes] = useState("");
  const [newProdUnitLabel, setNewProdUnitLabel] = useState("1 Cup");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [creatingProduct, setCreatingProduct] = useState(false);

  const [addingVariantProductId, setAddingVariantProductId] = useState<number | null>(null);
  const [newVarLabel, setNewVarLabel] = useState("");
  const [newVarPrice, setNewVarPrice] = useState("");

  const [expenseEdits, setExpenseEdits] = useState<Record<number, ExpenseDraft>>({});
  const [savingExpenseId, setSavingExpenseId] = useState<number | null>(null);
  const [profitPeriod, setProfitPeriod] = useState<"7d" | "30d" | "all">("7d");

  // Reviews moderation state
  const [reviewFilter, setReviewFilter] = useState<"all" | "visible" | "hidden">("all");
  const [reviewSearch, setReviewSearch] = useState("");
  const [busyReviewId, setBusyReviewId] = useState<number | null>(null);

  const loadAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    const [ordersRes, productsRes, reviewsRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*, product_variants(*)").order("name"),
      supabase.from("reviews").select("*").order("created_at", { ascending: false }),
    ]);

    if (!ordersRes.error && ordersRes.data) {
      const fetchedOrders = ordersRes.data as Order[];
      setOrders(fetchedOrders);

      const expMap: Record<number, ExpenseDraft> = {};
      fetchedOrders.forEach((o) => {
        const riderFromSummary = (o.items_summary || []).find(
          (i) => i.productName === "Rider Delivery Fee"
        )?.priceGhc;

        expMap[o.id] = {
          market: String(Number(o.market_cost_ghc || 0)),
          milling: String(Number(o.milling_pack_ghc || 0)),
          rider: String(
            o.rider_fee_ghc !== null && o.rider_fee_ghc !== undefined
              ? Number(o.rider_fee_ghc)
              : Number(riderFromSummary || 0)
          ),
        };
      });
      setExpenseEdits(expMap);
    } else if (ordersRes.error) {
      setAdminNotice({ type: "error", text: ordersRes.error.message });
    }

    if (!productsRes.error && productsRes.data) {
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

    if (!reviewsRes.error && reviewsRes.data) {
      setReviews(reviewsRes.data as CustomerReview[]);
    }

    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    if (unlocked) {
      loadAllData();
    }
  }, [unlocked]);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setPinBusy(true);

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify_pin", pin: pinInput.trim() }),
      });
      const data = await res.json();
      setPinBusy(false);

      if (!res.ok || !data?.ok) {
        setPinError(data?.error || "Incorrect Admin PIN.");
        return;
      }

      if (data.adminPhone) {
        setAdminPhone(data.adminPhone);
        setEditAdminPhone(data.adminPhone);
      }
      setUnlocked(true);
      setPinInput("");
    } catch {
      setPinBusy(false);
      setPinError("Network error verifying PIN.");
    }
  };

  const handleRequestResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpNotice(null);
    setOtpBusy(true);

    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request_otp", phone: verifyPhoneInput.trim() }),
      });
      const data = await res.json();
      setOtpBusy(false);

      if (!res.ok || !data?.ok) {
        setOtpNotice({
          type: "error",
          text: data?.error || "Phone number does not match registered admin number.",
        });
        return;
      }

      setWhatsAppOtpUrl(data.waUrl);
      setOtpSent(true);
      setOtpNotice({
        type: "success",
        text: 'OTP generated! Tap "Send OTP to My WhatsApp" below to receive it on your registered phone.',
      });
      if (data.waUrl) {
        window.open(data.waUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setOtpBusy(false);
      setOtpNotice({ type: "error", text: "Network error generating OTP." });
    }
  };

  const handleVerifyOtpAndResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpNotice(null);

    const cleanOtp = otpInput.trim();
    const cleanNew = resetNewPin.trim();
    const cleanConfirm = resetConfirmPin.trim();

    if (cleanOtp.length !== 6) {
      setOtpNotice({ type: "error", text: "Enter the 6-digit OTP code." });
      return;
    }
    if (cleanNew.length < 4) {
      setOtpNotice({ type: "error", text: "New PIN must be at least 4 digits." });
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setOtpNotice({ type: "error", text: "New PIN and confirmation PIN do not match." });
      return;
    }

    setOtpBusy(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_with_otp",
          otp: cleanOtp,
          newPin: cleanNew,
        }),
      });
      const data = await res.json();
      setOtpBusy(false);

      if (!res.ok || !data?.ok) {
        setOtpNotice({ type: "error", text: data?.error || "Failed to reset PIN." });
        return;
      }

      if (data.adminPhone) {
        setAdminPhone(data.adminPhone);
        setEditAdminPhone(data.adminPhone);
      }

      setForgotMode(false);
      setOtpSent(false);
      setVerifyPhoneInput("");
      setOtpInput("");
      setResetNewPin("");
      setResetConfirmPin("");
      setWhatsAppOtpUrl(null);
      setPinError(null);
      setUnlocked(true);
      setAdminNotice({
        type: "success",
        text: "Admin PIN reset successfully via OTP! You are now unlocked.",
      });
      setTimeout(() => setAdminNotice(null), 4500);
    } catch {
      setOtpBusy(false);
      setOtpNotice({ type: "error", text: "Network error resetting PIN." });
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePinError(null);

    const cleanCurrent = currentPinInput.trim();
    const cleanNew = newPinInput.trim();
    const cleanConfirm = confirmPinInput.trim();
    const cleanPhone = editAdminPhone.trim();

    if (cleanNew.length < 4) {
      setChangePinError("New PIN must be at least 4 characters.");
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setChangePinError("New PIN and confirmation PIN do not match.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 9) {
      setChangePinError("Enter a valid recovery phone number.");
      return;
    }

    setChangingPin(true);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change_pin",
          currentPin: cleanCurrent,
          newPin: cleanNew,
          adminPhone: cleanPhone,
        }),
      });
      const data = await res.json();
      setChangingPin(false);

      if (!res.ok || !data?.ok) {
        setChangePinError(data?.error || "Could not update PIN.");
        return;
      }

      setAdminPhone(cleanPhone);
      setChangePinOpen(false);
      setCurrentPinInput("");
      setNewPinInput("");
      setConfirmPinInput("");
      setAdminNotice({
        type: "success",
        text: `Admin PIN & OTP recovery number (${cleanPhone}) updated!`,
      });
      setTimeout(() => setAdminNotice(null), 4000);
    } catch {
      setChangingPin(false);
      setChangePinError("Network error updating PIN.");
    }
  };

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

  const profitOrders = useMemo(() => {
    const now = Date.now();
    const cutoffMs =
      profitPeriod === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : profitPeriod === "30d"
        ? 30 * 24 * 60 * 60 * 1000
        : null;

    return orders.filter((o) => {
      if (o.status === "Cancelled") return false;
      if (!cutoffMs) return true;
      return now - new Date(o.created_at).getTime() <= cutoffMs;
    });
  }, [orders, profitPeriod]);

  const profitSummary = useMemo(() => {
    let revenue = 0;
    let marketCost = 0;
    let millingCost = 0;
    let riderCost = 0;

    const zoneMap = new Map<
      string,
      { zone: string; count: number; revenue: number; profit: number }
    >();

    profitOrders.forEach((o) => {
      const draft = expenseEdits[o.id];
      const rev = Number(o.subtotal_ghc || 0);
      const mkt = draft ? parseFloat(draft.market) || 0 : Number(o.market_cost_ghc || 0);
      const mill = draft ? parseFloat(draft.milling) || 0 : Number(o.milling_pack_ghc || 0);
      const rider = draft ? parseFloat(draft.rider) || 0 : Number(o.rider_fee_ghc || 0);
      const net = rev - (mkt + mill + rider);

      revenue += rev;
      marketCost += mkt;
      millingCost += mill;
      riderCost += rider;

      const zKey = (o.delivery_zone || "Other").split("(")[0].trim();
      const existing = zoneMap.get(zKey);
      if (existing) {
        existing.count += 1;
        existing.revenue += rev;
        existing.profit += net;
      } else {
        zoneMap.set(zKey, {
          zone: zKey,
          count: 1,
          revenue: rev,
          profit: net,
        });
      }
    });

    const totalExpenses = marketCost + millingCost + riderCost;
    const netProfit = revenue - totalExpenses;
    const marginPct = revenue > 0 ? (netProfit / revenue) * 100 : 0;

    return {
      orderCount: profitOrders.length,
      revenue,
      marketCost,
      millingCost,
      riderCost,
      totalExpenses,
      netProfit,
      marginPct,
      zones: Array.from(zoneMap.values()).sort((a, b) => b.revenue - a.revenue),
    };
  }, [profitOrders, expenseEdits]);

  const handleSaveOrderExpense = async (order: Order) => {
    const draft = expenseEdits[order.id] || { market: "0", milling: "0", rider: "0" };
    const marketVal = Math.max(0, parseFloat(draft.market) || 0);
    const millingVal = Math.max(0, parseFloat(draft.milling) || 0);
    const riderVal = Math.max(0, parseFloat(draft.rider) || 0);

    setSavingExpenseId(order.id);
    setAdminNotice(null);

    const { error } = await supabase
      .from("orders")
      .update({
        market_cost_ghc: marketVal,
        milling_pack_ghc: millingVal,
        rider_fee_ghc: riderVal,
      })
      .eq("id", order.id);

    setSavingExpenseId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? {
              ...o,
              market_cost_ghc: marketVal,
              milling_pack_ghc: millingVal,
              rider_fee_ghc: riderVal,
            }
          : o
      )
    );
    setAdminNotice({
      type: "success",
      text: `Saved market & rider expenses for ${order.order_code}.`,
    });
    setTimeout(() => setAdminNotice(null), 2500);
  };

  const handleExportProfitCsv = () => {
    if (profitOrders.length === 0) return;

    const escapeCsv = (val: unknown) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      "Date",
      "Order Code",
      "Customer",
      "Cape Coast Zone",
      "Revenue (GHC)",
      "Market Cost (GHC)",
      "Milling & Pack (GHC)",
      "Rider Fee (GHC)",
      "Net Profit (GHC)",
      "Margin %",
      "MoMo Status",
    ];

    const rows = profitOrders.map((o) => {
      const d = expenseEdits[o.id];
      const rev = Number(o.subtotal_ghc || 0);
      const mkt = d ? parseFloat(d.market) || 0 : Number(o.market_cost_ghc || 0);
      const mill = d ? parseFloat(d.milling) || 0 : Number(o.milling_pack_ghc || 0);
      const rider = d ? parseFloat(d.rider) || 0 : Number(o.rider_fee_ghc || 0);
      const net = rev - (mkt + mill + rider);
      const margin = rev > 0 ? ((net / rev) * 100).toFixed(1) + "%" : "0.0%";

      return [
        new Date(o.created_at).toISOString().slice(0, 10),
        o.order_code,
        o.customer_name,
        o.delivery_zone,
        rev.toFixed(2),
        mkt.toFixed(2),
        mill.toFixed(2),
        rider.toFixed(2),
        net.toFixed(2),
        margin,
        o.payment_confirmed ? "Verified" : "Pending",
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CHOP2DOOR-Profit-Ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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

  const handleExportCsv = () => {
    const sourceOrders = filteredOrders.length > 0 ? filteredOrders : orders;
    if (sourceOrders.length === 0) return;

    const escapeCsv = (val: unknown) => {
      const str = String(val ?? "");
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      "Order Code",
      "Date",
      "Customer Name",
      "Phone",
      "Delivery Zone",
      "Delivery Window",
      "Landmark / Notes",
      "Items",
      "Grand Total (GHC)",
      "MoMo Verified",
      "MoMo Txn ID",
      "Status",
    ];

    const rows = sourceOrders.map((o) => {
      const itemsText = (o.items_summary || [])
        .map(
          (i) =>
            `${i.quantity}x ${i.productName}${i.variety ? ` (${i.variety})` : ""}${
              i.prepService ? ` [${i.prepService}]` : ""
            } - ${i.unitLabel}`
        )
        .join("; ");

      return [
        o.order_code,
        new Date(o.created_at).toLocaleString("en-GH"),
        o.customer_name,
        o.customer_phone,
        o.delivery_zone,
        o.delivery_window,
        o.landmark || "",
        itemsText,
        Number(o.subtotal_ghc).toFixed(2),
        o.payment_confirmed ? "Yes" : "No",
        o.momo_transaction_id || "",
        o.status,
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `CHOP2DOOR-Orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintSalesReport = () => {
    const sourceOrders = filteredOrders.length > 0 ? filteredOrders : orders;
    const printWin = window.open("", "_blank", "width=760,height=800");
    if (!printWin) {
      window.print();
      return;
    }

    const totalSum = sourceOrders
      .filter((o) => o.status !== "Cancelled")
      .reduce((s, o) => s + Number(o.subtotal_ghc || 0), 0);

    const rowsHtml = sourceOrders
      .map(
        (o) => `
        <tr>
          <td style="padding:6px;border:1px solid #d6d3d1;font-weight:700;">${o.order_code}</td>
          <td style="padding:6px;border:1px solid #d6d3d1;">${o.customer_name}<br/><span style="font-size:11px;color:#57534e;">${o.customer_phone}</span></td>
          <td style="padding:6px;border:1px solid #d6d3d1;">${o.delivery_zone}<br/><span style="font-size:11px;color:#57534e;">${o.delivery_window}</span></td>
          <td style="padding:6px;border:1px solid #d6d3d1;">${o.status}</td>
          <td style="padding:6px;border:1px solid #d6d3d1;">${o.payment_confirmed ? "Verified" : "Pending"}</td>
          <td style="padding:6px;border:1px solid #d6d3d1;text-align:right;font-weight:700;">GH₵ ${Number(o.subtotal_ghc).toFixed(2)}</td>
        </tr>`
      )
      .join("");

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head><title>CHOP2DOOR Sales & Order Report</title></head>
        <body style="font-family:Arial,sans-serif;padding:20px;color:#1c1917;">
          <h2 style="margin:0 0 4px;color:#064e3b;">CHOP2DOOR Cape Coast — Order & Sales Summary</h2>
          <p style="margin:0 0 14px;font-size:12px;color:#57534e;">Generated: ${new Date().toLocaleString("en-GH")} • Filter: ${statusFilter} (${sourceOrders.length} orders)</p>
          <table style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#064e3b;color:#fff;text-align:left;">
                <th style="padding:7px;border:1px solid #064e3b;">Code</th>
                <th style="padding:7px;border:1px solid #064e3b;">Customer</th>
                <th style="padding:7px;border:1px solid #064e3b;">Area & Slot</th>
                <th style="padding:7px;border:1px solid #064e3b;">Status</th>
                <th style="padding:7px;border:1px solid #064e3b;">MoMo</th>
                <th style="padding:7px;border:1px solid #064e3b;text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div style="margin-top:14px;text-align:right;font-size:15px;font-weight:900;color:#064e3b;">
            Active Report Total (Excl. Cancelled): GH₵ ${totalSum.toFixed(2)}
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  const handleCopyOrderTicket = async (order: Order) => {
    const itemsLines = (order.items_summary || [])
      .map(
        (i) =>
          `• ${i.quantity}x ${i.productName}${i.variety ? ` (${i.variety})` : ""}${
            i.prepService ? ` [${i.prepService}]` : ""
          } — ${i.unitLabel}`
      )
      .join("\n");

    const ticket =
      `📦 *CHOP2DOOR ORDER TICKET: ${order.order_code}*\n` +
      `*Customer:* ${order.customer_name} (${order.customer_phone})\n` +
      `*Area:* ${order.delivery_zone}\n` +
      `*Window:* ${order.delivery_window}\n` +
      `${order.landmark ? `*Landmark/Notes:* ${order.landmark}\n` : ""}` +
      `${order.google_maps_url ? `*GPS Pin:* ${order.google_maps_url}\n` : ""}` +
      `*MoMo Status:* ${order.payment_confirmed ? "PAID / VERIFIED ✓" : "UNVERIFIED"}\n` +
      `*Total:* GH₵ ${Number(order.subtotal_ghc).toFixed(2)}\n\n` +
      `*Items:*\n${itemsLines}`;

    try {
      await navigator.clipboard.writeText(ticket);
      setCopiedTicketId(order.id);
      setTimeout(() => setCopiedTicketId(null), 2500);
    } catch {
      // Ignore
    }
  };

  const toggleSelectOrder = (orderId: number) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const handleSelectAllFiltered = () => {
    const visibleIds = filteredOrders.map((o) => o.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedOrderIds.includes(id));
    if (allSelected) {
      setSelectedOrderIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedOrderIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDeleteSelected = async () => {
    if (selectedOrderIds.length === 0) return;
    if (!window.confirm(`Permanently delete ${selectedOrderIds.length} selected order(s)?`)) return;

    setBulkDeleting(true);
    setAdminNotice(null);

    const { error } = await supabase.from("orders").delete().in("id", selectedOrderIds);
    setBulkDeleting(false);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    const deletedCount = selectedOrderIds.length;
    setOrders((prev) => prev.filter((o) => !selectedOrderIds.includes(o.id)));
    setSelectedOrderIds([]);
    setAdminNotice({ type: "success", text: `Deleted ${deletedCount} order(s).` });
    setTimeout(() => setAdminNotice(null), 3500);
  };

  const handleClearCancelledOrders = async () => {
    const cancelledOrders = orders.filter((o) => o.status === "Cancelled");
    if (cancelledOrders.length === 0) {
      setAdminNotice({ type: "error", text: "There are no Cancelled orders to clear." });
      setTimeout(() => setAdminNotice(null), 3000);
      return;
    }

    if (!window.confirm(`Delete all ${cancelledOrders.length} Cancelled order(s) permanently?`)) return;

    setBulkDeleting(true);
    const cancelledIds = cancelledOrders.map((o) => o.id);
    const { error } = await supabase.from("orders").delete().in("id", cancelledIds);
    setBulkDeleting(false);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setOrders((prev) => prev.filter((o) => o.status !== "Cancelled"));
    setSelectedOrderIds((prev) => prev.filter((id) => !cancelledIds.includes(id)));
    setAdminNotice({ type: "success", text: `Cleared ${cancelledOrders.length} Cancelled order(s).` });
    setTimeout(() => setAdminNotice(null), 3500);
  };

  const marketShoppingList = useMemo(() => {
    const map = new Map<string, AggregatedMarketItem>();

    const eligibleOrders = orders.filter((o) => {
      if (o.status === "Delivered" || o.status === "Cancelled") return false;
      if (!includeUnverifiedInList && !o.payment_confirmed) return false;
      return true;
    });

    eligibleOrders.forEach((order) => {
      (order.items_summary || []).forEach((item) => {
        if (item.productName === "Rider Delivery Fee") return;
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
      // Ignore
    }
  };

  const updateOrderStatus = async (order: Order, newStatus: string) => {
    setUpdatingOrderId(order.id);
    setAdminNotice(null);
    const updates: Partial<Order> = { status: newStatus };
    if (newStatus === "Shopping & Milling at Market" && !order.payment_confirmed) {
      updates.payment_confirmed = true;
    }

    const { error } = await supabase.from("orders").update(updates).eq("id", order.id);
    setUpdatingOrderId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...updates } : o)));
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

    setUpdatingOrderId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id ? { ...o, payment_confirmed: nextPaid, status: nextStatus } : o
      )
    );
  };

  const deleteOrder = async (order: Order) => {
    if (
      !window.confirm(
        `Delete order ${order.order_code} (${order.customer_name} — GH₵ ${Number(
          order.subtotal_ghc
        ).toFixed(2)}) permanently?`
      )
    ) {
      return;
    }

    setDeletingOrderId(order.id);
    setAdminNotice(null);
    const { error } = await supabase.from("orders").delete().eq("id", order.id);
    setDeletingOrderId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setOrders((prev) => prev.filter((o) => o.id !== order.id));
    setSelectedOrderIds((prev) => prev.filter((id) => id !== order.id));
    setAdminNotice({ type: "success", text: `Order ${order.order_code} permanently deleted.` });
    setTimeout(() => setAdminNotice(null), 3500);
  };

  const formatGhanaWhatsAppUrl = (order: Order) => {
    const intlPhone = toGhanaIntlPhone(order.customer_phone);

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

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim() || !newProdUnitLabel.trim() || !newProdPrice.trim()) return;

    const parsedPrice = parseFloat(newProdPrice);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setAdminNotice({ type: "error", text: "Please enter a valid price greater than 0." });
      return;
    }

    setCreatingProduct(true);
    setAdminNotice(null);

    const varietiesArr = newProdVarieties
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const prepArr = newProdPrepServices
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const { data: createdProd, error: prodErr } = await supabase
      .from("products")
      .insert({
        name: newProdName.trim(),
        category: newProdCategory.trim() || "General",
        varieties: varietiesArr.length > 0 ? varietiesArr : null,
        prep_services: prepArr.length > 0 ? prepArr : null,
        notes: newProdNotes.trim() || null,
        in_stock: true,
      })
      .select()
      .single();

    if (prodErr || !createdProd) {
      setCreatingProduct(false);
      setAdminNotice({ type: "error", text: prodErr?.message || "Could not create product." });
      return;
    }

    const { error: varErr } = await supabase.from("product_variants").insert({
      product_id: createdProd.id,
      unit_label: newProdUnitLabel.trim(),
      price_ghc: parsedPrice,
    });

    setCreatingProduct(false);

    if (varErr) {
      setAdminNotice({ type: "error", text: varErr.message });
      return;
    }

    setAdminNotice({
      type: "success",
      text: `Added "${newProdName.trim()}" (${newProdUnitLabel.trim()} — GH₵ ${parsedPrice.toFixed(2)})!`,
    });
    setNewProdName("");
    setNewProdVarieties("");
    setNewProdPrepServices("");
    setNewProdNotes("");
    setNewProdUnitLabel("1 Cup");
    setNewProdPrice("");
    setShowAddProductForm(false);
    await loadAllData(true);
  };

  const handleAddVariantToProduct = async (productId: number) => {
    if (!newVarLabel.trim() || !newVarPrice.trim()) return;
    const parsedPrice = parseFloat(newVarPrice);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) return;

    setSavingProductId(productId);
    const { error } = await supabase.from("product_variants").insert({
      product_id: productId,
      unit_label: newVarLabel.trim(),
      price_ghc: parsedPrice,
    });
    setSavingProductId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setAddingVariantProductId(null);
    setNewVarLabel("");
    setNewVarPrice("");
    setAdminNotice({ type: "success", text: "New measurement size added!" });
    setTimeout(() => setAdminNotice(null), 3000);
    await loadAllData(true);
  };

  const handleDeleteVariant = async (variantId: number, unitLabel: string) => {
    if (!window.confirm(`Remove measurement option "${unitLabel}"?`)) return;
    const { error } = await supabase.from("product_variants").delete().eq("id", variantId);
    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    await loadAllData(true);
  };

  const toggleProductStock = async (product: Product) => {
    setSavingProductId(product.id);
    const nextStock = !product.in_stock;
    const { error } = await supabase
      .from("products")
      .update({ in_stock: nextStock })
      .eq("id", product.id);
    setSavingProductId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, in_stock: nextStock } : p))
    );
  };

  const saveVariantPrices = async (product: Product) => {
    setSavingProductId(product.id);
    for (const v of product.product_variants || []) {
      const parsed = parseFloat(variantPriceEdits[v.id]);
      if (!Number.isNaN(parsed) && parsed !== Number(v.price_ghc)) {
        await supabase.from("product_variants").update({ price_ghc: parsed }).eq("id", v.id);
      }
    }
    await loadAllData(true);
    setSavingProductId(null);
    setAdminNotice({ type: "success", text: `Saved prices for ${product.name}.` });
    setTimeout(() => setAdminNotice(null), 2500);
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

  // Reviews moderation handlers & stats
  const reviewStats = useMemo(() => {
    const total = reviews.length;
    const visible = reviews.filter((r) => r.is_visible).length;
    const hidden = total - visible;
    const avg =
      total > 0 ? reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / total : 5.0;
    return { total, visible, hidden, avg };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (reviewFilter === "visible" && !r.is_visible) return false;
      if (reviewFilter === "hidden" && r.is_visible) return false;
      const q = reviewSearch.toLowerCase().trim();
      if (!q) return true;
      return (
        r.customer_name.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        (r.order_code || "").toLowerCase().includes(q) ||
        (r.delivery_zone || "").toLowerCase().includes(q)
      );
    });
  }, [reviews, reviewFilter, reviewSearch]);

  const toggleReviewVisibility = async (review: CustomerReview) => {
    setBusyReviewId(review.id);
    setAdminNotice(null);
    const nextVisible = !review.is_visible;

    const { error } = await supabase
      .from("reviews")
      .update({ is_visible: nextVisible })
      .eq("id", review.id);

    setBusyReviewId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setReviews((prev) =>
      prev.map((r) => (r.id === review.id ? { ...r, is_visible: nextVisible } : r))
    );
    setAdminNotice({
      type: "success",
      text: nextVisible
        ? `Review from ${review.customer_name} is now visible on storefront.`
        : `Review from ${review.customer_name} hidden from storefront.`,
    });
    setTimeout(() => setAdminNotice(null), 3000);
  };

  const deleteReview = async (review: CustomerReview) => {
    if (
      !window.confirm(
        `Permanently delete ${review.customer_name}'s ${review.rating}-star review?`
      )
    ) {
      return;
    }

    setBusyReviewId(review.id);
    setAdminNotice(null);

    const { error } = await supabase.from("reviews").delete().eq("id", review.id);
    setBusyReviewId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    setReviews((prev) => prev.filter((r) => r.id !== review.id));
    setAdminNotice({ type: "success", text: "Review deleted permanently." });
    setTimeout(() => setAdminNotice(null), 3000);
  };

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
              Operations desk for Cape Coast market orders, stock, &amp; profit tracking
            </p>
          </div>

          {!forgotMode ? (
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
                disabled={pinBusy}
                className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm py-3 rounded-xl transition"
              >
                {pinBusy ? "Verifying..." : "Unlock Dashboard"}
              </button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setOtpSent(false);
                    setOtpNotice(null);
                    setWhatsAppOtpUrl(null);
                  }}
                  className="text-xs font-bold text-emerald-800 hover:underline"
                >
                  Forgot PIN? Reset via Admin Number OTP
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-950 space-y-1">
                <p className="font-extrabold flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-amber-700" />
                  Admin Phone OTP Verification
                </p>
                <p className="text-[11px] text-amber-900">
                  Enter the registered admin phone number to generate a 6-digit reset OTP.
                </p>
              </div>

              {!otpSent ? (
                <form onSubmit={handleRequestResetOtp} className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      Confirm Registered Admin Phone Number *
                    </label>
                    <input
                      type="tel"
                      autoComplete="off"
                      required
                      placeholder="Enter registered admin phone number"
                      value={verifyPhoneInput}
                      onChange={(e) => setVerifyPhoneInput(e.target.value)}
                      className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold"
                    />
                  </div>

                  {otpNotice && (
                    <p
                      className={`font-bold text-center ${
                        otpNotice.type === "error" ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      {otpNotice.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={otpBusy}
                    className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm py-3 rounded-xl transition"
                  >
                    {otpBusy ? "Generating OTP..." : "Get Reset OTP on My Number"}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtpAndResetPin} className="space-y-3 text-xs">
                  {whatsAppOtpUrl && (
                    <a
                      href={whatsAppOtpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold py-2.5 px-3 rounded-xl transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Send OTP to My WhatsApp
                    </a>
                  )}

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      Enter 6-Digit OTP *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="6-digit code"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      className="w-full text-center tracking-widest font-extrabold border border-stone-300 rounded-xl px-3 py-2.5"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      New Admin PIN (min 4 digits) *
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      required
                      value={resetNewPin}
                      onChange={(e) => setResetNewPin(e.target.value)}
                      className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      Confirm New PIN *
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      required
                      value={resetConfirmPin}
                      onChange={(e) => setResetConfirmPin(e.target.value)}
                      className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold"
                    />
                  </div>

                  {otpNotice && (
                    <p
                      className={`font-bold text-center ${
                        otpNotice.type === "error" ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      {otpNotice.text}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={otpBusy}
                    className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm py-3 rounded-xl transition"
                  >
                    {otpBusy ? "Resetting PIN..." : "Verify OTP & Set New PIN"}
                  </button>
                </form>
              )}

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setOtpSent(false);
                    setOtpNotice(null);
                  }}
                  className="text-xs font-bold text-stone-500 hover:text-stone-800"
                >
                  ← Back to PIN Login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 pb-12">
      <header className="sticky top-0 z-30 bg-emerald-950 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-emerald-950 font-black text-[10px] px-2 py-0.5 rounded shrink-0">
              ADMIN DESK
            </span>
            <h1 className="font-extrabold text-sm sm:text-lg tracking-tight truncate">
              CHOP2DOOR Operations
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadAllData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-xs font-bold px-2.5 sm:px-3 py-2 rounded-xl transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setChangePinError(null);
                setEditAdminPhone(adminPhone);
                setChangePinOpen(true);
              }}
              className="inline-flex items-center gap-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold px-2.5 sm:px-3 py-2 rounded-xl transition"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Change PIN</span>
            </button>

            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="inline-flex items-center gap-1.5 bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold px-2.5 sm:px-3 py-2 rounded-xl transition"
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
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "orders"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span>Orders ({metrics.activeCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("shopping")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "shopping"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span>Market List ({marketShoppingList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "catalog"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>Stock &amp; Prices</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("profit")}
            className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "profit"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <TrendingUp className="w-4 h-4 shrink-0" />
            <span>Profit &amp; Expenses</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition ${
              activeTab === "reviews"
                ? "bg-emerald-900 text-amber-300 shadow-xs"
                : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Star className="w-4 h-4 shrink-0" />
            <span>Reviews ({reviews.length})</span>
          </button>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
            Loading CHOP2DOOR orders, profit ledger, reviews, and market inventory...
          </div>
        ) : activeTab === "orders" ? (
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search by C2D code, customer name, phone, or Cape Coast area..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold px-3 py-2.5 rounded-xl transition"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-300" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintSalesReport}
                    className="inline-flex items-center gap-1.5 bg-stone-800 hover:bg-stone-700 text-white text-xs font-extrabold px-3 py-2.5 rounded-xl transition"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-300" />
                    Print Report
                  </button>
                </div>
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

              <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <label className="inline-flex items-center gap-2 font-bold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      filteredOrders.length > 0 &&
                      filteredOrders.every((o) => selectedOrderIds.includes(o.id))
                    }
                    onChange={handleSelectAllFiltered}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>Select All Shown ({filteredOrders.length})</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedOrderIds.length > 0 && (
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={handleBulkDeleteSelected}
                      className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white font-extrabold px-3 py-1.5 rounded-lg transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete Selected ({selectedOrderIds.length})
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={handleClearCancelledOrders}
                    className="inline-flex items-center gap-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold px-3 py-1.5 rounded-lg transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Cancelled Orders
                  </button>
                </div>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
                No orders match the selected filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const isSelected = selectedOrderIds.includes(order.id);
                  return (
                    <div
                      key={order.id}
                      className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 transition ${
                        isSelected ? "border-red-400 ring-1 ring-red-200" : "border-stone-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-100 pb-3">
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOrder(order.id)}
                            className="mt-1 w-4 h-4 accent-red-600 cursor-pointer"
                          />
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

                      <div className="space-y-1.5">
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                          Items &amp; Delivery Breakdown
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

                          <button
                            type="button"
                            onClick={() => handleCopyOrderTicket(order)}
                            className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 text-xs font-bold px-3 py-2 rounded-xl transition"
                          >
                            {copiedTicketId === order.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                                Ticket Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy Ticket
                              </>
                            )}
                          </button>

                          <a
                            href={formatGhanaWhatsAppUrl(order)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold px-3 py-2 rounded-xl"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
                            Notify Customer
                          </a>

                          <button
                            type="button"
                            disabled={deletingOrderId === order.id}
                            onClick={() => deleteOrder(order)}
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
                  );
                })}
              </div>
            )}
          </section>
        ) : activeTab === "shopping" ? (
          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <h2 className="font-extrabold text-base sm:text-lg text-emerald-950">
                  Kotokuraba &amp; Abura Market Shopping Checklist
                </h2>
                <p className="text-xs text-stone-500">
                  Combined quantities across all open orders—tap items as you buy &amp; mill them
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
        ) : activeTab === "catalog" ? (
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search product name or category to update stock or prices..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddProductForm((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shrink-0 transition"
                >
                  <Plus className="w-4 h-4 text-amber-300" />
                  {showAddProductForm ? "Close Form" : "Add New Foodstuff"}
                </button>
              </div>

              {showAddProductForm && (
                <form
                  onSubmit={handleCreateProduct}
                  className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-3 text-xs"
                >
                  <h3 className="font-extrabold text-sm text-emerald-950">
                    Add New Foodstuff to Storefront
                  </h3>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Foodstuff Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Tiger Nuts (Atadwe)"
                        value={newProdName}
                        onChange={(e) => setNewProdName(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Category *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Grains & Cereals, Dried Fish, Tubers"
                        value={newProdCategory}
                        onChange={(e) => setNewProdCategory(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Varieties (Comma-separated, optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Fresh, Dried"
                        value={newProdVarieties}
                        onChange={(e) => setNewProdVarieties(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Prep / Milling Options (Comma-separated, optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Whole / Raw, Washed & Cleaned, Milled Smooth"
                        value={newProdPrepServices}
                        onChange={(e) => setNewProdPrepServices(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      Description / Market Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Hand-sorted sweet tiger nuts from Central Region"
                      value={newProdNotes}
                      onChange={(e) => setNewProdNotes(e.target.value)}
                      className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        First Measurement Unit *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 1 Cup, 1 Olunka, 1 Rubber"
                        value={newProdUnitLabel}
                        onChange={(e) => setNewProdUnitLabel(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Price (GH₵) *
                      </label>
                      <input
                        type="number"
                        step="0.50"
                        required
                        placeholder="e.g. 15.00"
                        value={newProdPrice}
                        onChange={(e) => setNewProdPrice(e.target.value)}
                        className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={creatingProduct}
                    className="bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-extrabold px-4 py-2.5 rounded-xl transition"
                  >
                    {creatingProduct ? "Adding Foodstuff..." : "Save & Publish to Storefront"}
                  </button>
                </form>
              )}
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
                          <div className="flex items-center gap-1.5 shrink-0">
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
                            <button
                              type="button"
                              onClick={() => handleDeleteVariant(variant.id, variant.unit_label)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>

                  {addingVariantProductId === product.id ? (
                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-2.5 space-y-2 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Unit (e.g. 1 Olunka)"
                          value={newVarLabel}
                          onChange={(e) => setNewVarLabel(e.target.value)}
                          className="bg-white border border-stone-300 rounded-lg px-2.5 py-1.5"
                        />
                        <input
                          type="number"
                          step="0.50"
                          placeholder="Price (GH₵)"
                          value={newVarPrice}
                          onChange={(e) => setNewVarPrice(e.target.value)}
                          className="bg-white border border-stone-300 rounded-lg px-2.5 py-1.5"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddVariantToProduct(product.id)}
                          className="flex-1 bg-emerald-800 text-white font-bold py-1.5 rounded-lg"
                        >
                          Add Size
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingVariantProductId(null);
                            setNewVarLabel("");
                            setNewVarPrice("");
                          }}
                          className="px-3 bg-stone-200 text-stone-700 font-bold py-1.5 rounded-lg"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAddingVariantProductId(product.id);
                        setNewVarLabel("");
                        setNewVarPrice("");
                      }}
                      className="w-full inline-flex items-center justify-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs py-1.5 rounded-xl transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Measurement Size
                    </button>
                  )}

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
        ) : activeTab === "profit" ? (
          <section className="space-y-5">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-base text-emerald-950">
                  Profit &amp; Expense Ledger
                </h2>
                <p className="text-xs text-stone-500">
                  Enter your actual Kotokuraba/Abura market purchase, milling, and rider payouts per order
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex bg-stone-100 p-1 rounded-xl text-xs font-bold">
                  {[
                    { id: "7d", label: "Last 7 Days" },
                    { id: "30d", label: "Last 30 Days" },
                    { id: "all", label: "All Time" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setProfitPeriod(tab.id as "7d" | "30d" | "all")}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        profitPeriod === tab.id
                          ? "bg-emerald-900 text-amber-300"
                          : "text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleExportProfitCsv}
                  className="inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl transition"
                >
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                  Export Profit CSV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <span className="text-[11px] font-bold text-stone-500 uppercase">
                  Gross Revenue ({profitSummary.orderCount} orders)
                </span>
                <p className="text-xl font-black text-stone-900 mt-1">
                  GH₵ {profitSummary.revenue.toFixed(2)}
                </p>
                <span className="text-[11px] text-stone-500">Excludes cancelled orders</span>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <span className="text-[11px] font-bold text-stone-500 uppercase">
                  Total Expenses
                </span>
                <p className="text-xl font-black text-red-700 mt-1">
                  GH₵ {profitSummary.totalExpenses.toFixed(2)}
                </p>
                <span className="text-[11px] text-stone-500">
                  Mkt: {profitSummary.marketCost.toFixed(0)} • Mill: {profitSummary.millingCost.toFixed(0)} • Rider: {profitSummary.riderCost.toFixed(0)}
                </span>
              </div>

              <div className="bg-emerald-950 text-white rounded-2xl p-4 shadow-xs">
                <span className="text-[11px] font-bold text-emerald-300 uppercase">
                  Net Take-Home Profit
                </span>
                <p className="text-xl font-black text-amber-400 mt-1">
                  GH₵ {profitSummary.netProfit.toFixed(2)}
                </p>
                <span className="text-[11px] text-emerald-200">After all market &amp; rider costs</span>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <span className="text-[11px] font-bold text-stone-500 uppercase">
                  Net Profit Margin
                </span>
                <p
                  className={`text-xl font-black mt-1 ${
                    profitSummary.marginPct >= 15
                      ? "text-emerald-700"
                      : profitSummary.marginPct > 0
                      ? "text-amber-600"
                      : "text-red-600"
                  }`}
                >
                  {profitSummary.marginPct.toFixed(1)}%
                </p>
                <span className="text-[11px] text-stone-500">Target healthy range: 15% – 25%</span>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between">
                <span className="font-extrabold text-xs uppercase tracking-wider">
                  Per-Order Expense &amp; Net Profit Breakdown
                </span>
                <span className="text-[11px] text-amber-300 font-semibold">
                  Edit costs &amp; tap Save
                </span>
              </div>

              {profitOrders.length === 0 ? (
                <div className="p-10 text-center text-sm text-stone-500">
                  No orders in this date range yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-stone-100 border-b border-stone-200 text-stone-700 font-extrabold">
                        <th className="py-2.5 px-3">Order &amp; Date</th>
                        <th className="py-2.5 px-3">Customer / Zone</th>
                        <th className="py-2.5 px-3 text-right">Revenue</th>
                        <th className="py-2.5 px-3 text-right">Market Cost</th>
                        <th className="py-2.5 px-3 text-right">Milling/Pack</th>
                        <th className="py-2.5 px-3 text-right">Rider Fee</th>
                        <th className="py-2.5 px-3 text-right">Net Profit</th>
                        <th className="py-2.5 px-3 text-right">Margin</th>
                        <th className="py-2.5 px-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200">
                      {profitOrders.map((order) => {
                        const draft = expenseEdits[order.id] || {
                          market: "0",
                          milling: "0",
                          rider: "0",
                        };
                        const rev = Number(order.subtotal_ghc || 0);
                        const mkt = parseFloat(draft.market) || 0;
                        const mill = parseFloat(draft.milling) || 0;
                        const rider = parseFloat(draft.rider) || 0;
                        const net = rev - (mkt + mill + rider);
                        const margin = rev > 0 ? (net / rev) * 100 : 0;

                        return (
                          <tr key={order.id} className="hover:bg-stone-50">
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className="font-extrabold text-emerald-950 block">
                                {order.order_code}
                              </span>
                              <span className="text-[10px] text-stone-500">
                                {new Date(order.created_at).toLocaleDateString("en-GH", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </td>

                            <td className="py-2.5 px-3">
                              <span className="font-bold text-stone-900 block">
                                {order.customer_name}
                              </span>
                              <span className="text-[11px] text-stone-500">
                                {order.delivery_zone.split("(")[0].trim()}
                              </span>
                            </td>

                            <td className="py-2.5 px-3 text-right font-extrabold text-stone-900 whitespace-nowrap">
                              GH₵ {rev.toFixed(2)}
                            </td>

                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                step="0.50"
                                min="0"
                                value={draft.market}
                                onChange={(e) =>
                                  setExpenseEdits((prev) => ({
                                    ...prev,
                                    [order.id]: { ...draft, market: e.target.value },
                                  }))
                                }
                                className="w-20 text-right font-bold border border-stone-300 rounded-lg px-2 py-1 bg-white"
                              />
                            </td>

                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                step="0.50"
                                min="0"
                                value={draft.milling}
                                onChange={(e) =>
                                  setExpenseEdits((prev) => ({
                                    ...prev,
                                    [order.id]: { ...draft, milling: e.target.value },
                                  }))
                                }
                                className="w-20 text-right font-bold border border-stone-300 rounded-lg px-2 py-1 bg-white"
                              />
                            </td>

                            <td className="py-2.5 px-3 text-right">
                              <input
                                type="number"
                                step="0.50"
                                min="0"
                                value={draft.rider}
                                onChange={(e) =>
                                  setExpenseEdits((prev) => ({
                                    ...prev,
                                    [order.id]: { ...draft, rider: e.target.value },
                                  }))
                                }
                                className="w-20 text-right font-bold border border-stone-300 rounded-lg px-2 py-1 bg-white"
                              />
                            </td>

                            <td
                              className={`py-2.5 px-3 text-right font-black whitespace-nowrap ${
                                net >= 0 ? "text-emerald-700" : "text-red-600"
                              }`}
                            >
                              GH₵ {net.toFixed(2)}
                            </td>

                            <td className="py-2.5 px-3 text-right font-bold text-stone-700 whitespace-nowrap">
                              {margin.toFixed(1)}%
                            </td>

                            <td className="py-2.5 px-3 text-center">
                              <button
                                type="button"
                                disabled={savingExpenseId === order.id}
                                onClick={() => handleSaveOrderExpense(order)}
                                className="inline-flex items-center gap-1 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-[11px] px-2.5 py-1.5 rounded-lg transition"
                              >
                                <Save className="w-3 h-3" />
                                {savingExpenseId === order.id ? "..." : "Save"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {profitSummary.zones.length > 0 && (
              <div className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
                <h3 className="font-extrabold text-sm text-emerald-950">
                  Profitability by Cape Coast Delivery Zone
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {profitSummary.zones.map((z) => {
                    const sharePct =
                      profitSummary.revenue > 0
                        ? Math.min(100, Math.round((z.revenue / profitSummary.revenue) * 100))
                        : 0;
                    return (
                      <div
                        key={z.zone}
                        className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between font-extrabold">
                          <span className="text-stone-900">{z.zone}</span>
                          <span className="text-emerald-800">{z.count} order(s)</span>
                        </div>
                        <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-700 h-full rounded-full"
                            style={{ width: `${sharePct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-stone-600">
                            Rev: <strong>GH₵ {z.revenue.toFixed(2)}</strong>
                          </span>
                          <span
                            className={`font-extrabold ${
                              z.profit >= 0 ? "text-emerald-700" : "text-red-600"
                            }`}
                          >
                            Profit: GH₵ {z.profit.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        ) : (
          /* Customer Reviews Moderation Tab */
          <section className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <span className="text-[11px] font-bold text-stone-500 uppercase">
                  Average Rating
                </span>
                <p className="text-xl sm:text-2xl font-black text-emerald-950 mt-1 flex items-center gap-1.5">
                  {reviewStats.avg.toFixed(1)}
                  <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                </p>
                <span className="text-[11px] text-stone-500">
                  Across {reviewStats.total} review(s)
                </span>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <span className="text-[11px] font-bold text-stone-500 uppercase">
                  Live on Storefront
                </span>
                <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
                  {reviewStats.visible}
                </p>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  Publicly visible
                </span>
              </div>

              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <span className="text-[11px] font-bold text-stone-500 uppercase">
                  Hidden Reviews
                </span>
                <p className="text-xl sm:text-2xl font-black text-stone-700 mt-1">
                  {reviewStats.hidden}
                </p>
                <span className="text-[11px] text-stone-500">
                  Unpublished from site
                </span>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search reviews by customer name, comment, order code, or area..."
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm"
                  />
                </div>

                <div className="flex bg-stone-100 p-1 rounded-xl text-xs font-bold shrink-0">
                  {[
                    { id: "all", label: `All (${reviewStats.total})` },
                    { id: "visible", label: `Visible (${reviewStats.visible})` },
                    { id: "hidden", label: `Hidden (${reviewStats.hidden})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setReviewFilter(f.id as "all" | "visible" | "hidden")}
                      className={`px-3 py-1.5 rounded-lg transition ${
                        reviewFilter === f.id
                          ? "bg-emerald-900 text-amber-300"
                          : "text-stone-700 hover:bg-stone-200"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
                No customer reviews match this filter yet.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className={`bg-white border rounded-2xl p-4 shadow-xs flex flex-col justify-between space-y-3 transition ${
                      rev.is_visible ? "border-stone-200" : "border-amber-300 bg-amber-50/40 opacity-85"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= rev.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-stone-200 text-stone-300"
                              }`}
                            />
                          ))}
                          <span className="ml-1.5 text-xs font-extrabold text-stone-800">
                            {rev.rating}/5
                          </span>
                        </div>

                        <span
                          className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                            rev.is_visible
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-200 text-amber-950"
                          }`}
                        >
                          {rev.is_visible ? "Visible on Site" : "Hidden"}
                        </span>
                      </div>

                      <p className="text-xs text-stone-800 leading-relaxed bg-stone-50 border border-stone-200/70 rounded-xl p-3">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>

                    <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-extrabold text-stone-900">{rev.customer_name}</p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500">
                          {rev.delivery_zone && (
                            <span>{rev.delivery_zone.split("(")[0].trim()}</span>
                          )}
                          {rev.order_code && (
                            <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-1.5 py-0.2 rounded">
                              <UserCheck className="w-3 h-3" />
                              {rev.order_code}
                            </span>
                          )}
                          <span>
                            •{" "}
                            {new Date(rev.created_at).toLocaleDateString("en-GH", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busyReviewId === rev.id}
                          onClick={() => toggleReviewVisibility(rev)}
                          className={`inline-flex items-center gap-1 font-bold text-[11px] px-2.5 py-1.5 rounded-lg border transition ${
                            rev.is_visible
                              ? "bg-stone-100 hover:bg-stone-200 border-stone-300 text-stone-800"
                              : "bg-emerald-800 hover:bg-emerald-700 border-emerald-800 text-white"
                          }`}
                        >
                          {rev.is_visible ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              Hide
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              Show
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={busyReviewId === rev.id}
                          onClick={() => deleteReview(rev)}
                          className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 font-bold text-[11px] px-2.5 py-1.5 rounded-lg transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Change Admin PIN & Recovery Phone Modal */}
      {changePinOpen && (
        <div
          onClick={() => setChangePinOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-emerald-950 text-white flex items-center justify-between">
              <span className="font-extrabold text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                Change PIN &amp; OTP Number
              </span>
              <button
                type="button"
                onClick={() => setChangePinOpen(false)}
                className="p-1 rounded-lg hover:bg-emerald-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePin} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Current PIN *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">New PIN (min 4 chars) *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Confirm New PIN *</label>
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Admin Phone Number for OTP Reset *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="Enter admin phone number"
                  value={editAdminPhone}
                  onChange={(e) => setEditAdminPhone(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold"
                />
              </div>

              {changePinError && (
                <p className="text-red-600 font-bold text-center">{changePinError}</p>
              )}

              <button
                type="submit"
                disabled={changingPin}
                className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm py-3 rounded-xl transition"
              >
                {changingPin ? "Updating..." : "Save New PIN & Recovery Number"}
              </button>
            </form>
          </div>
        </div>
      )}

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
