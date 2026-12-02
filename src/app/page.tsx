"use client";

import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  ShoppingBag,
  Search,
  MapPin,
  Phone,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  Scale,
  Clock,
  ShieldCheck,
  Navigation,
  Upload,
  ExternalLink,
  X,
  Copy,
  Check,
  RotateCcw,
  PackageSearch,
  HelpCircle,
  MessageCircle,
  ChevronRight,
  Share2,
  Download,
  Printer,
  FileText,
} from "lucide-react";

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
  notes: string | null;
  in_stock: boolean;
  product_variants: Variant[];
};

type CartItem = {
  key: string;
  productId: number;
  productName: string;
  variety: string;
  prepService: string;
  variantId: number;
  unitLabel: string;
  priceGhc: number;
  quantity: number;
};

type SavedCustomerProfile = {
  customerName: string;
  customerPhone: string;
  deliveryZone: string;
  landmark: string;
  deliveryNote?: string;
  substitutionPref?: string;
  deliveryWindow: string;
  lastOrderItems?: CartItem[];
  lastOrderCode?: string;
};

type TrackedOrderResult = {
  order_code: string;
  customer_name: string;
  customer_phone?: string;
  delivery_zone: string;
  landmark?: string | null;
  delivery_window: string;
  subtotal_ghc: number;
  status: string;
  payment_confirmed: boolean;
  momo_transaction_id?: string | null;
  created_at?: string;
  items_summary?: Array<{
    productName: string;
    variety?: string;
    prepService?: string;
    unitLabel: string;
    priceGhc: number;
    quantity: number;
  }>;
};

const CAPE_COAST_ZONES = [
  "UCC (Old & New Site)",
  "Science / Amamoma",
  "Abura",
  "Kakumdo",
  "Esuekyir",
  "Ankaful",
  "Effutu",
  "C/Poly Areas",
  "Kotokuraba / Town",
  "Moree",
  "Pedu / Aboom",
  "Ola / Greenhill",
];

const MEASUREMENT_GUIDE = [
  {
    unit: "Half Cup",
    approx: "~125g – 150g",
    idealFor: "Single meal portion, spices, groundnut paste, or small top-ups",
    image: "/images/unit-half-cup.jpg",
  },
  {
    unit: "1 Cup (Standard Milk Tin / Margarine Cup)",
    approx: "~250g – 300g",
    idealFor: "1–2 servings of rice, beans, gari, maize, or millet",
    image: "/images/unit-cup.jpg",
  },
  {
    unit: "1 Olunka (Standard Market Tin)",
    approx: "~2.2kg – 2.5kg (~8–9 cups)",
    idealFor: "Weekly household cooking for small families",
    image: "/images/unit-olunka.jpg",
  },
  {
    unit: "1 Rubber (Paint Bucket / Gallon)",
    approx: "~4.5kg – 5kg (~2 Olunkas)",
    idealFor: "Bulk monthly pantry stocking & family meal prep",
    image: "/images/unit-rubber.jpg",
  },
];

const FAQ_ITEMS = [
  {
    q: "How fresh are the foodstuffs and milled powders?",
    a: "All grains, beans, dried fish, and tubers are sourced the very same day from Kotokuraba and Abura markets in Cape Coast. Custom corn, millet, and wheat milling is done fresh right before evening dispatch.",
  },
  {
    q: "What are your order cut-off and delivery hours?",
    a: "We operate Monday to Saturday, 7:00 AM – 8:00 PM. Orders placed and confirmed via MoMo before 3:30 PM qualify for same-day afternoon/evening delivery (4:00 PM – 8:00 PM).",
  },
  {
    q: "How do I confirm my MoMo payment?",
    a: "Send your total to 053 046 2111 (Uzain enterprise/Fazerat Khadijah Abubakar), enter your Transaction ID or upload a screenshot at checkout, and click 'Send Order & Receipt on WhatsApp' to notify our desk immediately.",
  },
  {
    q: "What if an item is unavailable or I am unhappy with quality?",
    a: "If any item runs out at the market, we follow your checkout substitution preference—either calling/WhatsApping you first or swapping with the closest variety and adjusting your balance.",
  },
];

