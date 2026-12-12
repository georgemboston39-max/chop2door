"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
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
  Sparkles,
  Camera,
  Image as ImageIcon,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const DEFAULT_ADMIN_PHONE = "0506680765";
// Place your logo inside the `public/` folder as `chop2door-logo.jpg`
const LOGO_SRC = "/chop2door-logo.jpg";
const PRODUCT_BUCKET = "product-images";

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
  momo_receipt_url: string | null;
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
  image_url?: string | null;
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

function statusBadgeStyle(status: string) {
  switch (status) {
    case "Awaiting MoMo Verification":
      return "bg-amber-50 text-amber-900 border-amber-300";
    case "Shopping & Milling at Market":
      return "bg-sky-50 text-sky-900 border-sky-200";
    case "Out for Delivery":
      return "bg-indigo-50 text-indigo-900 border-indigo-200";
    case "Delivered":
      return "bg-emerald-50 text-emerald-900 border-emerald-300";
    case "Cancelled":
      return "bg-rose-50 text-rose-800 border-rose-200";
    default:
      return "bg-stone-100 text-stone-700 border-stone-200";
  }
}

function toGhanaIntlPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.startsWith("233")) return digits;
  return `233${digits}`;
}

function normalizeLocalPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("233") && digits.length === 12) return `0${digits.slice(3)}`;
  if (digits.length === 9) return `0${digits}`;
  return digits;
}

async function compressMarketPhoto(file: File): Promise<Blob> {
  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 900;
      let { width, height } = img;

      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob || file);
        },
        "image/jpeg",
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

