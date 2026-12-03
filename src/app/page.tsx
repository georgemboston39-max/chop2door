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
  Sparkles,
  Truck,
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
  image_url?: string | null;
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

const ZONE_DELIVERY_FEES: Record<string, number> = {
  "Kotokuraba / Town": 10,
  "Abura": 10,
  "Pedu / Aboom": 10,
  "UCC (Old & New Site)": 15,
  "Science / Amamoma": 15,
  "Ola / Greenhill": 15,
  "Kakumdo": 15,
  "C/Poly Areas": 15,
  "Esuekyir": 20,
  "Effutu": 20,
  "Ankaful": 20,
  "Moree": 20,
};

const CAPE_COAST_ZONES = Object.keys(ZONE_DELIVERY_FEES);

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
  const [deliveryZone, setDeliveryZone] = useState("UCC (Old & New Site)");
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

  const isBundleProduct = (p: Product) => {
    const cat = (p.category || "").toLowerCase();
    const name = p.name.toLowerCase();
    return cat.includes("box") || cat.includes("bundle") || cat.includes("combo") || name.includes("box");
  };

  const featuredBundles = useMemo(() => {
    return products.filter(isBundleProduct);
  }, [products]);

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

    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, "#064e3b");
    grad.addColorStop(0.55, "#065f46");
    grad.addColorStop(1, "#022c22");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 14;
    ctx.strokeRect(42, 42, 996, 1266);

    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(90, 95, 310, 56);
    ctx.fillStyle = "#022c22";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.fillText("CAPE COAST MARKET", 112, 133);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 94px Arial, sans-serif";
    ctx.fillText("CHOP2DOOR", 90, 255);

    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 36px Arial, sans-serif";
    ctx.fillText("Fresh Market Foodstuffs & Custom Milling", 90, 312);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 46px Arial, sans-serif";
    ctx.fillText("Close from work late? Skip the market", 90, 420);
    ctx.fillText("stress—we shop, mill & deliver to you!", 90, 480);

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

  const foodSubtotalGhc = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceGhc * item.quantity, 0),
    [cart]
  );

  const deliveryFeeGhc = useMemo(
    () => (cart.length > 0 ? ZONE_DELIVERY_FEES[deliveryZone] ?? 15 : 0),
    [cart.length, deliveryZone]
  );

  const grandTotalGhc = useMemo(
    () => foodSubtotalGhc + deliveryFeeGhc,
    [foodSubtotalGhc, deliveryFeeGhc]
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

    const itemsSummary = [
      ...cart.map((item) => ({
        productName: item.productName,
        variety: item.variety || undefined,
        prepService: item.prepService || undefined,
        unitLabel: item.unitLabel,
        priceGhc: item.priceGhc,
        quantity: item.quantity,
      })),
      {
        productName: "Rider Delivery Fee",
        unitLabel: deliveryZone,
        priceGhc: deliveryFeeGhc,
        quantity: 1,
      },
    ];

    const { error } = await supabase.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      delivery_zone: `${deliveryZone} (GH₵ ${deliveryFeeGhc.toFixed(0)} Delivery)`,
      landmark: combinedLandmarkAndNotes || null,
      delivery_window: deliveryWindow,
      items_summary: itemsSummary,
      subtotal_ghc: grandTotalGhc,
      rider_fee_ghc: deliveryFeeGhc,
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
          `• ${item.productName}${item.variety ? ` (${item.variety})` : ""}${
            item.prepService ? ` [${item.prepService}]` : ""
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
        `*Items:*\n${lines}\n` +
        `• Rider Delivery (${deliveryZone}) = GH₵ ${deliveryFeeGhc.toFixed(2)}\n\n` +
        `*Grand Total:* GH₵ ${grandTotalGhc.toFixed(2)}\n` +
        `*MoMo Txn ID:* ${momoTxnId.trim() || "Sending screenshot here"}`
    );

    setCompletedOrder({
      orderCode,
      total: grandTotalGhc,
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
    <div className="min-h-screen chop2door-market-bg text-stone-900 flex flex-col pb-20 sm:pb-0">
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
              className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 border border-emerald-600/80 text-emerald-50 font-bold text-xs px-2.5 sm:px-3 py-2.5 rounded-xl transition"
            >
              <PackageSearch className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">Track / Receipt</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl shadow transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Basket ({cartCount})</span>
              {foodSubtotalGhc > 0 && (
                <span className="hidden md:inline bg-emerald-950 text-amber-300 text-xs px-2 py-0.5 rounded-md">
                  GH₵ {grandTotalGhc.toFixed(2)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Returning Customer "Order Again" Banner */}
      {savedProfile && savedProfile.lastOrderItems && savedProfile.lastOrderItems.length > 0 && (
        <div className="bg-amber-100 border-b border-amber-300 px-4 py-2.5">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-950">
              <RotateCcw className="w-4 h-4 text-emerald-800 shrink-0" />
              <span>
                Welcome back, <strong>{savedProfile.customerName}</strong>! Reorder your last{" "}
                {savedProfile.lastOrderItems.length} item(s) to{" "}
                <strong>{savedProfile.deliveryZone}</strong> in one tap.
              </span>
            </div>
            <button
              type="button"
              onClick={handleOrderAgain}
              className="bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-extrabold px-3 py-1.5 rounded-lg text-xs transition shrink-0"
            >
              Order Again ({savedProfile.lastOrderItems.reduce((s, i) => s + i.quantity, 0)} items)
            </button>
          </div>
        </div>
      )}

      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white px-4 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-3">
            <span className="inline-block bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold px-3 py-1 rounded-full">
              Built for Busy Workers in Cape Coast • Same-Day Cut-Off: 3:30 PM
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Close from work late? Your market shopping & milling arrives at your doorstep.
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl leading-relaxed">
              Order authentic Ghanaian grains, beans, gari, tubers, dried fish, oils, and freshly
              milled corn/millet/wheat powders measured accurately in Cups, Olunkas, and Rubbers.
            </p>
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-amber-200">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-400" />
                Evening Delivery Slots (4 PM – 8 PM)
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-400" />
                Delivery from GH₵ 10 • UCC, Abura, Kakumdo, Effutu &amp; More
              </span>
            </div>
          </div>

          <div className="bg-emerald-950/70 border border-emerald-700/60 rounded-2xl p-4 space-y-2.5 text-xs">
            <p className="font-extrabold text-amber-400 uppercase tracking-wider">
              How CHOP2DOOR Works
            </p>
            <p className="text-emerald-100">
              <strong>1. Pick Your Items:</strong> Select variety, milling/prep service, and exact
              Cup, Olunka, or Rubber size.
            </p>
            <p className="text-emerald-100">
              <strong>2. Drop Your GPS Pin:</strong> Choose your Cape Coast zone and evening delivery
              window.
            </p>
            <p className="text-emerald-100">
              <strong>3. Pay via MoMo:</strong> Send payment & confirm on WhatsApp for same-day
              market shopping.
            </p>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto w-full px-4 py-6 space-y-6 flex-1">
        {/* Featured Chop Box Bundles Highlight */}
        {!loading && featuredBundles.length > 0 && (
          <section className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 text-white rounded-2xl p-4 sm:p-6 border border-amber-400/50 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-emerald-700/70 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-400 text-emerald-950 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-amber-300">
                    Ready-Made Chop Boxes &amp; Combo Packs
                  </h3>
                  <p className="text-[11px] text-emerald-100">
                    Curated student &amp; family baskets—add a complete combo in one tap
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const bundleCat = featuredBundles[0]?.category?.trim();
                  if (bundleCat) setSelectedCategory(bundleCat);
                }}
                className="self-start sm:self-auto text-xs font-extrabold bg-amber-400 hover:bg-amber-300 text-emerald-950 px-3 py-1.5 rounded-xl transition"
              >
                View All Boxes ({featuredBundles.length})
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {featuredBundles.slice(0, 3).map((box) => {
                const sortedVars = [...(box.product_variants || [])].sort(
                  (a, b) => a.price_ghc - b.price_ghc
                );
                const lowestPrice = sortedVars[0]?.price_ghc ?? 0;

                return (
                  <div
                    key={box.id}
                    className="bg-emerald-950/80 border border-emerald-700/80 rounded-xl p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2.5">
                      {box.image_url && (
                        <div className="w-full h-36 rounded-lg overflow-hidden border border-emerald-700/80 bg-emerald-900">
                          <img
                            src={box.image_url}
                            alt={box.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <span className="inline-block bg-amber-400/20 text-amber-300 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded">
                          Combo Box
                        </span>
                        <h4 className="font-extrabold text-sm text-white">{box.name}</h4>
                        {box.notes && (
                          <p className="text-[11px] text-emerald-200 line-clamp-2">{box.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-800">
                      <div>
                        <span className="text-[10px] text-emerald-300 block">From</span>
                        <span className="text-sm font-black text-amber-300">
                          GH₵ {Number(lowestPrice).toFixed(2)}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={!box.in_stock || sortedVars.length === 0}
                        onClick={() => addToCart(box)}
                        className="bg-amber-500 hover:bg-amber-400 disabled:bg-stone-600 text-stone-950 font-extrabold text-xs px-3 py-2 rounded-lg inline-flex items-center gap-1 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Box
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Visual Measurement Guide */}
        <section className="bg-gradient-to-br from-amber-50/95 via-amber-50/90 to-emerald-50/70 border border-amber-200/90 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-amber-200/70 pb-3">
            <div className="flex items-center gap-2.5 text-amber-950">
              <span className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-300/70 flex items-center justify-center text-amber-800">
                <Scale className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-emerald-950">
                  Visual Measurement Guide (Local Market Units)
                </h3>
                <p className="text-[11px] text-stone-600">
                  Compare standard Ghanaian scoop and tin sizes before choosing your portion
                </p>
              </div>
            </div>
            <span className="self-start sm:self-auto text-[10px] font-extrabold uppercase tracking-wider bg-emerald-900 text-amber-300 px-2.5 py-1 rounded-full">
              Portion Reference
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {MEASUREMENT_GUIDE.map((item) => (
              <div
                key={item.unit}
                className="group bg-white border border-amber-200/80 hover:border-emerald-500 rounded-2xl p-3.5 flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md transition"
              >
                <div className="relative w-full h-36 bg-white rounded-xl border border-stone-100 overflow-hidden flex items-center justify-center p-2">
                  <img
                    src={item.image}
                    alt={item.unit}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-200"
                  />
                  <span className="absolute top-2 left-2 bg-emerald-900/90 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    {item.approx}
                  </span>
                </div>

                <div className="space-y-1.5 pt-0.5">
                  <p className="font-extrabold text-xs sm:text-sm text-emerald-950 leading-snug">
                    {item.unit}
                  </p>
                  <p className="text-[11px] text-stone-600 leading-relaxed">{item.idealFor}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Search & Category Filter */}
        <section className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search maize, beans, gari, tombrown, yam, koobi, milling..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/95 backdrop-blur border border-amber-200/90 rounded-xl pl-10 pr-4 py-2.5 text-sm shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                    selectedCategory === cat
                      ? "bg-emerald-800 text-white shadow-xs"
                      : "bg-white/95 backdrop-blur border border-amber-200/80 text-stone-700 hover:bg-amber-50 shadow-2xs"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Product Cards Grid */}
        {loading ? (
          <div className="bg-white/95 rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
            Loading fresh market items and today&apos;s prices...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white/95 rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
            No foodstuffs matched your search. Try another keyword.
          </div>
        ) : (
          <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const sortedVariants = [...(product.product_variants || [])].sort(
                (a, b) => a.price_ghc - b.price_ghc
              );
              const activeVariantId =
                selectedVariantByProduct[product.id] ?? sortedVariants[0]?.id;
              const activeVariant =
                sortedVariants.find((v) => v.id === activeVariantId) || sortedVariants[0];

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between space-y-4 transition ${
                    product.in_stock
                      ? "border-stone-200/90 hover:border-emerald-500 hover:shadow-md"
                      : "border-stone-200 opacity-65"
                  }`}
                >
                  <div className="space-y-2.5">
                    {product.image_url && (
                      <div className="w-full h-40 rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {product.category && (
                          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded mb-1">
                            {product.category}
                          </span>
                        )}
                        <h3 className="font-extrabold text-base text-stone-900">{product.name}</h3>
                      </div>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                          product.in_stock
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {product.in_stock ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>

                    {product.notes && (
                      <p className="text-xs text-stone-600 leading-relaxed">{product.notes}</p>
                    )}

                    {/* Variety Selector */}
                    {product.varieties && product.varieties.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-bold text-stone-600 mb-1">
                          Select Variety
                        </label>
                        <select
                          value={selectedVarietyByProduct[product.id] || product.varieties[0]}
                          onChange={(e) =>
                            setSelectedVarietyByProduct((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-full text-xs font-semibold border border-stone-300 rounded-xl px-3 py-2 bg-stone-50"
                        >
                          {product.varieties.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Preparation / Milling Service Selector */}
                    {product.prep_services && product.prep_services.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-bold text-stone-600 mb-1">
                          Preparation / Milling Service
                        </label>
                        <select
                          value={selectedPrepByProduct[product.id] || product.prep_services[0]}
                          onChange={(e) =>
                            setSelectedPrepByProduct((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-full text-xs font-semibold border border-stone-300 rounded-xl px-3 py-2 bg-amber-50/60"
                        >
                          {product.prep_services.map((srv) => (
                            <option key={srv} value={srv}>
                              {srv}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Measurement Size / Price Selector */}
                    {sortedVariants.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-bold text-stone-600 mb-1">
                          Select Measurement Size
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {sortedVariants.map((variant) => {
                            const isSelected = variant.id === activeVariant?.id;
                            return (
                              <button
                                key={variant.id}
                                type="button"
                                onClick={() =>
                                  setSelectedVariantByProduct((prev) => ({
                                    ...prev,
                                    [product.id]: variant.id,
                                  }))
                                }
                                className={`text-left px-2.5 py-2 rounded-xl border text-xs transition ${
                                  isSelected
                                    ? "bg-emerald-900 text-white border-emerald-900 font-bold"
                                    : "bg-stone-50 text-stone-800 border-stone-200 hover:border-emerald-400"
                                }`}
                              >
                                <div className="truncate">{variant.unit_label}</div>
                                <div
                                  className={`text-[11px] ${
                                    isSelected ? "text-amber-300" : "text-emerald-800 font-extrabold"
                                  }`}
                                >
                                  GH₵ {Number(variant.price_ghc).toFixed(2)}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-stone-500 block">Selected Price</span>
                      <span className="text-base font-extrabold text-emerald-900">
                        GH₵ {activeVariant ? Number(activeVariant.price_ghc).toFixed(2) : "0.00"}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!product.in_stock || !activeVariant}
                      onClick={() => addToCart(product)}
                      className="bg-emerald-800 hover:bg-emerald-700 disabled:bg-stone-300 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-xs transition"
                    >
                      <Plus className="w-4 h-4" />
                      Add to Basket
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* FAQ & Freshness Guarantee Section */}
        <section id="faq" className="bg-white/95 backdrop-blur border border-stone-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-emerald-950 border-b border-stone-100 pb-3">
            <HelpCircle className="w-5 h-5 text-emerald-700" />
            <h3 className="font-extrabold text-base">Frequently Asked Questions & Freshness Guarantee</h3>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {FAQ_ITEMS.map((faq) => (
              <div
                key={faq.q}
                className="bg-stone-50 border border-stone-200/80 rounded-xl p-4 space-y-1.5"
              >
                <p className="font-extrabold text-xs sm:text-sm text-emerald-950">{faq.q}</p>
                <p className="text-xs text-stone-600 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Custom Footer */}
      <footer className="bg-emerald-950 text-emerald-100 border-t border-emerald-800 mt-8">
        <div className="max-w-6xl mx-auto px-4 py-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 text-emerald-950 font-black text-[10px] px-2 py-0.5 rounded">
                CAPE COAST
              </span>
              <span className="font-extrabold text-base text-white">CHOP2DOOR</span>
            </div>
            <p className="text-emerald-200/90 leading-relaxed">
              Fresh Kotokuraba & Abura market foodstuffs, cleaned grains, and custom milling
              delivered accurately to homes and hostels across Cape Coast.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-extrabold text-amber-400 uppercase tracking-wider">
              Operating Hours & Delivery
            </p>
            <p>
              <strong>Market & Milling Hours:</strong> Mon – Sat, 7:00 AM – 8:00 PM
            </p>
            <p>
              <strong>Same-Day Cut-Off:</strong> Order & confirm MoMo before 3:30 PM
            </p>
            <p>
              <strong>Delivery Slots:</strong> 12:00 PM – 2:00 PM &amp; 4:00 PM – 8:00 PM
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="font-extrabold text-amber-400 uppercase tracking-wider">
              Customer Desk & WhatsApp Support
            </p>
            <p className="text-emerald-200/90">
              Need help with custom milling, bulk orders, or sharing CHOP2DOOR with coworkers?
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                  "Hello CHOP2DOOR! I have a question about market foodstuffs / delivery."
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold px-3.5 py-2 rounded-xl transition"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Support ({SUPPORT_PHONE_DISPLAY})
              </a>
              <button
                type="button"
                onClick={() => setPromoOpen(true)}
                className="inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl transition"
              >
                <Share2 className="w-4 h-4 text-amber-300" />
                Share Flyer
              </button>
              <button
                type="button"
                onClick={() => setTrackOpen(true)}
                className="inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl transition"
              >
                <PackageSearch className="w-4 h-4 text-amber-300" />
                Track / Receipt
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-emerald-900/90 px-4 py-3.5 text-center text-[11px] text-emerald-300/80">
          © {new Date().getFullYear()} CHOP2DOOR Cape Coast • Developed by JamilTech • 0547616617
        </div>
      </footer>

      {/* Mobile Sticky Bottom Basket Bar */}
      {cartCount > 0 && !cartOpen && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-emerald-950/95 backdrop-blur border-t border-emerald-700 px-4 py-3 shadow-lg">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="w-full bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-sm py-2.5 px-4 rounded-xl flex items-center justify-between shadow"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4" />
              <span>
                {cartCount} {cartCount === 1 ? "item" : "items"} • GH₵ {grandTotalGhc.toFixed(2)}
              </span>
            </span>
            <span className="flex items-center gap-1 text-xs uppercase tracking-wide">
              View Basket <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}

      {/* Shareable WhatsApp Status & Flyer Promo Card Modal */}
      {promoOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden my-auto">
            <div className="bg-emerald-900 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-amber-300" />
                <h2 className="font-extrabold text-sm sm:text-base">
                  Share CHOP2DOOR Promo Card
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPromoOpen(false)}
                className="p-1 rounded-lg text-emerald-200 hover:bg-emerald-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white rounded-2xl p-5 border-2 border-amber-400 space-y-3 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="bg-amber-400 text-emerald-950 font-black text-[10px] px-2.5 py-0.5 rounded">
                    CAPE COAST MARKET
                  </span>
                  <span className="text-[10px] font-bold text-amber-200">4 PM – 8 PM DELIVERY</span>
                </div>

                <div>
                  <h3 className="text-xl font-black tracking-tight">CHOP2DOOR</h3>
                  <p className="text-xs text-amber-200 font-semibold">
                    Fresh Market Foodstuffs & Custom Milling Delivered After Work
                  </p>
                </div>

                <ul className="text-[11px] text-emerald-100 space-y-1 bg-emerald-950/60 p-3 rounded-xl border border-emerald-700/70">
                  <li>✓ Grains, Beans, Gari, Tubers, Dried Fish & Oils</li>
                  <li>✓ Accurate Cups, Olunkas & Rubbers</li>
                  <li>✓ Freshly Milled Corn, Millet & Tombrown</li>
                  <li>✓ UCC, Abura, Kakumdo, Effutu & Moree</li>
                </ul>

                <div className="bg-amber-400 text-emerald-950 rounded-xl px-3 py-2 text-[11px] font-extrabold flex items-center justify-between">
                  <span>chop2door-market.vercel.app</span>
                  <span>{SUPPORT_PHONE_DISPLAY}</span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(promoShareMessage)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 px-3 rounded-xl shadow transition"
                >
                  <MessageCircle className="w-4 h-4 text-amber-300" />
                  Share on WhatsApp
                </a>

                <button
                  type="button"
                  onClick={handleDownloadPromoFlyer}
                  className="inline-flex items-center justify-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs py-3 px-3 rounded-xl shadow transition"
                >
                  <Download className="w-4 h-4" />
                  Download Status Flyer
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyPromoText}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs py-2.5 px-3 rounded-xl transition"
              >
                {copiedPromoText ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                    Promo Caption Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy WhatsApp Status Caption
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Order Status Tracker & Digital Receipt Modal */}
      {trackOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden my-auto">
            <div className="bg-emerald-900 text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PackageSearch className="w-5 h-5 text-amber-300" />
                <h2 className="font-extrabold text-base">Track Order & Digital Receipt</h2>
              </div>
              <button
                type="button"
                onClick={() => setTrackOpen(false)}
                className="p-1 rounded-lg text-emerald-200 hover:bg-emerald-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleTrackOrder} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Order Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. C2D-4812"
                    value={trackCode}
                    onChange={(e) => setTrackCode(e.target.value)}
                    className="w-full text-xs uppercase border border-stone-300 rounded-xl px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Phone Number Used on Order *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 024 123 4567"
                    value={trackPhone}
                    onChange={(e) => setTrackPhone(e.target.value)}
                    className="w-full text-xs border border-stone-300 rounded-xl px-3 py-2.5"
                  />
                </div>

                {trackError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
                    {trackError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={trackLoading}
                  className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs py-3 rounded-xl transition"
                >
                  {trackLoading ? "Checking Status..." : "View Live Status & Digital Receipt"}
                </button>
              </form>

              {trackedOrder && (
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-3.5 text-xs">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                    <div>
                      <span className="font-extrabold text-sm text-emerald-950">
                        {trackedOrder.order_code}
                      </span>
                      <p className="text-[11px] text-stone-500">
                        {trackedOrder.customer_name} • {trackedOrder.delivery_zone}
                      </p>
                    </div>
                    <span className="bg-amber-100 text-amber-900 font-extrabold px-2.5 py-1 rounded-full text-[11px]">
                      GH₵ {Number(trackedOrder.subtotal_ghc).toFixed(2)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {[
                      "Awaiting MoMo Verification",
                      "Shopping & Milling at Market",
                      "Out for Delivery",
                      "Delivered",
                    ].map((stepLabel, idx) => {
                      const activeStep = getStatusStepIndex(trackedOrder.status);
                      const isDone = idx <= activeStep;
                      return (
                        <div key={stepLabel} className="flex items-center gap-2.5">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                              isDone
                                ? "bg-emerald-700 text-white"
                                : "bg-stone-200 text-stone-500"
                            }`}
                          >
                            {isDone ? "✓" : idx + 1}
                          </span>
                          <span
                            className={
                              idx === activeStep
                                ? "font-extrabold text-emerald-900"
                                : isDone
                                ? "font-semibold text-stone-700"
                                : "text-stone-400"
                            }
                          >
                            {stepLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {trackedOrder.items_summary && trackedOrder.items_summary.length > 0 && (
                    <div className="bg-white border border-stone-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-950 border-b border-stone-100 pb-1.5">
                        <span className="flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-emerald-700" />
                          Digital Receipt Breakdown
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] ${
                            trackedOrder.payment_confirmed
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {trackedOrder.payment_confirmed ? "MoMo Verified" : "Pending Verification"}
                        </span>
                      </div>

                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {trackedOrder.items_summary.map((item, idx) => (
                          <div
                            key={`${item.productName}-${idx}`}
                            className="flex items-start justify-between gap-2 text-[11px] border-b border-dashed border-stone-100 pb-1 last:border-b-0"
                          >
                            <div>
                              <span className="font-bold text-stone-900">{item.productName}</span>
                              <span className="text-stone-500 block">
                                {[item.variety, item.prepService, item.unitLabel]
                                  .filter(Boolean)
                                  .join(" • ")}{" "}
                                × {item.quantity}
                              </span>
                            </div>
                            <span className="font-extrabold text-stone-800 shrink-0">
                              GH₵ {(Number(item.priceGhc) * Number(item.quantity)).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-stone-200 pt-1.5 flex items-center justify-between font-extrabold text-xs text-emerald-950">
                        <span>Total</span>
                        <span>GH₵ {Number(trackedOrder.subtotal_ghc).toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <p className="text-[11px] text-stone-600">
                      <strong>Window:</strong> {trackedOrder.delivery_window}
                    </p>
                    <button
                      type="button"
                      onClick={handlePrintReceipt}
                      className="inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-extrabold text-[11px] px-3 py-2 rounded-lg transition shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print / Save Receipt
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Checkout Drawer / Modal */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-5 sm:p-6 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <div className="flex items-center gap-2 text-emerald-900">
                  <ShoppingBag className="w-5 h-5" />
                  <h2 className="font-extrabold text-lg">Your Market Basket</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setCompletedOrder(null);
                  }}
                  className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {reorderNotice && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold p-3 rounded-xl">
                  {reorderNotice}
                </div>
              )}

              {completedOrder ? (
                <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 space-y-4 text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                  <div className="space-y-1">
                    <h3 className="font-extrabold text-lg text-emerald-950">
                      Order {completedOrder.orderCode} Recorded!
                    </h3>
                    <p className="text-xs text-stone-600">
                      Total Amount: <strong>GH₵ {completedOrder.total.toFixed(2)}</strong>
                    </p>
                    <p className="text-[11px] text-emerald-800 font-semibold">
                      Save your code <strong>{completedOrder.orderCode}</strong> to track progress
                      or print your digital receipt anytime.
                    </p>
                  </div>
                  <p className="text-xs text-stone-700 leading-relaxed">
                    Click the button below to send your order details and MoMo receipt to our
                    WhatsApp desk so we can begin shopping immediately.
                  </p>
                  <a
                    href={completedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-sm py-3 px-4 rounded-xl shadow"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Send Order & Receipt on WhatsApp
                  </a>
                </div>
              ) : cart.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <p className="text-sm text-stone-500">
                    Your market basket is empty. Add foodstuffs from the catalog to place an order.
                  </p>
                  {savedProfile?.lastOrderItems && savedProfile.lastOrderItems.length > 0 && (
                    <button
                      type="button"
                      onClick={handleOrderAgain}
                      className="inline-flex items-center gap-2 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Load Last Order ({savedProfile.lastOrderItems.length} items)
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-2.5">
                    {cart.map((item) => (
                      <div
                        key={item.key}
                        className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm text-stone-900">{item.productName}</p>
                          <p className="text-[11px] text-stone-600">
                            {[item.variety, item.prepService, item.unitLabel]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                          <p className="text-xs font-extrabold text-emerald-800">
                            GH₵ {(item.priceGhc * item.quantity).toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, -1)}
                            className="p-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.key, 1)}
                            className="p-1.5 rounded-lg bg-white border border-stone-300 hover:bg-stone-100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.key)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 ml-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Foodstuff Subtotal + Zone Delivery Fee Breakdown */}
                  <div className="bg-emerald-950 text-white rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-emerald-200">
                      <span>Foodstuff Subtotal</span>
                      <span className="font-bold">GH₵ {foodSubtotalGhc.toFixed(2)}</span>
                    </div>
                    <div className="flex items-center justify-between text-emerald-200">
                      <span className="flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-amber-400" />
                        Rider Delivery ({deliveryZone})
                      </span>
                      <span className="font-bold">GH₵ {deliveryFeeGhc.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-emerald-800 pt-2 flex items-center justify-between">
                      <span className="font-extrabold text-sm text-white">Grand Total</span>
                      <span className="text-lg font-extrabold text-amber-400">
                        GH₵ {grandTotalGhc.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleCheckout} className="space-y-3.5">
                    <div className="flex items-center justify-between border-b border-stone-200 pb-1.5">
                      <h3 className="font-extrabold text-sm text-stone-900">
                        Delivery & MoMo Payment Details
                      </h3>
                      {savedProfile && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                          Saved details auto-filled
                        </span>
                      )}
                    </div>

                    {submitError && (
                      <div className="bg-red-50 border border-red-300 text-red-700 text-xs p-3 rounded-xl">
                        {submitError}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Efua Mensah"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full text-xs border border-stone-300 rounded-xl px-3 py-2.5"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          Phone / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="e.g. 024 123 4567"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full text-xs border border-stone-300 rounded-xl px-3 py-2.5"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          Cape Coast Delivery Area *
                        </label>
                        <select
                          value={deliveryZone}
                          onChange={(e) => setDeliveryZone(e.target.value)}
                          className="w-full text-xs font-semibold border border-stone-300 rounded-xl px-3 py-2.5 bg-white"
                        >
                          {CAPE_COAST_ZONES.map((zone) => (
                            <option key={zone} value={zone}>
                              {zone} (GH₵ {ZONE_DELIVERY_FEES[zone]})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-700 mb-1">
                          Preferred Delivery Window *
                        </label>
                        <select
                          value={deliveryWindow}
                          onChange={(e) => setDeliveryWindow(e.target.value)}
                          className="w-full text-xs font-semibold border border-stone-300 rounded-xl px-3 py-2.5 bg-white"
                        >
                          <option value="12:00 PM - 2:00 PM">12:00 PM - 2:00 PM</option>
                          <option value="4:00 PM - 6:00 PM">4:00 PM - 6:00 PM</option>
                          <option value="6:00 PM - 8:00 PM">6:00 PM - 8:00 PM</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        Nearest Landmark / House Description
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Near Abura Total Filling Station, Blue Gate"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full text-xs border border-stone-300 rounded-xl px-3 py-2.5"
                      />
                    </div>

                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2.5 text-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Rider / Milling Note (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Leave with security at hostel gate, or mill maize extra smooth"
                          value={deliveryNote}
                          onChange={(e) => setDeliveryNote(e.target.value)}
                          className="w-full bg-white text-xs border border-stone-300 rounded-lg px-3 py-2"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1.5">
                          If an item/variety runs out at the market:
                        </label>
                        <div className="grid sm:grid-cols-2 gap-2">
                          {[
                            "Call / WhatsApp me first",
                            "Replace with closest variety",
                          ].map((option) => (
                            <label
                              key={option}
                              className={`flex items-center gap-2 border rounded-lg px-2.5 py-2 cursor-pointer text-[11px] font-semibold transition ${
                                substitutionPref === option
                                  ? "bg-emerald-50 border-emerald-600 text-emerald-950"
                                  : "bg-white border-stone-200 text-stone-700"
                              }`}
                            >
                              <input
                                type="radio"
                                name="substitutionPref"
                                value={option}
                                checked={substitutionPref === option}
                                onChange={(e) => setSubstitutionPref(e.target.value)}
                                className="accent-emerald-700"
                              />
                              <span>{option}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                          <Navigation className="w-4 h-4 text-blue-700" />
                          Exact GPS Pin (Optional)
                        </span>
                        <button
                          type="button"
                          onClick={captureGpsLocation}
                          disabled={gpsLoading}
                          className="bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                        >
                          {gpsLoading
                            ? "Locating..."
                            : latitude
                            ? "GPS Pin Captured ✓"
                            : "Share Current GPS Pin"}
                        </button>
                      </div>
                      {latitude && longitude && (
                        <p className="text-[11px] text-blue-800">
                          Coordinates: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                        </p>
                      )}
                      {gpsError && <p className="text-[11px] text-red-600">{gpsError}</p>}
                    </div>

                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center gap-1.5 font-extrabold text-amber-950">
                        <ShieldCheck className="w-4 h-4 text-amber-700" />
                        <span>Mobile Money (MoMo) Payment</span>
                      </div>

                      <div className="bg-white border border-amber-200 rounded-lg p-2.5 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-stone-500 block">
                            Send GH₵ {grandTotalGhc.toFixed(2)} to:
                          </span>
                          <span className="font-extrabold text-sm text-emerald-950">
                            {MOMO_NUMBER}
                          </span>
                          <span className="text-[11px] text-stone-600 block">{MOMO_NAME}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleCopyMomo}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-extrabold text-xs transition shrink-0 ${
                            copiedMomo
                              ? "bg-emerald-700 text-white"
                              : "bg-amber-500 hover:bg-amber-400 text-stone-950"
                          }`}
                        >
                          {copiedMomo ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy Number
                            </>
                          )}
                        </button>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          MoMo Transaction ID (Optional if uploading screenshot)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 48291047219"
                          value={momoTxnId}
                          onChange={(e) => setMomoTxnId(e.target.value)}
                          className="w-full bg-white text-xs border border-amber-300 rounded-lg px-3 py-2"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-700 mb-1">
                          Upload Payment Screenshot (Optional)
                        </label>
                        <label className="flex items-center gap-2 bg-white border border-dashed border-amber-400 rounded-lg px-3 py-2 cursor-pointer hover:bg-amber-100/40">
                          <Upload className="w-4 h-4 text-amber-700" />
                          <span className="text-stone-600 truncate">
                            {screenshotFile ? screenshotFile.name : "Choose screenshot image..."}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-sm py-3 rounded-xl shadow transition flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      {submitting ? "Submitting Order..." : "Place Order & Confirm on WhatsApp"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
