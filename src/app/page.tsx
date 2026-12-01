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
    scaleClass: "max-h-20",
  },
  {
    unit: "1 Cup (Standard Market Tin)",
    approx: "~250g – 300g",
    idealFor: "1–2 servings of rice, beans, gari, maize, or millet",
    image: "/images/unit-cup.jpg",
    scaleClass: "max-h-24",
  },
  {
    unit: "1 Olunka (Standard Market Tin)",
    approx: "~2.2kg – 2.5kg (~8–9 cups)",
    idealFor: "Weekly household cooking for small families",
    image: "/images/unit-olunka.jpg",
    scaleClass: "max-h-28",
  },
  {
    unit: "1 Rubber (Large Market Bowl)",
    approx: "~4.5kg – 5kg (~2 Olunkas)",
    idealFor: "Bulk monthly pantry stocking & family meal prep",
    image: "/images/unit-rubber.jpg",
    scaleClass: "max-h-32",
  },
];

const MOMO_NUMBER = "050 668 0765";
const MOMO_NAME = "CHOP2DOOR MARKET";
const WHATSAPP_NUMBER = "233506680765";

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
  const [deliveryWindow, setDeliveryWindow] = useState("4:00 PM - 6:00 PM");
  const [momoTxnId, setMomoTxnId] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);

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
      landmark: landmark.trim() || null,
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

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-emerald-900 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-amber-400 text-emerald-950 font-black text-xs px-2 py-0.5 rounded">
                CAPE COAST
              </span>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">CHOP2DOOR</h1>
            </div>
            <p className="text-[11px] sm:text-xs text-emerald-200">
              Fresh market foodstuffs & custom milling delivered after work
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl shadow transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Basket ({cartCount})</span>
              {subtotalGhc > 0 && (
                <span className="hidden sm:inline bg-emerald-950 text-amber-300 text-xs px-2 py-0.5 rounded-md">
                  GH₵ {subtotalGhc.toFixed(2)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white px-4 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-3">
            <span className="inline-block bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold px-3 py-1 rounded-full">
              Built for Busy Workers in Cape Coast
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
                UCC, Abura, Kakumdo, Effutu, Kotokuraba & More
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
              <strong>2. Drop Your GPS Pin:</strong> Share your location and evening delivery time.
            </p>
            <p className="text-emerald-100">
              <strong>3. Pay via MoMo:</strong> Send payment & confirm on WhatsApp for same-day
              market shopping.
            </p>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Visual Measurement Guide */}
        <section className="bg-gradient-to-br from-amber-50/90 via-amber-50 to-emerald-50/40 border border-amber-200/90 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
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
            {MEASUREMENT_GUIDE.map((item, idx) => (
              <div
                key={item.unit}
                className="group relative bg-white border border-amber-200/90 hover:border-emerald-600 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all duration-200"
              >
                <div className="h-1 w-full bg-gradient-to-r from-emerald-800 via-emerald-600 to-amber-400" />

                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="relative w-full h-36 bg-gradient-to-b from-amber-50/40 via-stone-50 to-stone-100/90 rounded-xl border border-stone-200/70 flex items-end justify-center pb-3 px-3 overflow-hidden">
                    <span className="absolute top-2 left-2 bg-emerald-900 text-amber-300 text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs">
                      {item.approx}
                    </span>
                    <span className="absolute top-2 right-2 bg-white/90 border border-stone-200 text-stone-600 text-[10px] font-bold px-1.5 py-0.5 rounded">
                      #{idx + 1}
                    </span>
                    <img
                      src={item.image}
                      alt={item.unit}
                      className={`w-auto ${item.scaleClass} object-contain mix-blend-multiply drop-shadow-sm group-hover:scale-105 transition-transform duration-200`}
                    />
                  </div>

                  <div className="space-y-1">
                    <p className="font-extrabold text-xs sm:text-sm text-emerald-950 leading-snug">
                      {item.unit}
                    </p>
                    <p className="text-[11px] text-stone-600 leading-relaxed">{item.idealFor}</p>
                  </div>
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
              className="w-full bg-white border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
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
                      ? "bg-emerald-800 text-white"
                      : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Text-Based Product Cards Grid */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
            Loading fresh market items and today&apos;s prices...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center text-sm text-stone-500">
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
                      ? "border-stone-200 hover:border-emerald-400"
                      : "border-stone-200 opacity-65"
                  }`}
                >
                  <div className="space-y-2.5">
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
      </main>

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
                <div className="py-16 text-center text-sm text-stone-500">
                  Your market basket is empty. Add foodstuffs from the catalog to place an order.
                </div>
              ) : (
                <>
                  {/* Cart Items List */}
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

                  <div className="bg-emerald-950 text-white rounded-xl p-3.5 flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-200">Foodstuff Subtotal</span>
                    <span className="text-lg font-extrabold text-amber-400">
                      GH₵ {subtotalGhc.toFixed(2)}
                    </span>
                  </div>

                  {/* Checkout Form */}
                  <form onSubmit={handleCheckout} className="space-y-3.5">
                    <h3 className="font-extrabold text-sm text-stone-900 border-b border-stone-200 pb-1.5">
                      Delivery & MoMo Payment Details
                    </h3>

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
                              {zone}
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

                    {/* GPS Pin Capture */}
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

                    {/* MoMo Payment Instructions */}
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 space-y-2.5 text-xs">
                      <div className="flex items-center gap-1.5 font-extrabold text-amber-950">
                        <ShieldCheck className="w-4 h-4 text-amber-700" />
                        <span>Mobile Money (MoMo) Payment</span>
                      </div>
                      <p className="text-stone-700">
                        Send <strong>GH₵ {subtotalGhc.toFixed(2)}</strong> to{" "}
                        <strong>{MOMO_NUMBER}</strong> ({MOMO_NAME}), then enter your Transaction ID
                        or upload a screenshot below:
                      </p>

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