function extractStoragePathFromPublicUrl(publicUrl?: string | null): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${PRODUCT_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

export default function AdminDashboard() {
  const [unlocked, setUnlocked] = useState(false);
  const [adminPhone, setAdminPhone] = useState(DEFAULT_ADMIN_PHONE);
  const [pinInput, setPinInput] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [forgotMode, setForgotMode] = useState(false);
  const [verifyPhoneInput, setVerifyPhoneInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [resetNewPin, setResetNewPin] = useState("");
  const [resetConfirmPin, setResetConfirmPin] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpNotice, setOtpNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [whatsAppOtpUrl, setWhatsAppOtpUrl] = useState<string | null>(null);

  const [changePinOpen, setChangePinOpen] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [editAdminPhone, setEditAdminPhone] = useState(DEFAULT_ADMIN_PHONE);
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
  const [deletingProductId, setDeletingProductId] = useState<number | null>(null);
  const [uploadingImageProductId, setUploadingImageProductId] = useState<number | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");

  const [showAddProductForm, setShowAddProductForm] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCategory, setNewProdCategory] = useState("Grains & Cereals");
  const [newProdVarieties, setNewProdVarieties] = useState("");
  const [newProdPrepServices, setNewProdPrepServices] = useState("");
  const [newProdNotes, setNewProdNotes] = useState("");
  const [newProdUnitLabel, setNewProdUnitLabel] = useState("1 Cup");
  const [newProdPrice, setNewProdPrice] = useState("");
  const [newProdPhotoFile, setNewProdPhotoFile] = useState<File | null>(null);
  const [newProdPhotoPreview, setNewProdPhotoPreview] = useState<string | null>(null);
  const [creatingProduct, setCreatingProduct] = useState(false);

  const [addingVariantProductId, setAddingVariantProductId] = useState<number | null>(null);
  const [newVarLabel, setNewVarLabel] = useState("");
  const [newVarPrice, setNewVarPrice] = useState("");

  const [expenseEdits, setExpenseEdits] = useState<Record<number, ExpenseDraft>>({});
  const [savingExpenseId, setSavingExpenseId] = useState<number | null>(null);
  const [profitPeriod, setProfitPeriod] = useState<"7d" | "30d" | "all">("7d");

  const [reviewFilter, setReviewFilter] = useState<"all" | "visible" | "hidden">("all");
  const [reviewSearch, setReviewSearch] = useState("");
  const [busyReviewId, setBusyReviewId] = useState<number | null>(null);

  const uploadProductPhoto = async (file: File, productSlug: string): Promise<string> => {
    const compressedBlob = await compressMarketPhoto(file);
    const safeSlug =
      productSlug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "item";
    const filePath = `${safeSlug}-${Date.now()}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from(PRODUCT_BUCKET)
      .upload(filePath, compressedBlob, {
        contentType: "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
  };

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

    const { data, error } = await supabase
      .from("admin_settings")
      .select("admin_pin, admin_phone")
      .eq("id", 1)
      .maybeSingle();

    setPinBusy(false);

    if (error) {
      setPinError(`Supabase error: ${error.message}`);
      return;
    }

    const validPin = String(data?.admin_pin || "1234").trim();
    if (!pinInput.trim() || pinInput.trim() !== validPin) {
      setPinError("Incorrect Admin PIN.");
      return;
    }

    const savedPhone = data?.admin_phone || DEFAULT_ADMIN_PHONE;
    setAdminPhone(savedPhone);
    setEditAdminPhone(savedPhone);
    setUnlocked(true);
    setPinInput("");
  };

  const handleRequestResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpNotice(null);
    setOtpBusy(true);

    const { data, error } = await supabase
      .from("admin_settings")
      .select("admin_phone")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      setOtpBusy(false);
      setOtpNotice({ type: "error", text: `Supabase error: ${error.message}` });
      return;
    }

    const inputLocal = normalizeLocalPhone(verifyPhoneInput.trim());
    const savedLocal = normalizeLocalPhone(data?.admin_phone || DEFAULT_ADMIN_PHONE);

    if (!inputLocal || inputLocal !== savedLocal) {
      setOtpBusy(false);
      setOtpNotice({
        type: "error",
        text: "Phone number does not match the registered admin number.",
      });
      return;
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const { error: updErr } = await supabase
      .from("admin_settings")
      .upsert({
        id: 1,
        admin_phone: savedLocal,
        reset_otp: otpCode,
        reset_otp_expires_at: expiresAt,
      });

    setOtpBusy(false);

    if (updErr) {
      setOtpNotice({ type: "error", text: `Supabase error: ${updErr.message}` });
      return;
    }

    const intlPhone = toGhanaIntlPhone(savedLocal);
    const waText = encodeURIComponent(
      `Your CHOP2DOOR Admin PIN reset OTP is *${otpCode}*. It expires in 10 minutes.`
    );
    const waUrl = `https://wa.me/${intlPhone}?text=${waText}`;

    setWhatsAppOtpUrl(waUrl);
    setOtpSent(true);
    setOtpNotice({
      type: "success",
      text: 'OTP generated! Tap "Open WhatsApp to View OTP" below to receive it.',
    });
    window.open(waUrl, "_blank", "noopener,noreferrer");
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
      setOtpNotice({ type: "error", text: "New PIN must be at least 4 characters." });
      return;
    }
    if (cleanNew !== cleanConfirm) {
      setOtpNotice({ type: "error", text: "New PIN and confirmation do not match." });
      return;
    }

    setOtpBusy(true);
    const { data, error } = await supabase
      .from("admin_settings")
      .select("reset_otp, reset_otp_expires_at")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      setOtpBusy(false);
      setOtpNotice({
        type: "error",
        text: error ? `Supabase error: ${error.message}` : "Could not verify OTP.",
      });
      return;
    }

    const notExpired =
      data.reset_otp_expires_at && new Date(data.reset_otp_expires_at).getTime() > Date.now();

    if (!data.reset_otp || data.reset_otp !== cleanOtp || !notExpired) {
      setOtpBusy(false);
      setOtpNotice({
        type: "error",
        text: "Invalid or expired OTP. Request a new code.",
      });
      return;
    }

    const { error: saveErr } = await supabase
      .from("admin_settings")
      .update({
        admin_pin: cleanNew,
        reset_otp: null,
        reset_otp_expires_at: null,
      })
      .eq("id", 1);

    setOtpBusy(false);

    if (saveErr) {
      setOtpNotice({ type: "error", text: `Failed to save PIN: ${saveErr.message}` });
      return;
    }

    setForgotMode(false);
    setOtpSent(false);
    setOtpInput("");
    setResetNewPin("");
    setResetConfirmPin("");
    setWhatsAppOtpUrl(null);
    setPinInput(cleanNew);
    setPinError(null);
    setOtpNotice({
      type: "success",
      text: "Admin PIN reset! You can unlock with your new PIN now.",
    });
  };

  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePinError(null);

    const { data, error } = await supabase
      .from("admin_settings")
      .select("admin_pin")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      setChangePinError(error.message);
      return;
    }

    const currentValid = String(data?.admin_pin || "1234").trim();
    if (currentPinInput.trim() !== currentValid) {
      setChangePinError("Current PIN is incorrect.");
      return;
    }

    const pinToSave = newPinInput.trim() || currentValid;
    if (pinToSave.length < 4) {
      setChangePinError("New PIN must be at least 4 characters.");
      return;
    }
    if (newPinInput.trim() && newPinInput.trim() !== confirmPinInput.trim()) {
      setChangePinError("New PIN and Confirm PIN do not match.");
      return;
    }

    const cleanPhone = normalizeLocalPhone(editAdminPhone.trim()) || DEFAULT_ADMIN_PHONE;

    setChangingPin(true);
    const { error: updErr } = await supabase
      .from("admin_settings")
      .upsert({
        id: 1,
        admin_pin: pinToSave,
        admin_phone: cleanPhone,
      });

    setChangingPin(false);

    if (updErr) {
      setChangePinError(updErr.message);
      return;
    }

    setAdminPhone(cleanPhone);
    setChangePinOpen(false);
    setCurrentPinInput("");
    setNewPinInput("");
    setConfirmPinInput("");
    setAdminNotice({ type: "success", text: "Admin PIN & OTP settings updated." });
  };

  const toggleOrderStatus = async (order: Order, nextStatus: string) => {
    setUpdatingOrderId(order.id);
    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", order.id);

    setUpdatingOrderId(null);
    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o)));
  };

  const togglePaymentConfirmed = async (order: Order) => {
    const nextVal = !order.payment_confirmed;
    setUpdatingOrderId(order.id);
    const { error } = await supabase
      .from("orders")
      .update({ payment_confirmed: nextVal })
      .eq("id", order.id);

    setUpdatingOrderId(null);
    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, payment_confirmed: nextVal } : o))
    );
  };

  const handleDeleteOrder = async (order: Order) => {
    if (!window.confirm(`Delete order ${order.order_code} (${order.customer_name})?`)) return;
    setDeletingOrderId(order.id);
    const { error } = await supabase.from("orders").delete().eq("id", order.id);
    setDeletingOrderId(null);
    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    setOrders((prev) => prev.filter((o) => o.id !== order.id));
    setSelectedOrderIds((prev) => prev.filter((id) => id !== order.id));
    setAdminNotice({ type: "success", text: `Deleted order ${order.order_code}.` });
  };

  const handleBulkDeleteOrders = async () => {
    if (selectedOrderIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedOrderIds.length} selected order(s)?`)) return;
    setBulkDeleting(true);
    const { error } = await supabase.from("orders").delete().in("id", selectedOrderIds);
    setBulkDeleting(false);
    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    setOrders((prev) => prev.filter((o) => !selectedOrderIds.includes(o.id)));
    setSelectedOrderIds([]);
    setAdminNotice({ type: "success", text: "Selected orders deleted." });
  };

  const buildCustomerUpdateMessage = (order: Order) => {
    const itemsText = (order.items_summary || [])
      .map((i) => `• ${i.quantity}x ${i.productName} (${i.unitLabel})`)
      .join("\n");

    return (
      `Hello ${order.customer_name}, update on your *CHOP2DOOR* order *${order.order_code}*:\n` +
      `Status: *${order.status}*\n` +
      `Delivery Slot: ${order.delivery_window} (10 AM – 7 PM)\n` +
      `Area: ${order.delivery_zone}\n` +
      `Total: GH₵ ${Number(order.subtotal_ghc).toFixed(2)}\n` +
      (itemsText ? `\nItems:\n${itemsText}` : "")
    );
  };

  const copyCustomerTicket = async (order: Order) => {
    await navigator.clipboard.writeText(buildCustomerUpdateMessage(order));
    setCopiedTicketId(order.id);
    setTimeout(() => setCopiedTicketId(null), 1800);
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.toLowerCase().trim();
    return orders.filter((o) => {
      if (statusFilter === "Active" && (o.status === "Delivered" || o.status === "Cancelled")) {
        return false;
      } else if (
        statusFilter !== "Active" &&
        statusFilter !== "All" &&
        o.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.delivery_zone.toLowerCase().includes(q) ||
        (o.momo_transaction_id || "").toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, orderSearch]);

  const marketShoppingList = useMemo<AggregatedMarketItem[]>(() => {
    const map = new Map<string, AggregatedMarketItem>();

    orders.forEach((o) => {
      if (o.status === "Delivered" || o.status === "Cancelled") return;
      if (!includeUnverifiedInList && !o.payment_confirmed) return;

      (o.items_summary || []).forEach((item) => {
        if (item.productName === "Rider Delivery Fee") return;
        const variety = item.variety || "";
        const prep = item.prepService || "";
        const key = `${item.productName}|${variety}|${prep}|${item.unitLabel}`;

        const existing = map.get(key);
        if (existing) {
          existing.totalQty += Number(item.quantity || 1);
          if (!existing.orderCodes.includes(o.order_code)) {
            existing.orderCodes.push(o.order_code);
          }
        } else {
          map.set(key, {
            key,
            productName: item.productName,
            variety,
            prepService: prep,
            unitLabel: item.unitLabel,
            totalQty: Number(item.quantity || 1),
            orderCodes: [o.order_code],
          });
        }
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      a.productName.localeCompare(b.productName)
    );
  }, [orders, includeUnverifiedInList]);

  const copyFormattedMarketList = async () => {
    const lines = marketShoppingList.map((item, idx) => {
      const checkMark = checkedMarketKeys[item.key] ? "[x]" : "[ ]";
      const details = [item.variety, item.prepService].filter(Boolean).join(", ");
      return `${idx + 1}. ${checkMark} *${item.totalQty}x ${item.productName}* (${item.unitLabel})${
        details ? ` — _${details}_` : ""
      } [${item.orderCodes.join(", ")}]`;
    });

    const text = `🛒 *CHOP2DOOR CAPE COAST MARKET LIST*\n\n${lines.join("\n")}`;
    await navigator.clipboard.writeText(text);
    setCopiedMarketList(true);
    setTimeout(() => setCopiedMarketList(false), 2000);
  };

  const handleToggleStock = async (product: Product) => {
    const nextStock = !product.in_stock;
    setSavingProductId(product.id);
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

  const handleSaveProductPrices = async (product: Product) => {
    setSavingProductId(product.id);
    for (const v of product.product_variants || []) {
      const rawVal = variantPriceEdits[v.id];
      if (rawVal === undefined) continue;
      const numericPrice = Number(rawVal);
      if (Number.isNaN(numericPrice) || numericPrice < 0) continue;

      await supabase
        .from("product_variants")
        .update({ price_ghc: numericPrice })
        .eq("id", v.id);
    }
    setSavingProductId(null);
    await loadAllData(true);
    setAdminNotice({ type: "success", text: `Updated prices for ${product.name}.` });
  };

  const handleAddVariant = async (productId: number) => {
    const label = newVarLabel.trim();
    const price = Number(newVarPrice);
    if (!label || Number.isNaN(price) || price <= 0) return;

    setSavingProductId(productId);
    const { error } = await supabase.from("product_variants").insert({
      product_id: productId,
      unit_label: label,
      price_ghc: price,
    });
    setSavingProductId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    setNewVarLabel("");
    setNewVarPrice("");
    setAddingVariantProductId(null);
    await loadAllData(true);
  };

  const handleDeleteVariant = async (variantId: number) => {
    const { error } = await supabase.from("product_variants").delete().eq("id", variantId);
    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    await loadAllData(true);
  };

  const handleNewProdPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (newProdPhotoPreview) {
      URL.revokeObjectURL(newProdPhotoPreview);
    }
    setNewProdPhotoFile(file);
    setNewProdPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const clearNewProdPhoto = () => {
    if (newProdPhotoPreview) {
      URL.revokeObjectURL(newProdPhotoPreview);
    }
    setNewProdPhotoFile(null);
    setNewProdPhotoPreview(null);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newProdName.trim();
    const unitLabel = newProdUnitLabel.trim();
    const price = Number(newProdPrice);
    if (!name || !unitLabel || Number.isNaN(price) || price <= 0) return;

    setCreatingProduct(true);
    setAdminNotice(null);

    let uploadedImageUrl: string | null = null;
    if (newProdPhotoFile) {
      try {
        uploadedImageUrl = await uploadProductPhoto(newProdPhotoFile, name);
      } catch (err) {
        setCreatingProduct(false);
        setAdminNotice({
          type: "error",
          text: err instanceof Error ? err.message : "Failed to upload photo.",
        });
        return;
      }
    }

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
        name,
        category: newProdCategory.trim() || "General",
        varieties: varietiesArr.length ? varietiesArr : null,
        prep_services: prepArr.length ? prepArr : null,
        notes: newProdNotes.trim() || null,
        image_url: uploadedImageUrl,
        in_stock: true,
      })
      .select()
      .single();

    if (prodErr || !createdProd) {
      setCreatingProduct(false);
      setAdminNotice({ type: "error", text: prodErr?.message || "Failed to create product" });
      return;
    }

    await supabase.from("product_variants").insert({
      product_id: createdProd.id,
      unit_label: unitLabel,
      price_ghc: price,
    });

    setCreatingProduct(false);
    setShowAddProductForm(false);
    setNewProdName("");
    setNewProdVarieties("");
    setNewProdPrepServices("");
    setNewProdNotes("");
    setNewProdPrice("");
    clearNewProdPhoto();
    await loadAllData(true);
    setAdminNotice({ type: "success", text: `Added "${name}" to catalog.` });
  };

  const handleUploadOrReplaceProductPhoto = async (product: Product, file: File) => {
    setUploadingImageProductId(product.id);
    setAdminNotice(null);

    try {
      const publicUrl = await uploadProductPhoto(file, product.name);
      const oldPath = extractStoragePathFromPublicUrl(product.image_url);

      const { error: updateErr } = await supabase
        .from("products")
        .update({ image_url: publicUrl })
        .eq("id", product.id);

      if (updateErr) {
        throw new Error(updateErr.message);
      }

      if (oldPath) {
        await supabase.storage.from(PRODUCT_BUCKET).remove([oldPath]);
      }

      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, image_url: publicUrl } : p))
      );
      setAdminNotice({ type: "success", text: `Updated photo for "${product.name}".` });
    } catch (err) {
      setAdminNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Could not upload photo.",
      });
    } finally {
      setUploadingImageProductId(null);
    }
  };

  const handleRemoveProductPhoto = async (product: Product) => {
    if (!product.image_url) return;
    if (!window.confirm(`Remove photo from "${product.name}"?`)) return;

    setUploadingImageProductId(product.id);
    setAdminNotice(null);

    const oldPath = extractStoragePathFromPublicUrl(product.image_url);
    const { error } = await supabase
      .from("products")
      .update({ image_url: null })
      .eq("id", product.id);

    if (error) {
      setUploadingImageProductId(null);
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    if (oldPath) {
      await supabase.storage.from(PRODUCT_BUCKET).remove([oldPath]);
    }

    setUploadingImageProductId(null);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, image_url: null } : p))
    );
    setAdminNotice({ type: "success", text: `Removed photo from "${product.name}".` });
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}" and all its measurement variants?`)) return;
    setDeletingProductId(product.id);
    const oldPath = extractStoragePathFromPublicUrl(product.image_url);

    await supabase.from("product_variants").delete().eq("product_id", product.id);
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    setDeletingProductId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }

    if (oldPath) {
      await supabase.storage.from(PRODUCT_BUCKET).remove([oldPath]);
    }

    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    setAdminNotice({ type: "success", text: `Deleted "${product.name}".` });
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.toLowerCase().trim();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q)
    );
  }, [products, catalogSearch]);

  const handleSaveOrderExpenses = async (order: Order) => {
    const draft = expenseEdits[order.id] || { market: "0", milling: "0", rider: "0" };
    const marketCost = Math.max(0, Number(draft.market) || 0);
    const millingCost = Math.max(0, Number(draft.milling) || 0);
    const riderFee = Math.max(0, Number(draft.rider) || 0);

    setSavingExpenseId(order.id);
    const { error } = await supabase
      .from("orders")
      .update({
        market_cost_ghc: marketCost,
        milling_pack_ghc: millingCost,
        rider_fee_ghc: riderFee,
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
              market_cost_ghc: marketCost,
              milling_pack_ghc: millingCost,
              rider_fee_ghc: riderFee,
            }
          : o
      )
    );
    setAdminNotice({ type: "success", text: `Saved cost breakdown for ${order.order_code}.` });
  };

  const profitOrders = useMemo(() => {
    const now = Date.now();
    const cutoff =
      profitPeriod === "7d"
        ? now - 7 * 24 * 60 * 60 * 1000
        : profitPeriod === "30d"
        ? now - 30 * 24 * 60 * 60 * 1000
        : 0;

    return orders.filter((o) => {
      if (o.status === "Cancelled") return false;
      if (!cutoff) return true;
      return new Date(o.created_at).getTime() >= cutoff;
    });
  }, [orders, profitPeriod]);

  const profitSummary = useMemo(() => {
    let grossCollected = 0;
    let totalMarketCost = 0;
    let totalMillingCost = 0;
    let totalRiderFee = 0;

    profitOrders.forEach((o) => {
      const draft = expenseEdits[o.id];
      const riderFromSummary = (o.items_summary || []).find(
        (i) => i.productName === "Rider Delivery Fee"
      )?.priceGhc;

      const market = draft ? Number(draft.market) || 0 : Number(o.market_cost_ghc || 0);
      const milling = draft ? Number(draft.milling) || 0 : Number(o.milling_pack_ghc || 0);
      const rider = draft
        ? Number(draft.rider) || 0
        : o.rider_fee_ghc !== null && o.rider_fee_ghc !== undefined
        ? Number(o.rider_fee_ghc)
        : Number(riderFromSummary || 0);

      grossCollected += Number(o.subtotal_ghc || 0);
      totalMarketCost += market;
      totalMillingCost += milling;
      totalRiderFee += rider;
    });

    const totalExpenses = totalMarketCost + totalMillingCost + totalRiderFee;
    const netProfit = grossCollected - totalExpenses;

    return {
      grossCollected,
      totalMarketCost,
      totalMillingCost,
      totalRiderFee,
      totalExpenses,
      netProfit,
    };
  }, [profitOrders, expenseEdits]);

  const handleExportProfitCsv = () => {
    const headers = [
      "Order Code",
      "Date",
      "Customer",
      "Zone",
      "Status",
      "Payment Confirmed",
      "Customer Paid (GHC)",
      "Market Cost (GHC)",
      "Milling/Pack (GHC)",
      "Rider Fee (GHC)",
      "Net Profit (GHC)",
    ];

    const rows = profitOrders.map((o) => {
      const draft = expenseEdits[o.id];
      const market = draft ? Number(draft.market) || 0 : Number(o.market_cost_ghc || 0);
      const milling = draft ? Number(draft.milling) || 0 : Number(o.milling_pack_ghc || 0);
      const rider = draft ? Number(draft.rider) || 0 : Number(o.rider_fee_ghc || 0);
      const net = Number(o.subtotal_ghc || 0) - (market + milling + rider);

      return [
        o.order_code,
        new Date(o.created_at).toLocaleDateString("en-GH"),
        `"${o.customer_name.replace(/"/g, '""')}"`,
        `"${o.delivery_zone.replace(/"/g, '""')}"`,
        o.status,
        o.payment_confirmed ? "Yes" : "No",
        Number(o.subtotal_ghc || 0).toFixed(2),
        market.toFixed(2),
        milling.toFixed(2),
        rider.toFixed(2),
        net.toFixed(2),
      ].join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chop2door-profit-${profitPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintProfitReport = () => {
    window.print();
  };

  const handleToggleReviewVisibility = async (rev: CustomerReview) => {
    const nextVis = !rev.is_visible;
    setBusyReviewId(rev.id);
    const { error } = await supabase
      .from("reviews")
      .update({ is_visible: nextVis })
      .eq("id", rev.id);
    setBusyReviewId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    setReviews((prev) => prev.map((r) => (r.id === rev.id ? { ...r, is_visible: nextVis } : r)));
  };

  const handleDeleteReview = async (rev: CustomerReview) => {
    if (!window.confirm(`Delete review by ${rev.customer_name}?`)) return;
    setBusyReviewId(rev.id);
    const { error } = await supabase.from("reviews").delete().eq("id", rev.id);
    setBusyReviewId(null);

    if (error) {
      setAdminNotice({ type: "error", text: error.message });
      return;
    }
    setReviews((prev) => prev.filter((r) => r.id !== rev.id));
    setAdminNotice({ type: "success", text: "Review deleted." });
  };

  const filteredReviews = useMemo(() => {
    const q = reviewSearch.toLowerCase().trim();
    return reviews.filter((r) => {
      if (reviewFilter === "visible" && !r.is_visible) return false;
      if (reviewFilter === "hidden" && r.is_visible) return false;
      if (!q) return true;
      return (
        r.customer_name.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        (r.delivery_zone || "").toLowerCase().includes(q) ||
        (r.order_code || "").toLowerCase().includes(q)
      );
    });
  }, [reviews, reviewFilter, reviewSearch]);

  const activeOrdersCount = orders.filter(
    (o) => o.status !== "Delivered" && o.status !== "Cancelled"
  ).length;
  const pendingMomoCount = orders.filter(
    (o) => !o.payment_confirmed && o.status !== "Cancelled"
  ).length;

  // LOCKED SCREEN
  if (!unlocked) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 flex items-center justify-center p-4">
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative bg-white/95 backdrop-blur-md border border-emerald-200/70 w-full max-w-md rounded-3xl shadow-2xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-24 h-24 rounded-full bg-white p-1 mx-auto shadow-lg ring-4 ring-amber-400/70 overflow-hidden flex items-center justify-center">
              <img
                src={LOGO_SRC}
                alt="CHOP2DOOR Cape Coast Market Delivery Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Cape Coast Operations Desk</span>
            </div>
            <h1 className="text-2xl font-black text-emerald-950 tracking-tight">
              CHOP<span className="text-amber-500">2</span>DOOR Admin
            </h1>
            <p className="text-xs text-stone-600">
              Orders, market shopping list, stock pricing, receipts &amp; profit tracking
            </p>
          </div>

          {otpNotice && (
            <div
              className={`rounded-2xl p-3 text-xs font-bold border ${
                otpNotice.type === "error"
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-emerald-50 text-emerald-900 border-emerald-300"
              }`}
            >
              {otpNotice.text}
            </div>
          )}

          {!forgotMode ? (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-stone-700 mb-1.5">
                  Enter Admin PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  placeholder="••••"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-4 py-3 text-center text-lg tracking-widest font-black bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>

              {pinError && (
                <p className="text-xs text-red-600 font-bold text-center">{pinError}</p>
              )}

              <button
                type="submit"
                disabled={pinBusy}
                className="w-full bg-gradient-to-r from-emerald-900 to-emerald-800 hover:from-emerald-800 hover:to-emerald-700 disabled:opacity-50 text-amber-300 font-black py-3.5 rounded-xl shadow-md transition"
              >
                {pinBusy ? "Checking PIN..." : "Unlock Dashboard"}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setPinError(null);
                    setOtpNotice(null);
                    setVerifyPhoneInput("");
                    setOtpSent(false);
                    setWhatsAppOtpUrl(null);
                  }}
                  className="text-xs font-extrabold text-emerald-800 hover:text-emerald-950 underline"
                >
                  Forgot PIN? Reset via WhatsApp OTP
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 text-amber-950 space-y-1">
                <p className="font-extrabold flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-amber-600" />
                  WhatsApp OTP PIN Reset
                </p>
                <p>
                  Enter your registered admin phone number to send a 6-digit OTP via WhatsApp.
                </p>
              </div>

              <form onSubmit={handleRequestResetOtp} className="space-y-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    Registered Admin Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="Enter phone number"
                    value={verifyPhoneInput}
                    onChange={(e) => setVerifyPhoneInput(e.target.value)}
                    className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 font-bold"
                  />
                </div>

                <button
                  type="submit"
                  disabled={otpBusy}
                  className="w-full bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 text-amber-300 font-extrabold py-2.5 rounded-xl transition"
                >
                  {otpBusy ? "Sending OTP..." : otpSent ? "Resend OTP" : "Send OTP"}
                </button>
              </form>

              {otpSent && whatsAppOtpUrl && (
                <a
                  href={whatsAppOtpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold py-2.5 px-3 rounded-xl transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Open WhatsApp to View OTP
                </a>
              )}

              {otpSent && (
                <form
                  onSubmit={handleVerifyOtpAndResetPin}
                  className="space-y-3 pt-2 border-t border-stone-200"
                >
                  <div>
                    <label className="block font-bold text-stone-700 mb-1">
                      6-Digit OTP Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="123456"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      className="w-full border border-stone-300 rounded-xl px-3.5 py-2.5 text-center font-black tracking-widest text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">New PIN</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        required
                        placeholder="••••"
                        value={resetNewPin}
                        onChange={(e) => setResetNewPin(e.target.value)}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Confirm PIN</label>
                      <input
                        type="password"
                        inputMode="numeric"
                        required
                        placeholder="••••"
                        value={resetConfirmPin}
                        onChange={(e) => setResetConfirmPin(e.target.value)}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2 font-bold"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={otpBusy}
                    className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-emerald-950 font-black py-3 rounded-xl transition"
                  >
                    {otpBusy ? "Resetting PIN..." : "Verify OTP & Save New PIN"}
                  </button>
                </form>
              )}

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setOtpNotice(null);
                  }}
                  className="text-xs font-bold text-stone-600 hover:text-stone-900 underline"
                >
                  Back to PIN Login
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col">
      {/* Top Operations Ticker */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-emerald-950 text-[11px] sm:text-xs font-extrabold py-1.5 px-3 text-center tracking-wide print:hidden">
        <span>⚡ CHOP2DOOR Operations Desk • Daily Deliveries: 10:00 AM – 7:00 PM</span>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 bg-emerald-950/95 backdrop-blur-md text-white border-b border-emerald-800/80 shadow-lg print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white p-0.5 shadow-md ring-2 ring-amber-400/80 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={LOGO_SRC}
                alt="CHOP2DOOR Cape Coast Market Delivery Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-base sm:text-xl tracking-tight text-white">
                  CHOP<span className="text-amber-400">2</span>DOOR Admin
                </span>
                <span className="hidden sm:inline-flex bg-emerald-800/90 border border-emerald-600/60 text-amber-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  OPS DESK
                </span>
              </div>
              <p className="text-xs text-emerald-200/90">
                {activeOrdersCount} active order(s) • {pendingMomoCount} pending MoMo check
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => loadAllData(true)}
              className="inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 text-emerald-100 text-xs font-bold px-3 py-2 rounded-xl transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setChangePinError(null);
                setCurrentPinInput("");
                setNewPinInput("");
                setConfirmPinInput("");
                setEditAdminPhone(adminPhone);
                setChangePinOpen(true);
              }}
              className="inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 text-amber-300 text-xs font-bold px-3 py-2 rounded-xl transition"
            >
              <KeyRound className="w-3.5 h-3.5" />
              Change PIN
            </button>
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-emerald-950 text-xs font-black px-3 py-2 rounded-xl shadow-xs transition"
            >
              <Unlock className="w-3.5 h-3.5" />
              Lock
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-6xl mx-auto px-4 flex gap-1.5 overflow-x-auto pb-2.5">
          {[
            { id: "orders", label: `Orders (${orders.length})`, icon: ClipboardList },
            { id: "shopping", label: `Market List (${marketShoppingList.length})`, icon: ShoppingCart },
            { id: "catalog", label: `Stock & Prices (${products.length})`, icon: Package },
            { id: "profit", label: "Profit Tracker", icon: TrendingUp },
            { id: "reviews", label: `Reviews (${reviews.length})`, icon: Star },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                  active
                    ? "bg-gradient-to-r from-amber-400 to-amber-500 text-emerald-950 shadow-xs"
                    : "bg-emerald-900/70 text-emerald-100 hover:bg-emerald-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 py-6 space-y-6 flex-1">
        {adminNotice && (
          <div
            className={`rounded-2xl p-3.5 text-xs font-bold flex items-center justify-between gap-2 border print:hidden ${
              adminNotice.type === "error"
                ? "bg-red-50 text-red-800 border-red-200"
                : "bg-emerald-50 text-emerald-900 border-emerald-300"
            }`}
          >
            <span>{adminNotice.text}</span>
            <button type="button" onClick={() => setAdminNotice(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center text-sm text-stone-500">
            Loading operations data...
          </div>
        ) : activeTab === "orders" ? (
          /* ================= ORDERS TAB ================= */
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                {["Active", "All", ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                      statusFilter === st
                        ? "bg-emerald-950 text-amber-300"
                        : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {selectedOrderIds.length > 0 && (
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={handleBulkDeleteOrders}
                    className="inline-flex items-center gap-1 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold px-3 py-2 rounded-xl"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {bulkDeleting ? "Deleting..." : `Delete (${selectedOrderIds.length})`}
                  </button>
                )}
                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search code, name, phone, area..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-9 pr-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
                No orders match the current filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const receiptImg = order.momo_receipt_url || order.payment_screenshot_url;
                  const isSelected = selectedOrderIds.includes(order.id);

                  return (
                    <div
                      key={order.id}
                      className={`bg-white border rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs transition ${
                        isSelected ? "border-emerald-600 ring-2 ring-emerald-500/20" : "border-stone-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3">
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) =>
                              setSelectedOrderIds((prev) =>
                                e.target.checked
                                  ? [...prev, order.id]
                                  : prev.filter((id) => id !== order.id)
                              )
                            }
                            className="mt-1 w-4 h-4 rounded accent-emerald-900"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-black text-base text-emerald-950">
                                {order.order_code}
                              </span>
                              <span
                                className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${statusBadgeStyle(
                                  order.status
                                )}`}
                              >
                                {order.status}
                              </span>
                              <span
                                className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full ${
                                  order.payment_confirmed
                                    ? "bg-emerald-100 text-emerald-900"
                                    : "bg-amber-100 text-amber-900"
                                }`}
                              >
                                {order.payment_confirmed ? "MoMo Verified ✓" : "MoMo Unverified"}
                              </span>
                            </div>
                            <p className="text-xs text-stone-600 mt-1">
                              <strong>{order.customer_name}</strong> • {order.customer_phone} •{" "}
                              <span className="text-emerald-900 font-bold">{order.delivery_zone}</span> •{" "}
                              {order.delivery_window}
                            </p>
                            {order.landmark && (
                              <p className="text-xs text-stone-500 mt-0.5">
                                Landmark: {order.landmark}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-lg font-black text-emerald-950">
                            GH₵ {Number(order.subtotal_ghc).toFixed(2)}
                          </p>
                          <p className="text-[11px] text-stone-400">
                            {new Date(order.created_at).toLocaleString("en-GH", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </p>
                        </div>
                      </div>

                      {/* Items */}
                      <div className="bg-stone-50 border border-stone-200/80 rounded-xl p-3 space-y-1 text-xs">
                        {(order.items_summary || []).map((item, idx) => (
                          <div key={idx} className="flex justify-between gap-2">
                            <span>
                              <strong>{item.quantity}x</strong> {item.productName}{" "}
                              <span className="text-stone-500">
                                ({[item.variety, item.prepService, item.unitLabel]
                                  .filter(Boolean)
                                  .join(" • ")})
                              </span>
                            </span>
                            <span className="font-bold">
                              GH₵ {(Number(item.priceGhc) * Number(item.quantity)).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* MoMo & GPS row */}
                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          {order.momo_transaction_id && (
                            <span className="bg-amber-50 border border-amber-200 text-amber-950 font-bold px-2.5 py-1 rounded-lg">
                              Txn ID: {order.momo_transaction_id}
                            </span>
                          )}
                          {receiptImg && (
                            <button
                              type="button"
                              onClick={() => setPreviewImageUrl(receiptImg)}
                              className="inline-flex items-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-2.5 py-1 rounded-lg"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Receipt
                            </button>
                          )}
                          {order.google_maps_url && (
                            <a
                              href={order.google_maps_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold px-2.5 py-1 rounded-lg"
                            >
                              <MapPin className="w-3.5 h-3.5" />
                              GPS Pin
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={updatingOrderId === order.id}
                            onClick={() => togglePaymentConfirmed(order)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-extrabold transition ${
                              order.payment_confirmed
                                ? "bg-stone-200 hover:bg-stone-300 text-stone-800"
                                : "bg-emerald-700 hover:bg-emerald-800 text-white"
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {order.payment_confirmed ? "Unverify MoMo" : "Confirm MoMo"}
                          </button>

                          <select
                            disabled={updatingOrderId === order.id}
                            value={order.status}
                            onChange={(e) => toggleOrderStatus(order, e.target.value)}
                            className="border border-stone-300 rounded-xl px-2.5 py-1.5 font-bold bg-white"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => copyCustomerTicket(order)}
                            className="inline-flex items-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-2.5 py-1.5 rounded-xl"
                          >
                            {copiedTicketId === order.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy Update
                              </>
                            )}
                          </button>

                          <a
                            href={`https://wa.me/${toGhanaIntlPhone(
                              order.customer_phone
                            )}?text=${encodeURIComponent(buildCustomerUpdateMessage(order))}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-extrabold px-3 py-1.5 rounded-xl"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>

                          <button
                            type="button"
                            disabled={deletingOrderId === order.id}
                            onClick={() => handleDeleteOrder(order)}
                            title="Delete Order"
                            className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2.5 py-1.5 rounded-xl"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : activeTab === "shopping" ? (
          /* ================= AGGREGATED MARKET SHOPPING LIST TAB ================= */
          <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
              <div>
                <h2 className="font-black text-lg text-emerald-950">
                  Aggregated Market Shopping List
                </h2>
                <p className="text-xs text-stone-500">
                  Combined quantities across active orders for Kotokuraba &amp; Abura market runs
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 font-bold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeUnverifiedInList}
                    onChange={(e) => setIncludeUnverifiedInList(e.target.checked)}
                    className="rounded accent-emerald-900"
                  />
                  Include unverified MoMo orders
                </label>

                <button
                  type="button"
                  onClick={copyFormattedMarketList}
                  className="inline-flex items-center gap-1.5 bg-emerald-950 hover:bg-emerald-900 text-amber-300 font-extrabold px-3.5 py-2 rounded-xl"
                >
                  {copiedMarketList ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied List!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy List for WhatsApp
                    </>
                  )}
                </button>
              </div>
            </div>

            {marketShoppingList.length === 0 ? (
              <p className="text-sm text-stone-500 py-8 text-center">
                No active market items to buy right now.
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {marketShoppingList.map((item) => {
                  const checked = !!checkedMarketKeys[item.key];
                  return (
                    <div
                      key={item.key}
                      onClick={() =>
                        setCheckedMarketKeys((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      className={`py-3 px-2 flex items-center justify-between gap-3 cursor-pointer rounded-xl hover:bg-stone-50 ${
                        checked ? "opacity-50 line-through" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {}}
                          className="w-4 h-4 rounded accent-emerald-900"
                        />
                        <div>
                          <p className="font-extrabold text-sm text-stone-900">
                            {item.totalQty}x {item.productName}{" "}
                            <span className="text-emerald-800">({item.unitLabel})</span>
                          </p>
                          <p className="text-xs text-stone-500">
                            {[item.variety, item.prepService].filter(Boolean).join(" • ") ||
                              "Standard prep"}{" "}
                            - Orders: {item.orderCodes.join(", ")}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : activeTab === "catalog" ? (
          /* ================= CATALOG & PRICING TAB ================= */
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter foodstuffs..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-9 pr-3 py-2 text-xs"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowAddProductForm((v) => !v)}
                className="inline-flex items-center gap-1.5 bg-emerald-950 hover:bg-emerald-900 text-amber-300 text-xs font-extrabold px-4 py-2.5 rounded-xl"
              >
                <Plus className="w-4 h-4" />
                Add Foodstuff
              </button>
            </div>

            {showAddProductForm && (
              <form
                onSubmit={handleCreateProduct}
                className="bg-white border border-emerald-300 rounded-2xl p-5 space-y-3 text-xs shadow-xs"
              >
                <h3 className="font-black text-sm text-emerald-950">Add New Market Foodstuff</h3>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Foodstuff Name (e.g. Yellow Maize)"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="Category (e.g. Grains & Cereals)"
                    value={newProdCategory}
                    onChange={(e) => setNewProdCategory(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="Varieties (comma separated)"
                    value={newProdVarieties}
                    onChange={(e) => setNewProdVarieties(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="Prep / Milling options (comma separated)"
                    value={newProdPrepServices}
                    onChange={(e) => setNewProdPrepServices(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Default Unit (e.g. 1 Olonka, 1 Cup)"
                    value={newProdUnitLabel}
                    onChange={(e) => setNewProdUnitLabel(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  />
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="Price GH₵ (e.g. 18.00)"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="border border-stone-300 rounded-xl px-3 py-2"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Short description / note (optional)"
                  value={newProdNotes}
                  onChange={(e) => setNewProdNotes(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2"
                />

                {/* Optional Market Photo Upload */}
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-stone-800 block">
                        Market Photo (Optional)
                      </span>
                      <span className="text-[11px] text-stone-500">
                        Snap at market or pick from gallery—items without photos still display cleanly
                      </span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 font-extrabold px-3 py-2 rounded-xl cursor-pointer transition">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{newProdPhotoFile ? "Change Photo" : "Take / Choose Photo"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleNewProdPhotoChange}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {newProdPhotoPreview && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={newProdPhotoPreview}
                        alt="New product preview"
                        className="w-16 h-16 rounded-xl object-cover border border-stone-200"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-stone-800 truncate">
                          {newProdPhotoFile?.name}
                        </p>
                        <button
                          type="button"
                          onClick={clearNewProdPhoto}
                          className="text-red-600 font-bold hover:underline mt-0.5"
                        >
                          Remove photo
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      clearNewProdPhoto();
                      setShowAddProductForm(false);
                    }}
                    className="px-3 py-2 rounded-xl bg-stone-100 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingProduct}
                    className="px-4 py-2 rounded-xl bg-emerald-950 text-amber-300 font-extrabold"
                  >
                    {creatingProduct ? "Uploading & Saving..." : "Save Foodstuff"}
                  </button>
                </div>
              </form>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              {filteredCatalog.map((product) => {
                const isPhotoBusy = uploadingImageProductId === product.id;

                return (
                  <div
                    key={product.id}
                    className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        {product.image_url ? (
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(product.image_url || null)}
                            title="View full photo"
                            className="w-12 h-12 rounded-xl overflow-hidden border border-stone-200 shrink-0 hover:opacity-90"
                          >
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-stone-100 border border-dashed border-stone-300 flex items-center justify-center text-stone-400 shrink-0">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                        )}

                        <div className="min-w-0">
                          <h3 className="font-black text-base text-stone-900 truncate">
                            {product.name}
                          </h3>
                          <p className="text-[11px] text-stone-500 truncate">
                            {product.category || "General"}
                            {product.varieties?.length ? ` • ${product.varieties.join(", ")}` : ""}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <label className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline cursor-pointer">
                              <Camera className="w-3 h-3" />
                              <span>
                                {isPhotoBusy
                                  ? "Uploading..."
                                  : product.image_url
                                  ? "Change Photo"
                                  : "Add Photo"}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                disabled={isPhotoBusy}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadOrReplaceProductPhoto(product, f);
                                  e.target.value = "";
                                }}
                                className="hidden"
                              />
                            </label>
                            {product.image_url && !isPhotoBusy && (
                              <button
                                type="button"
                                onClick={() => handleRemoveProductPhoto(product)}
                                className="text-[11px] font-bold text-red-600 hover:underline"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={savingProductId === product.id}
                          onClick={() => handleToggleStock(product)}
                          className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                            product.in_stock
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {product.in_stock ? "In Stock" : "Out of Stock"}
                        </button>
                        <button
                          type="button"
                          disabled={deletingProductId === product.id}
                          onClick={() => handleDeleteProduct(product)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Delete Foodstuff"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-stone-100 text-xs">
                      {(product.product_variants || []).map((v) => (
                        <div key={v.id} className="flex items-center justify-between gap-2">
                          <span className="font-bold text-stone-700">{v.unit_label}</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-stone-400">GH₵</span>
                            <input
                              type="number"
                              step="0.01"
                              value={variantPriceEdits[v.id] ?? String(v.price_ghc)}
                              onChange={(e) =>
                                setVariantPriceEdits((prev) => ({
                                  ...prev,
                                  [v.id]: e.target.value,
                                }))
                              }
                              className="w-24 border border-stone-300 rounded-lg px-2 py-1 text-right font-extrabold"
                            />
                            <button
                              type="button"
                              onClick={() => handleDeleteVariant(v.id)}
                              className="p-1 text-stone-400 hover:text-red-600"
                              title="Remove unit"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                      {addingVariantProductId === product.id ? (
                        <div className="flex items-center gap-1.5 pt-1">
                          <input
                            type="text"
                            placeholder="Unit (e.g. 1 Rubber)"
                            value={newVarLabel}
                            onChange={(e) => setNewVarLabel(e.target.value)}
                            className="flex-1 border border-stone-300 rounded-lg px-2.5 py-1"
                          />
                          <input
                            type="number"
                            step="0.01"
                            placeholder="GH₵"
                            value={newVarPrice}
                            onChange={(e) => setNewVarPrice(e.target.value)}
                            className="w-20 border border-stone-300 rounded-lg px-2 py-1"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddVariant(product.id)}
                            className="bg-emerald-900 text-amber-300 font-bold px-2.5 py-1 rounded-lg"
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingVariantProductId(null)}
                            className="text-stone-500 px-1.5"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingVariantProductId(product.id);
                            setNewVarLabel("");
                            setNewVarPrice("");
                          }}
                          className="text-[11px] font-extrabold text-emerald-800 hover:underline"
                        >
                          + Add measurement unit
                        </button>
                      )}
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        disabled={savingProductId === product.id}
                        onClick={() => handleSaveProductPrices(product)}
                        className="inline-flex items-center gap-1.5 bg-emerald-950 hover:bg-emerald-900 text-amber-300 text-xs font-extrabold px-3.5 py-2 rounded-xl"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {savingProductId === product.id ? "Saving..." : "Save Prices"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : activeTab === "profit" ? (
          /* ================= PROFIT TRACKER TAB ================= */
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs print:hidden">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "7d", label: "Last 7 Days" },
                    { id: "30d", label: "Last 30 Days" },
                    { id: "all", label: "All Time" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProfitPeriod(p.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                      profitPeriod === p.id
                        ? "bg-emerald-950 text-amber-300"
                        : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportProfitCsv}
                  className="inline-flex items-center gap-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-extrabold px-3 py-2 rounded-xl"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={handlePrintProfitReport}
                  className="inline-flex items-center gap-1.5 bg-emerald-950 hover:bg-emerald-900 text-amber-300 text-xs font-extrabold px-3 py-2 rounded-xl"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Report
                </button>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <p className="text-[11px] font-bold text-stone-500 uppercase">Gross Collected</p>
                <p className="text-xl font-black text-emerald-950 mt-1">
                  GH₵ {profitSummary.grossCollected.toFixed(2)}
                </p>
              </div>
              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <p className="text-[11px] font-bold text-stone-500 uppercase">Market Stock Cost</p>
                <p className="text-xl font-black text-stone-800 mt-1">
                  GH₵ {profitSummary.totalMarketCost.toFixed(2)}
                </p>
              </div>
              <div className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs">
                <p className="text-[11px] font-bold text-stone-500 uppercase">
                  Milling, Pack &amp; Rider
                </p>
                <p className="text-xl font-black text-stone-800 mt-1">
                  GH₵ {(profitSummary.totalMillingCost + profitSummary.totalRiderFee).toFixed(2)}
                </p>
              </div>
              <div className="bg-emerald-950 text-white rounded-2xl p-4 shadow-md">
                <p className="text-[11px] font-extrabold text-amber-300 uppercase">Net Profit</p>
                <p
                  className={`text-xl font-black mt-1 ${
                    profitSummary.netProfit >= 0 ? "text-emerald-300" : "text-red-300"
                  }`}
                >
                  GH₵ {profitSummary.netProfit.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Per-Order Expense Breakdown */}
            <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-stone-100 text-stone-600 uppercase text-[10px] font-extrabold">
                    <tr>
                      <th className="py-3 px-3">Order</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3 text-right">Paid</th>
                      <th className="py-3 px-3 text-right">Market Cost</th>
                      <th className="py-3 px-3 text-right">Milling/Pack</th>
                      <th className="py-3 px-3 text-right">Rider Fee</th>
                      <th className="py-3 px-3 text-right">Net</th>
                      <th className="py-3 px-3 text-right print:hidden">Save</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {profitOrders.map((o) => {
                      const draft = expenseEdits[o.id] || {
                        market: "0",
                        milling: "0",
                        rider: "0",
                      };
                      const market = Number(draft.market) || 0;
                      const milling = Number(draft.milling) || 0;
                      const rider = Number(draft.rider) || 0;
                      const net = Number(o.subtotal_ghc || 0) - (market + milling + rider);

                      return (
                        <tr key={o.id}>
                          <td className="py-2.5 px-3 font-extrabold text-emerald-950">
                            {o.order_code}
                          </td>
                          <td className="py-2.5 px-3">{o.customer_name}</td>
                          <td className="py-2.5 px-3 text-right font-bold">
                            {Number(o.subtotal_ghc || 0).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              step="0.01"
                              value={draft.market}
                              onChange={(e) =>
                                setExpenseEdits((prev) => ({
                                  ...prev,
                                  [o.id]: { ...draft, market: e.target.value },
                                }))
                              }
                              className="w-20 border border-stone-300 rounded-lg px-2 py-1 text-right"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              step="0.01"
                              value={draft.milling}
                              onChange={(e) =>
                                setExpenseEdits((prev) => ({
                                  ...prev,
                                  [o.id]: { ...draft, milling: e.target.value },
                                }))
                              }
                              className="w-20 border border-stone-300 rounded-lg px-2 py-1 text-right"
                            />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input
                              type="number"
                              step="0.01"
                              value={draft.rider}
                              onChange={(e) =>
                                setExpenseEdits((prev) => ({
                                  ...prev,
                                  [o.id]: { ...draft, rider: e.target.value },
                                }))
                              }
                              className="w-20 border border-stone-300 rounded-lg px-2 py-1 text-right"
                            />
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-black ${
                              net >= 0 ? "text-emerald-700" : "text-red-600"
                            }`}
                          >
                            {net.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-right print:hidden">
                            <button
                              type="button"
                              disabled={savingExpenseId === o.id}
                              onClick={() => handleSaveOrderExpenses(o)}
                              className="bg-emerald-950 hover:bg-emerald-900 text-amber-300 font-bold px-2.5 py-1 rounded-lg"
                            >
                              {savingExpenseId === o.id ? "..." : "Save"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : (
          /* ================= CUSTOMER REVIEWS TAB ================= */
          <section className="space-y-4">
            <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "all", label: `All (${reviews.length})` },
                    { id: "visible", label: `Visible (${reviews.filter((r) => r.is_visible).length})` },
                    { id: "hidden", label: `Hidden (${reviews.filter((r) => !r.is_visible).length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setReviewFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold ${
                      reviewFilter === f.id
                        ? "bg-emerald-950 text-amber-300"
                        : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search reviewer, comment, order..."
                  value={reviewSearch}
                  onChange={(e) => setReviewSearch(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-9 pr-3 py-2 text-xs"
                />
              </div>
            </div>

            {filteredReviews.length === 0 ? (
              <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
                No customer reviews found.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {filteredReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white border border-stone-200 rounded-2xl p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-sm text-stone-900">
                            {rev.customer_name}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              rev.is_visible
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-stone-200 text-stone-600"
                            }`}
                          >
                            {rev.is_visible ? "Shown on Store" : "Hidden"}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500">
                          {rev.delivery_zone || "Cape Coast"}
                          {rev.order_code ? ` • Order ${rev.order_code}` : ""} •{" "}
                          {new Date(rev.created_at).toLocaleDateString("en-GH")}
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating
                                ? "fill-amber-400 text-amber-400"
                                : "fill-stone-200 text-stone-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-stone-700 bg-stone-50 border border-stone-200/70 rounded-xl p-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>

                    <div className="flex items-center justify-end gap-2 text-xs">
                      <button
                        type="button"
                        disabled={busyReviewId === rev.id}
                        onClick={() => handleToggleReviewVisibility(rev)}
                        className="inline-flex items-center gap-1 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold px-3 py-1.5 rounded-xl"
                      >
                        {rev.is_visible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            Show on Store
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={busyReviewId === rev.id}
                        onClick={() => handleDeleteReview(rev)}
                        className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-700 font-bold px-3 py-1.5 rounded-xl"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Admin Footer Matching Customer Page */}
      <footer className="bg-emerald-950 text-emerald-100 border-t border-emerald-900 mt-12 print:hidden">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <div className="w-9 h-9 rounded-full bg-white p-0.5 shadow-sm ring-1 ring-amber-400/70 overflow-hidden shrink-0 hidden sm:flex items-center justify-center">
              <img
                src={LOGO_SRC}
                alt="CHOP2DOOR Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div>
              <span className="font-black text-sm text-white">
                CHOP<span className="text-amber-400">2</span>DOOR
              </span>{" "}
              <span className="text-emerald-300/80">
                - Cape Coast Operations &amp; Profit Desk (10:00 AM – 7:00 PM)
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1 rounded-full text-[11px] text-emerald-200">
            <span>Powered &amp; Engineered by</span>
            <strong className="text-amber-300 font-extrabold">JamilTech</strong>
          </span>
        </div>
      </footer>

      {/* Receipt / Product Photo Preview Modal */}
      {previewImageUrl && (
        <div
          onClick={() => setPreviewImageUrl(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between">
              <span className="font-bold text-xs">Photo Preview</span>
              <button
                type="button"
                onClick={() => setPreviewImageUrl(null)}
                className="p-1 rounded-lg hover:bg-emerald-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-stone-100 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewImageUrl}
                alt="Photo preview"
                className="max-h-[68vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Change PIN & Admin Phone Modal */}
      {changePinOpen && (
        <div
          onClick={() => setChangePinOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-sm w-full overflow-hidden shadow-2xl"
          >
            <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between">
              <span className="font-bold text-xs">Change Admin PIN &amp; OTP Number</span>
              <button
                type="button"
                onClick={() => setChangePinOpen(false)}
                className="p-1 rounded-lg hover:bg-emerald-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePinSubmit} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Current PIN</label>
                <input
                  type="password"
                  required
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  New PIN (leave blank to keep current)
                </label>
                <input
                  type="password"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Confirm New PIN</label>
                <input
                  type="password"
                  value={confirmPinInput}
                  onChange={(e) => setConfirmPinInput(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Admin OTP WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={editAdminPhone}
                  onChange={(e) => setEditAdminPhone(e.target.value)}
                  className="w-full border border-stone-300 rounded-xl px-3 py-2 font-bold"
                />
              </div>

              {changePinError && (
                <p className="text-red-600 font-bold">{changePinError}</p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setChangePinOpen(false)}
                  className="px-3 py-2 rounded-xl bg-stone-100 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changingPin}
                  className="px-4 py-2 rounded-xl bg-emerald-950 text-amber-300 font-extrabold"
                >
                  {changingPin ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
