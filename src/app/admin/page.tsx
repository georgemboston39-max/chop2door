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
  X,
  Save,
  Trash2,
  Plus,
  Download,
  Printer,
  TrendingUp,
  KeyRound,
  Smartphone,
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
  if (digits.startsWith("0")) return `233${digits.slice(1)}`; if (digits.startsWith("233")) return digits; return `233${digits}`;
}

function maskPhone(phone: string) {
  const clean = phone.replace(/\s+/g, "");
  if (clean.length < 6) return clean;
  return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
}

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [activePin, setActivePin] = useState("2026");
  const [adminPhone, setAdminPhone] = useState("0506680765");
  const [pinInput, setPinInput] = useState("");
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
  const [editAdminPhone, setEditAdminPhone] = useState("0506680765");
  const [changingPin, setChangingPin] = useState(false);
  const [changePinError, setChangePinError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"orders" | "shopping" | "catalog" | "profit">("orders");

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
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

  const loadAdminSettings = async () => {
    const { data } = await supabase
      .from("admin_settings")
      .select("pin_code, admin_phone")
      .eq("id", 1)
      .maybeSingle();

    if (data?.pin_code) {
      setActivePin(String(data.pin_code).trim());
    }
    if (data?.admin_phone) {
      const cleanPhone = String(data.admin_phone).trim();
      setAdminPhone(cleanPhone);
      setEditAdminPhone(cleanPhone);
    }
  };

  useEffect(() => {
    loadAdminSettings();
  }, []);

  const loadAllData = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    const [ordersRes, productsRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*, product_variants(*)").order("name"),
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
    if (pinInput.trim() === activePin) {
      setUnlocked(true);
      setPinInput("");
    } else {
      setPinError("Incorrect Admin PIN.");
    }
  };

  // Generate 6-digit OTP, save to Supabase, and send via WhatsApp to Admin's registered number
  const handleRequestResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpNotice(null);

    const enteredDigits = verifyPhoneInput.replace(/\D/g, "");
    const savedDigits = adminPhone.replace(/\D/g, "");

    if (!enteredDigits || enteredDigits.slice(-9) !== savedDigits.slice(-9)) {
      setOtpNotice({
        type: "error",
        text: `Phone number does not match registered admin number (${maskPhone(adminPhone)}).`,
      });
      return;
    }

    setOtpBusy(true);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { error } = await supabase.from("admin_settings").upsert(
      {
        id: 1,
        pin_code: activePin,
        admin_phone: adminPhone,
        reset_otp: code,
        otp_expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    setOtpBusy(false);

    if (error) {
      setOtpNotice({ type: "error", text: error.message });
      return;
    }

    const intl = toGhanaIntlPhone(adminPhone);
    const msg = `🔐 *CHOP2DOOR Admin PIN Reset*\n\nYour 6-digit verification OTP is: *${code}*\n\nThis code expires in 10 minutes. Enter it on the CHOP2DOOR Admin unlock screen to set your new PIN.`;
    const waUrl = `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`;

    setWhatsAppOtpUrl(waUrl);
    setOtpSent(true);
    setOtpNotice({
      type: "success",
      text: `OTP generated for ${maskPhone(adminPhone)}. Tap "Send OTP to My WhatsApp" below to receive it on your phone.`,
    });
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  // Verify OTP and save new PIN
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
    const { data, error } = await supabase
      .from("admin_settings")
      .select("reset_otp, otp_expires_at")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data?.reset_otp) {
      setOtpBusy(false);
      setOtpNotice({ type: "error", text: "No active OTP found. Request a new code." });
      return;
    }

    if (String(data.reset_otp).trim() !== cleanOtp) {
      setOtpBusy(false);
      setOtpNotice({ type: "error", text: "Invalid OTP code. Check your WhatsApp message and try again." });
      return;
    }

    if (data.otp_expires_at && new Date(data.otp_expires_at).getTime() < Date.now()) {
      setOtpBusy(false);
      setOtpNotice({ type: "error", text: "This OTP has expired. Request a new one." });
      return;
    }

    const { error: saveErr } = await supabase
      .from("admin_settings")
      .update({
        pin_code: cleanNew,
        reset_otp: null,
        otp_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    setOtpBusy(false);

    if (saveErr) {
      setOtpNotice({ type: "error", text: saveErr.message });
      return;
    }

    setActivePin(cleanNew);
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
  };

  // Change PIN & Recovery Phone from inside the dashboard
  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePinError(null);

    const cleanCurrent = currentPinInput.trim();
    const cleanNew = newPinInput.trim();
    const cleanConfirm = confirmPinInput.trim();
    const cleanPhone = editAdminPhone.trim();

    if (cleanCurrent !== activePin) {
      setChangePinError("Current Admin PIN is incorrect.");
      return;
    }
    if (cleanNew.length < 4) {
      setChangePinError("New PIN must be at least 4 characters.");
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setChangePinError("New PIN and confirmation PIN do not match.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 9) {
      setChangePinError("Enter a valid Ghana recovery phone number (e.g. 0506680765).");
      return;
    }

    setChangingPin(true);
    const { error } = await supabase.from("admin_settings").upsert(
      {
        id: 1,
        pin_code: cleanNew,
        admin_phone: cleanPhone,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    setChangingPin(false);

    if (error) {
      setChangePinError(error.message);
      return;
    }

    setActivePin(cleanNew);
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
      text: `Saved market & rider expenses for ${order.order_code}.`, }); setTimeout(() => setAdminNotice(null), 2500); };  const handleExportProfitCsv = () => { if (profitOrders.length === 0) return;  const escapeCsv = (val: string \vert{} number) => { const str = String(val ?? ""); if (str.includes(",") \vert{}\vert{} str.includes('"')) return `"${str.replace(/"/g, '""')}"`;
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
    a.download = `CHOP2DOOR-Profit-Ledger-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url); };  const filteredOrders = useMemo(() => { return orders.filter((o) => { if (statusFilter === "Active") { if (o.status === "Delivered" \vert{}\vert{} o.status === "Cancelled") return false; } else if (statusFilter !== "All") { if (o.status !== statusFilter) return false; }  const q = orderSearch.toLowerCase().trim(); if (!q) return true; return ( o.order_code.toLowerCase().includes(q) \vert{}\vert{} o.customer_name.toLowerCase().includes(q) \vert{}\vert{} o.customer_phone.toLowerCase().includes(q) \vert{}\vert{} o.delivery_zone.toLowerCase().includes(q) ); }); }, [orders, statusFilter, orderSearch]);  const handleExportCsv = () => { const sourceOrders = filteredOrders.length > 0 ? filteredOrders : orders; if (sourceOrders.length === 0) return;  const escapeCsv = (val: string \vert{} number \vert{} boolean \vert{} null \vert{} undefined) => { const str = String(val ?? ""); if (str.includes(",") \vert{}\vert{} str.includes('"') \vert{}\vert{} str.includes("\n")) { return `"${str.replace(/"/g, '""')}"`;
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
            `${i.quantity}x${i.productName}${i.variety ? ` (${i.variety})` : ""}${
              i.prepService ? ` [${i.prepService}]` : ""
            } - ${i.unitLabel}` ) .join("; ");  return [ o.order_code, new Date(o.created_at).toLocaleString("en-GH"), o.customer_name, o.customer_phone, o.delivery_zone, o.delivery_window, o.landmark \vert{}\vert{} "", itemsText, Number(o.subtotal_ghc).toFixed(2), o.payment_confirmed ? "Yes" : "No", o.momo_transaction_id \vert{}\vert{} "", o.status, ] .map(escapeCsv) .join(","); });  const csvContent = [headers.join(","), ...rows].join("\n"); const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `CHOP2DOOR-Orders-${new Date().toISOString().slice(0, 10)}.csv`;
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
          `• ${i.quantity}x ${i.productName}${i.variety ? ` (${i.variety})` : ""}${ i.prepService ? ` [${i.prepService}]` : "" } — ${i.unitLabel}`
      )
      .join("\n");

    const ticket =
      `📦 *CHOP2DOOR ORDER TICKET: ${order.order_code}*\n` +
      `*Customer:* ${order.customer_name} (${order.customer_phone})\n` +
      `*Area:* ${order.delivery_zone}\n` + `*Window:* ${order.delivery_window}\n` +
      `${order.landmark ? `*Landmark/Notes:* ${order.landmark}\n` : ""}` + `${order.google_maps_url ? `*GPS Pin:* ${order.google_maps_url}\n` : ""}` +
      `*MoMo Status:* ${order.payment_confirmed ? "PAID / VERIFIED ✓" : "UNVERIFIED"}\n` +
      `*Total:* GH₵ ${Number(order.subtotal_ghc).toFixed(2)}\n\n` + `*Items:*\n${itemsLines}`;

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
        const key = `${item.productName}|${variety}\vert{}${prepService}|${unitLabel}`;  const existing = map.get(key); if (existing) { existing.totalQty += Number(item.quantity \vert{}\vert{} 1); if (!existing.orderCodes.includes(order.order_code)) { existing.orderCodes.push(order.order_code); } } else { map.set(key, { key, productName: item.productName, variety, prepService, unitLabel, totalQty: Number(item.quantity \vert{}\vert{} 1), orderCodes: [order.order_code], }); } }); });  return Array.from(map.values()).sort((a, b) => a.productName.localeCompare(b.productName) ); }, [orders, includeUnverifiedInList]);  const handleCopyMarketList = async () => { if (marketShoppingList.length === 0) return; const lines = marketShoppingList.map( (item, idx) => `${idx + 1}. ${item.productName}${item.variety ? ` (${item.variety})` : ""}${ item.prepService ? ` [${item.prepService}]` : "" } — ${item.totalQty} × ${item.unitLabel} (Orders:${item.orderCodes.join(", ")})`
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
        `Delete order ${order.order_code} (${order.customer_name} — GH₵ ${Number( order.subtotal_ghc ).toFixed(2)}) permanently?` ) ) { return; }  setDeletingOrderId(order.id); setAdminNotice(null); const { error } = await supabase.from("orders").delete().eq("id", order.id); setDeletingOrderId(null);  if (error) { setAdminNotice({ type: "error", text: error.message }); return; }  setOrders((prev) => prev.filter((o) => o.id !== order.id)); setSelectedOrderIds((prev) => prev.filter((id) => id !== order.id)); setAdminNotice({ type: "success", text: `Order ${order.order_code} permanently deleted.` });
    setTimeout(() => setAdminNotice(null), 3500);
  };

  const formatGhanaWhatsAppUrl = (order: Order) => {
    const intlPhone = toGhanaIntlPhone(order.customer_phone);

    let statusText = `Your CHOP2DOOR order *${order.order_code}* status is now: *${order.status}*.`; if (order.status === "Shopping & Milling at Market") { statusText = `Hello ${order.customer_name}! Your MoMo payment for order *${order.order_code}* (GH₵ ${Number(
        order.subtotal_ghc
      ).toFixed(2)}) is confirmed. We are currently shopping & milling your items at the market for your *${
        order.delivery_window
      }* delivery slot.`;
    } else if (order.status === "Out for Delivery") {
      statusText = `Hello ${order.customer_name}! Great news—your CHOP2DOOR order *${order.order_code}* is now *Out for Delivery* to *${order.delivery_zone}*. Please keep your phone close!`;
    } else if (order.status === "Delivered") {
      statusText = `Hello ${order.customer_name}! Your CHOP2DOOR order *${order.order_code}* has been *Delivered*. Thank you for shopping with us in Cape Coast!`;
    }

    return `https://wa.me/${intlPhone}?text=${encodeURIComponent(statusText)}`; };  const handleCreateProduct = async (e: React.FormEvent) => { e.preventDefault(); if (!newProdName.trim() \vert{}\vert{} !newProdUnitLabel.trim() \vert{}\vert{} !newProdPrice.trim()) return;  const parsedPrice = parseFloat(newProdPrice); if (Number.isNaN(parsedPrice) \vert{}\vert{} parsedPrice <= 0) { setAdminNotice({ type: "error", text: "Please enter a valid price greater than 0." }); return; }  setCreatingProduct(true); setAdminNotice(null);  const varietiesArr = newProdVarieties .split(",") .map((s) => s.trim()) .filter(Boolean); const prepArr = newProdPrepServices .split(",") .map((s) => s.trim()) .filter(Boolean);  const { data: createdProd, error: prodErr } = await supabase .from("products") .insert({ name: newProdName.trim(), category: newProdCategory.trim() \vert{}\vert{} "General", varieties: varietiesArr.length > 0 ? varietiesArr : null, prep_services: prepArr.length > 0 ? prepArr : null, notes: newProdNotes.trim() \vert{}\vert{} null, in_stock: true, }) .select() .single();  if (prodErr \vert{}\vert{} !createdProd) { setCreatingProduct(false); setAdminNotice({ type: "error", text: prodErr?.message \vert{}\vert{} "Could not create product." }); return; }  const { error: varErr } = await supabase.from("product_variants").insert({ product_id: createdProd.id, unit_label: newProdUnitLabel.trim(), price_ghc: parsedPrice, });  setCreatingProduct(false);  if (varErr) { setAdminNotice({ type: "error", text: varErr.message }); return; }  setAdminNotice({ type: "success", text: `Added "${newProdName.trim()}" (${newProdUnitLabel.trim()} — GH₵ ${parsedPrice.toFixed(2)})!`,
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
                className="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold text-sm py-3 rounded-xl transition"
              >
                Unlock Dashboard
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
                  Registered number: <strong>{maskPhone(adminPhone)}</strong>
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
                      required
                      placeholder="e.g. 0506680765"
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
                      Send OTP to My WhatsApp ({maskPhone(adminPhone)})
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs">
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
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
            Loading CHOP2DOOR orders, profit ledger, and market inventory...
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
                      className={`py-3.5 px-2 flex items-start justify