const STORAGE_KEY = "chop2door_customer_profile_v1";
const MOMO_NUMBER = "053 046 2111";
const MOMO_RAW_NUMBER = "0530462111";
const MOMO_NAME = "Uzain enterprise/Fazerat Khadijah Abubakar";
const WHATSAPP_NUMBER = "233506680765";
const SUPPORT_PHONE_DISPLAY = "050 668 0765";
const STORE_URL = "https://chop2door-market.vercel.app";

export default function StorefrontPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Per-product selection state
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<Record<number, number>>({});
  const [selectedVarietyByProduct, setSelectedVarietyByProduct] = useState<Record<number, string>>({});
  const [selectedPrepByProduct, setSelectedPrepByProduct] = useState<Record<number, string>>({});

  // Cart & Checkout state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryZone, setDeliveryZone] = useState(CAPE_COAST_ZONES[0]);
  const [landmark, setLandmark] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [substitutionPref, setSubstitutionPref] = useState("Call / WhatsApp me first");
  const [deliveryWindow, setDeliveryWindow] = useState("4:00 PM - 6:00 PM");
  const [momoTxnId, setMomoTxnId] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [copiedMomo, setCopiedMomo] = useState(false);

  // Saved customer profile & Order Again
  const [savedProfile, setSavedProfile] = useState<SavedCustomerProfile | null>(null);
  const [reorderNotice, setReorderNotice] = useState<string | null>(null);

  // Live Order Tracker & Digital Receipt modal state
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackCode, setTrackCode] = useState("");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrderResult | null>(null);

  // Shareable Promo Flyer modal state
  const [promoOpen, setPromoOpen] = useState(false);
  const [copiedPromoText, setCopiedPromoText] = useState(false);

  // GPS Coordinates
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Order Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<{
    orderCode: string;
    total: number;
    whatsappUrl: string;
  } | null>(null);

  // Load saved customer profile from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: SavedCustomerProfile = JSON.parse(raw);
        setSavedProfile(parsed);
        if (parsed.customerName) setCustomerName(parsed.customerName);
        if (parsed.customerPhone) {
          setCustomerPhone(parsed.customerPhone);
          setTrackPhone(parsed.customerPhone);
        }
        if (parsed.deliveryZone && CAPE_COAST_ZONES.includes(parsed.deliveryZone)) {
          setDeliveryZone(parsed.deliveryZone);
        }
        if (parsed.landmark) setLandmark(parsed.landmark);
        if (parsed.deliveryNote) setDeliveryNote(parsed.deliveryNote);
        if (parsed.substitutionPref) setSubstitutionPref(parsed.substitutionPref);
        if (parsed.deliveryWindow) setDeliveryWindow(parsed.deliveryWindow);
        if (parsed.lastOrderCode) setTrackCode(parsed.lastOrderCode);
      }
    } catch {
      // Ignore storage read issues
    }
  }, []);

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("products")
        .select("*, product_variants(*)")
        .order("name");

      if (data) {
        setProducts(data);
        const defaultVariants: Record<number, number> = {};
        const defaultVarieties: Record<number, string> = {};
        const defaultPreps: Record<number, string> = {};

        data.forEach((p: Product) => {
          const sortedVars = [...(p.product_variants || [])].sort(
            (a, b) => a.price_ghc - b.price_ghc
          );
          if (sortedVars.length > 0) {
            defaultVariants[p.id] = sortedVars[0].id;
          }
          if (p.varieties && p.varieties.length > 0) {
            defaultVarieties[p.id] = p.varieties[0];
          }
          if (p.prep_services && p.prep_services.length > 0) {
            defaultPreps[p.id] = p.prep_services[0];
          }
        });

        setSelectedVariantByProduct(defaultVariants);
        setSelectedVarietyByProduct(defaultVarieties);
        setSelectedPrepByProduct(defaultPreps);
      }
      setLoading(false);
    };

    loadProducts();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    products.forEach((p) => {
      if (p.category && p.category.trim()) {
        set.add(p.category.trim());
      }
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory =
        selectedCategory === "All" || (p.category || "").trim() === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q) ||
        (p.varieties || []).some((v) => v.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const addToCart = (product: Product) => {
    const sortedVars = [...(product.product_variants || [])].sort(
      (a, b) => a.price_ghc - b.price_ghc
    );
    const chosenVariantId = selectedVariantByProduct[product.id] ?? sortedVars[0]?.id;
    const variant = sortedVars.find((v) => v.id === chosenVariantId) || sortedVars[0];
    if (!variant) return;

    const variety = selectedVarietyByProduct[product.id] || "";
    const prepService = selectedPrepByProduct[product.id] || "";
    const key = `${product.id}-${variant.id}-${variety}-${prepService}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          productName: product.name,
          variety,
          prepService,
          variantId: variant.id,
          unitLabel: variant.unit_label,
          priceGhc: Number(variant.price_ghc),
          quantity: 1,
        },
      ];
    });
  };

  const handleOrderAgain = () => {
    if (!savedProfile?.lastOrderItems || savedProfile.lastOrderItems.length === 0) return;

    const refreshedItems: CartItem[] = savedProfile.lastOrderItems.map((savedItem) => {
      const liveProd = products.find((p) => p.id === savedItem.productId);
      const liveVar = liveProd?.product_variants?.find((v) => v.id === savedItem.variantId);
      return {
        ...savedItem,
        priceGhc: liveVar ? Number(liveVar.price_ghc) : savedItem.priceGhc,
      };
    });

    setCart(refreshedItems);
    setCompletedOrder(null);
    setCartOpen(true);
    setReorderNotice("Previous basket loaded! Review items and submit.");
    setTimeout(() => setReorderNotice(null), 4000);
  };

  const handleCopyMomo = async () => {
    try {
      await navigator.clipboard.writeText(MOMO_RAW_NUMBER);
      setCopiedMomo(true);
      setTimeout(() => setCopiedMomo(false), 2500);
    } catch {
      const el = document.createElement("textarea");
      el.value = MOMO_RAW_NUMBER;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopiedMomo(true);
      setTimeout(() => setCopiedMomo(false), 2500);
    }
  };

  const promoShareMessage =
    `🛒 *CHOP2DOOR Cape Coast — Fresh Market & Milling Delivered After Work!*\n\n` +
    `Busy at work or lectures in UCC, Abura, Kakumdo, Effutu, or Kotokuraba? Order clean Ghanaian grains, beans, gari, dried fish, tubers & freshly milled corn/millet powders in Cups, Olunkas, and Rubbers—delivered straight to your doorstep (4 PM – 8 PM).\n\n` +
    `👉 Order online now: ${STORE_URL}\n` +
    `📞 WhatsApp Desk: ${SUPPORT_PHONE_DISPLAY}`;

  const handleCopyPromoText = async () => {
    try {
      await navigator.clipboard.writeText(promoShareMessage);
      setCopiedPromoText(true);
      setTimeout(() => setCopiedPromoText(false), 2500);
    } catch {
      // Ignore clipboard fallback error
    }
  };

  const handleDownloadPromoFlyer = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Emerald background
    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, "#064e3b");
    grad.addColorStop(0.55, "#065f46");
    grad.addColorStop(1, "#022c22");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Gold border frame
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 14;
    ctx.strokeRect(42, 42, 996, 1266);

    // Top badge
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(90, 95, 310, 56);
    ctx.fillStyle = "#022c22";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.fillText("CAPE COAST MARKET", 112, 133);

    // Brand Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 94px Arial, sans-serif";
    ctx.fillText("CHOP2DOOR", 90, 255);

    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 36px Arial, sans-serif";
    ctx.fillText("Fresh Market Foodstuffs & Custom Milling", 90, 312);

    // Headline
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 46px Arial, sans-serif";
    ctx.fillText("Close from work late? Skip the market", 90, 420);
    ctx.fillText("stress—we shop, mill & deliver to you!", 90, 480);

    // Feature bullets box
    ctx.fillStyle = "rgba(2, 44, 34, 0.78)";
    ctx.fillRect(90, 540, 900, 420);
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 3;
    ctx.strokeRect(90, 540, 900, 420);

    const bullets = [
      "✓ Grains, Beans, Gari, Tubers, Dried Fish & Oils",
      "✓ Accurate Cups, Olunkas & Rubbers",
      "✓ Freshly Milled Corn, Millet & Tombrown",
      "✓ Evening Delivery Slots: 4:00 PM – 8:00 PM",
      "✓ UCC • Abura • Kakumdo • Effutu • Moree",
    ];
    ctx.fillStyle = "#ecfdf5";
    ctx.font = "bold 34px Arial, sans-serif";
    bullets.forEach((line, i) => {
      ctx.fillText(line, 130, 615 + i * 74);
    });

    // Bottom CTA card
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(90, 1015, 900, 225);

    ctx.fillStyle = "#022c22";
    ctx.font = "900 34px Arial, sans-serif";
    ctx.fillText("ORDER ONLINE (CUT-OFF: 3:30 PM DAILY)", 130, 1080);

    ctx.font = "bold 36px Arial, sans-serif";
    ctx.fillText("chop2door-market.vercel.app", 130, 1140);

    ctx.font = "bold 32px Arial, sans-serif";
    ctx.fillText(`WhatsApp / Call: ${SUPPORT_PHONE_DISPLAY}`, 130, 1198);

    const link = document.createElement("a");
    link.download = "CHOP2DOOR-Cape-Coast-Promo.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const updateCartQuantity = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotalGhc = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceGhc * item.quantity, 0),
    [cart]
  );

  const captureGpsLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("GPS is not supported by this browser.");
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setGpsLoading(false);
      },
      () => {
        setGpsError("Could not capture GPS pin. Please allow location access or enter a landmark.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = trackCode.trim().toUpperCase();
    const cleanPhone = trackPhone.replace(/\s+/g, "").trim();

    if (!cleanCode || !cleanPhone) {
      setTrackError("Please enter both your Order Code (e.g. C2D-1234) and Phone Number.");
      return;
    }

    setTrackLoading(true);
    setTrackError(null);
    setTrackedOrder(null);

    const { data, error } = await supabase
      .from("orders")
      .select(
        "order_code, customer_name, customer_phone, delivery_zone, landmark, delivery_window, subtotal_ghc, status, payment_confirmed, momo_transaction_id, created_at, items_summary"
      )
      .ilike("order_code", cleanCode)
      .limit(5);

    setTrackLoading(false);

    if (error) {
      setTrackError("Unable to check order status right now. Please try again or message us on WhatsApp.");
      return;
    }

    const matched = (data || []).find(
      (row) => row.customer_phone && row.customer_phone.replace(/\s+/g, "").endsWith(cleanPhone.slice(-9))
    );

    if (!matched) {
      setTrackError("No matching order found. Check your Order Code and Phone Number and try again.");
      return;
    }

    setTrackedOrder(matched as TrackedOrderResult);
  };

  const handlePrintReceipt = () => {
    if (!trackedOrder) return;
    const printWindow = window.open("", "_blank", "width=460,height=720");
    if (!printWindow) {
      window.print();
      return;
    }

    const itemRows = (trackedOrder.items_summary || [])
      .map(
        (item) => `
        <tr>
          <td style="padding:6px 0;border-bottom:1px dashed #d6d3d1;">
            <strong>${item.productName}</strong><br/>
            <span style="font-size:11px;color:#57534e;">
              ${[item.variety, item.prepService, item.unitLabel].filter(Boolean).join(" • ")} × ${item.quantity}
            </span>
          </td>
          <td style="padding:6px 0;border-bottom:1px dashed #d6d3d1;text-align:right;font-weight:700;">
            GH₵ ${(Number(item.priceGhc) * Number(item.quantity)).toFixed(2)}
          </td>
        </tr>`
      )
      .join("");

    const formattedDate = trackedOrder.created_at
      ? new Date(trackedOrder.created_at).toLocaleString("en-GH", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : new Date().toLocaleDateString("en-GH");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>CHOP2DOOR Receipt - ${trackedOrder.order_code}</title>
        </head>
        <body style="font-family:Arial,sans-serif;max-width:380px;margin:20px auto;color:#1c1917;padding:16px;border:1px solid #d6d3d1;border-radius:12px;">
          <div style="text-align:center;border-bottom:2px solid #064e3b;padding-bottom:12px;margin-bottom:12px;">
            <div style="background:#064e3b;color:#fbbf24;display:inline-block;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:900;">CAPE COAST</div>
            <h2 style="margin:6px 0 2px;color:#064e3b;font-size:20px;">CHOP2DOOR</h2>
            <p style="margin:0;font-size:11px;color:#57534e;">Digital Customer Receipt</p>
          </div>

          <div style="font-size:12px;line-height:1.6;margin-bottom:12px;">
            <div><strong>Order Code:</strong> ${trackedOrder.order_code}</div>
            <div><strong>Date:</strong> ${formattedDate}</div>
            <div><strong>Customer:</strong> ${trackedOrder.customer_name}</div>
            <div><strong>Area:</strong> ${trackedOrder.delivery_zone}</div>
            ${trackedOrder.landmark ? `<div><strong>Notes:</strong> ${trackedOrder.landmark}</div>` : ""}
            <div><strong>Delivery Slot:</strong> ${trackedOrder.delivery_window}</div>
            <div><strong>Status:</strong> ${trackedOrder.status}</div>
          </div>

          <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:12px;">
            <thead>
              <tr style="border-bottom:1px solid #1c1917;text-align:left;">
                <th style="padding-bottom:4px;">Item</th>
                <th style="padding-bottom:4px;text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${itemRows || `<tr><td colspan="2">Order items recorded</td></tr>`}
            </tbody>
          </table>

          <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:900;background:#ecfdf5;padding:10px;border-radius:8px;color:#064e3b;">
            <span>TOTAL PAID / DUE</span>
            <span>GH₵ ${Number(trackedOrder.subtotal_ghc).toFixed(2)}</span>
          </div>

          <p style="font-size:10px;color:#57534e;text-align:center;margin-top:14px;line-height:1.5;">
            MoMo Merchant: ${MOMO_NAME} (${MOMO_NUMBER})<br/>
            WhatsApp Support: ${SUPPORT_PHONE_DISPLAY} • Thank you for shopping with CHOP2DOOR!
          </p>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setSubmitError("Please enter your full name and phone number.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const orderCode = `C2D-${Math.floor(1000 + Math.random() * 9000)}`;
    let uploadedScreenshotUrl: string | null = null;

    if (screenshotFile) {
      const fileExt = screenshotFile.name.split(".").pop() || "jpg";
      const filePath = `${orderCode}-${Date.now()}.${fileExt}`;
      const { error: uploadErr } = await supabase.storage
        .from("payment-screenshots")
        .upload(filePath, screenshotFile);

      if (!uploadErr) {
        const { data: publicUrlData } = supabase.storage
          .from("payment-screenshots")
          .getPublicUrl(filePath);
        uploadedScreenshotUrl = publicUrlData?.publicUrl || null;
      }
    }

    const googleMapsUrl =
      latitude !== null && longitude !== null
        ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${landmark ? landmark + ", " : ""}${deliveryZone}, Cape Coast, Ghana`
          )}`;

    const combinedLandmarkAndNotes = [
      landmark.trim(),
      deliveryNote.trim() ? `Note: ${deliveryNote.trim()}` : "",
      `If out of stock: ${substitutionPref}`,
    ]
      .filter(Boolean)
      .join(" | ");

    const itemsSummary = cart.map((item) => ({
      productName: item.productName,
      variety: item.variety || undefined,
      prepService: item.prepService || undefined,
      unitLabel: item.unitLabel,
      priceGhc: item.priceGhc,
      quantity: item.quantity,
    }));

    const { error } = await supabase.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      delivery_zone: deliveryZone,
      landmark: combinedLandmarkAndNotes || null,
      delivery_window: deliveryWindow,
      items_summary: itemsSummary,
      subtotal_ghc: subtotalGhc,
      status: "Awaiting MoMo Verification",
      momo_transaction_id: momoTxnId.trim() || null,
      payment_screenshot_url: uploadedScreenshotUrl,
      payment_confirmed: false,
      latitude,
      longitude,
      google_maps_url: googleMapsUrl,
    });

    setSubmitting(false);

    if (error) {
      setSubmitError(`Could not submit order: ${error.message}`);
      return;
    }

    // Persist customer details, delivery notes & last basket in localStorage
    const updatedProfile: SavedCustomerProfile = {
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      deliveryZone,
      landmark: landmark.trim(),
      deliveryNote: deliveryNote.trim(),
      substitutionPref,
      deliveryWindow,
      lastOrderItems: cart,
      lastOrderCode: orderCode,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProfile));
      setSavedProfile(updatedProfile);
      setTrackCode(orderCode);
      setTrackPhone(customerPhone.trim());
    } catch {
      // Ignore storage write errors
    }

    const lines = cart
      .map(
        (item) =>
          `• ${item.productName}${item.variety ? ` (${item.variety})` : ""}${ item.prepService ? ` [${item.prepService}]` : ""
          } - ${item.unitLabel} x${item.quantity} = GH₵ ${(item.priceGhc * item.quantity).toFixed(2)}`
      )
      .join("\n");

    const whatsappMessage = encodeURIComponent(
      `Hello CHOP2DOOR! I just placed order *${orderCode}*.\n\n` +
        `*Name:* ${customerName.trim()}\n` +
        `*Phone:* ${customerPhone.trim()}\n` +
        `*Area:* ${deliveryZone}${landmark.trim() ? ` (${landmark.trim()})` : ""}\n` +
        `${deliveryNote.trim() ? `*Delivery Note:* ${deliveryNote.trim()}\n` : ""}` +
        `*If Out of Stock:* ${substitutionPref}\n` +
        `*Delivery Window:* ${deliveryWindow}\n` +
        `*GPS Pin:* ${googleMapsUrl}\n\n` +
        `*Items:*\n${lines}\n\n` +
        `*Total:* GH₵ ${subtotalGhc.toFixed(2)}\n` +
        `*MoMo Txn ID:* ${momoTxnId.trim() || "Sending screenshot here"}`
    );

    setCompletedOrder({
      orderCode,
      total: subtotalGhc,
      whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`,
    });
    setCart([]);
    setMomoTxnId("");
    setScreenshotFile(null);
  };

  const getStatusStepIndex = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes("delivered") || s.includes("complete")) return 3;
    if (s.includes("out for delivery") || s.includes("dispatch") || s.includes("rider")) return 2;
    if (s.includes("shopping") || s.includes("milling") || s.includes("confirmed") || s.includes("verified")) return 1;
    return 0;
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col pb-20 sm:pb-0">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-emerald-900 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 text-emerald-950 font-black text-[10px] sm:text-xs px-2 py-0.5 rounded shrink-0">
                CAPE COAST
              </span>
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight truncate">
                CHOP2DOOR
              </h1>
            </div>
            <p className="text-[11px] sm:text-xs text-emerald-200 truncate">
              Fresh market foodstuffs & custom milling delivered after work
            </p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPromoOpen(true)}
              title="Share CHOP2DOOR Flyer & Status"
              className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 border border-emerald-600/80 text-emerald-50 font-bold text-xs px-2.5 sm:px-3 py-2.5 rounded-xl transition"
            >
              <Share2 className="w-4 h-4 text-amber-300" />
              <span className="hidden md:inline">Share</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTrackedOrder(null);
                setTrackError(null);
                setTrackOpen(true);
              }}
              className="flex items-center
