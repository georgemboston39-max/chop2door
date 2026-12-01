"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  ShoppingBasket,
  Search,
  Plus,
  Minus,
  Trash2,
  MapPin,
  Clock,
  CheckCircle2,
  MessageCircle,
  Scale,
  X,
  Smartphone,
  Upload,
  Copy,
  Check,
  Navigation,
  ExternalLink,
} from "lucide-react";

type Category = { id: number; name: string; display_order: number };
type Variant = { id: number; product_id: number; unit_label: string; price_ghc: number };
type Product = {
  id: number;
  category_id: number;
  name: string;
  varieties: string[] | null;
  prep_services: string[] | null;
  notes: string | null;
  in_stock: boolean;
  product_variants: Variant[];
};
type DeliveryZone = { id: number; zone_name: string; delivery_fee_ghc: number };
type CartItem = {
  key: string;
  productName: string;
  variety: string;
  prepService: string;
  unitLabel: string;
  priceGhc: number;
  quantity: number;
};

const MOMO_NETWORK = "Telecel Cash / MTN MoMo";
const MOMO_NUMBER = "0506680765";
const MOMO_ACCOUNT_NAME = "CHOP2DOOR";

export default function Chop2DoorStore() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<number | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showGuide, setShowGuide] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const [selectedVarieties, setSelectedVarieties] = useState<Record<number, string>>({});
  const [selectedPreps, setSelectedPreps] = useState<Record<number, string>>({});
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number>>({});

  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedZone, setSelectedZone] = useState("UCC");
  const [landmark, setLandmark] = useState("");
  const [deliveryWindow, setDeliveryWindow] = useState("6:00 PM – 8:00 PM (After Work)");
  const [momoTxId, setMomoTxId] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [copiedMomo, setCopiedMomo] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStoreData() {
      const [
        { data: cats, error: catErr },
        { data: prods, error: prodErr },
        { data: zns, error: znErr },
      ] = await Promise.all([
        supabase.from("categories").select("*").order("display_order"),
        supabase.from("products").select("*, product_variants(*)").order("id"),
        supabase.from("delivery_zones").select("*").eq("is_active", true).order("zone_name"),
      ]);

      const firstError = catErr || prodErr || znErr;
      if (firstError) setErrorMessage(firstError.message);

      if (cats) setCategories(cats);
      if (prods) {
        setProducts(prods);
        const initVar: Record<number, string> = {};
        const initPrep: Record<number, string> = {};
        const initPrice: Record<number, number> = {};
        prods.forEach((p: Product) => {
          if (p.varieties?.length) initVar[p.id] = p.varieties[0];
          if (p.prep_services?.length) initPrep[p.id] = p.prep_services[0];
          if (p.product_variants?.length) {
            const sorted = [...p.product_variants].sort((a, b) => a.price_ghc - b.price_ghc);
            initPrice[p.id] = sorted[0].id;
          }
        });
        setSelectedVarieties(initVar);
        setSelectedPreps(initPrep);
        setSelectedVariants(initPrice);
      }
      if (zns) {
        setZones(zns);
        if (zns.length) setSelectedZone(zns[0].zone_name);
      }
      setLoading(false);
    }
    loadStoreData();
  }, []);

  const addToCart = (product: Product) => {
    if (!product.in_stock) return;
    const sortedVariants = [...product.product_variants].sort((a, b) => a.price_ghc - b.price_ghc);
    const chosenVariantId = selectedVariants[product.id] || sortedVariants[0]?.id;
    const variant = sortedVariants.find((v) => v.id === chosenVariantId);
    if (!variant) return;

    const variety = product.varieties?.length ? selectedVarieties[product.id] || product.varieties[0] : "";
    const prep = product.prep_services?.length ? selectedPreps[product.id] || product.prep_services[0] : "";
    const itemKey = `${product.id}-${variety}-${prep}-${variant.id}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === itemKey);
      if (existing) {
        return prev.map((item) =>
          item.key === itemKey ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          key: itemKey,
          productName: product.name,
          variety,
          prepService: prep,
          unitLabel: variant.unit_label,
          priceGhc: Number(variant.price_ghc),
          quantity: 1,
        },
      ];
    });
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const copyMomoNumber = () => {
    navigator.clipboard.writeText(MOMO_NUMBER);
    setCopiedMomo(true);
    setTimeout(() => setCopiedMomo(false), 2000);
  };

  const captureGpsLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("GPS is not supported on this browser.");
      return;
    }
    setLocatingGps(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocatingGps(false);
      },
      () => {
        setGpsError("Unable to read GPS. Please allow Location access in your browser.");
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const googleMapsLink = gpsCoords
    ? `https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${landmark ? landmark + ", " : ""}${selectedZone}, Cape Coast, Ghana`
      )}`;

  const mapEmbedUrl = gpsCoords
    ? `https://maps.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}&z=16&output=embed`
    : `https://maps.google.com/maps?q=${encodeURIComponent(
        `${landmark ? landmark + ", " : ""}${selectedZone}, Cape Coast, Ghana`
      )}&z=14&output=embed`;

  const subtotal = cart.reduce((sum, item) => sum + item.priceGhc * item.quantity, 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleWhatsAppOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length || !customerName.trim() || !customerPhone.trim()) return;

    setSubmitting(true);
    const orderCode = `C2D-${Math.floor(1000 + Math.random() * 9000)}`;
    let uploadedScreenshotUrl: string | null = null;

    if (screenshotFile) {
      const fileExt = screenshotFile.name.split(".").pop() || "jpg";
      const filePath = `${orderCode}-${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("payment-proofs")
        .upload(filePath, screenshotFile);

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from("payment-proofs")
          .getPublicUrl(filePath);
        uploadedScreenshotUrl = publicUrlData.publicUrl;
      }
    }

    await supabase.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      delivery_zone: selectedZone,
      landmark: landmark.trim(),
      delivery_window: deliveryWindow,
      items_summary: cart,
      subtotal_ghc: subtotal,
      status: "Awaiting Payment",
      momo_transaction_id: momoTxId.trim() || null,
      payment_screenshot_url: uploadedScreenshotUrl,
      payment_confirmed: false,
      latitude: gpsCoords?.lat ?? null,
      longitude: gpsCoords?.lng ?? null,
      google_maps_url: googleMapsLink,
    });

    const lines = cart.map((item, idx) => {
      const details = [item.variety, item.prepService].filter(Boolean).join(" | ");
      return `${idx + 1}. *${item.productName}*${details ? ` (${details})` : ""} — ${item.unitLabel} x${item.quantity} = *GH₵ ${(item.priceGhc * item.quantity).toFixed(2)}*`;
    });

    const paymentLines = [
      `💳 *PAYMENT STATUS:* MoMo Sent (Awaiting Admin Confirmation)`,
      momoTxId.trim() ? `🧾 *MoMo Txn ID:* ${momoTxId.trim()}` : null,
      uploadedScreenshotUrl
        ? `🖼️ *Payment Receipt:* ${uploadedScreenshotUrl}`
        : `📎 *Payment Screenshot:* _(Attaching screenshot in this WhatsApp chat now)_`,
    ].filter(Boolean);

    const message = [
      `🛒 *NEW CHOP2DOOR ORDER (${orderCode})*`,
      `--------------------------------`,
      `👤 *Name:* ${customerName.trim()}`,
      `📞 *Phone:* ${customerPhone.trim()}`,
      `📍 *Area:* ${selectedZone}${landmark ? ` (${landmark.trim()})` : ""}`,
      `🗺️ *Google Maps Pin:* ${googleMapsLink}`,
      `⏰ *Delivery Slot:* ${deliveryWindow}`,
      `--------------------------------`,
      `*ITEMS ORDERED:*`,
      ...lines,
      `--------------------------------`,
      `💰 *Total Paid via MoMo:* GH₵ ${subtotal.toFixed(2)}`,
      ...paymentLines,
      `--------------------------------`,
      `_Please confirm MoMo receipt so market shopping can begin!_`,
    ].join("\n");

    const whatsappNumber = "233506680765";
    const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

    setSubmitting(false);
    window.open(waUrl, "_blank");
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCategory === "ALL" || p.category_id === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.varieties?.some((v) => v.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 bg-emerald-800 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">CHOP2DOOR</h1>
            <p className="text-xs text-emerald-100">Your Market. Your Time. Your Doorstep.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowGuide(true)}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 text-xs sm:text-sm font-medium px-3 py-2 rounded-lg transition"
            >
              <Scale className="w-4 h-4" />
              <span className="hidden sm:inline">Measurement Guide</span>
              <span className="sm:hidden">Sizes</span>
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-3.5 py-2 rounded-lg shadow transition"
            >
              <ShoppingBasket className="w-5 h-5" />
              <span>Basket</span>
              {totalItems > 0 && (
                <span className="bg-emerald-950 text-white text-xs px-2 py-0.5 rounded-full">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero & About Us Banner */}
      <section className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white py-10 px-4">
        <div className="max-w-5xl mx-auto grid md:grid-cols-5 gap-8 items-center">
          <div className="md:col-span-3 space-y-4">
            <span className="inline-block bg-amber-400/20 text-amber-300 text-xs font-semibold px-3 py-1 rounded-full">
              Cape Coast Market Delivery • Evening Slots Available
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              Your market, your time, your doorstep!!!
            </h2>
            <p className="text-sm sm:text-base text-emerald-100 leading-relaxed">
              Welcome to <strong>CHOP2DOOR</strong> – Your Market. Your Time. Your Doorstep. We understand
              that busy schedules and demanding work hours can make it difficult to visit the market and shop
              for fresh foodstuffs. That&apos;s why we are here!
            </p>
            <p className="text-sm text-emerald-200 leading-relaxed">
              From fresh vegetables and fruits to local Ghanaian foodstuffs, meat, fish, grains and cereals,
              we help you get your market essentials without the stress of physically visiting the market.{" "}
              <strong className="text-white">At CHOP2DOOR, you make the order, and we take care of the market!</strong>
            </p>
          </div>

          <div className="md:col-span-2 bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Visual Measurement Guide
              </span>
              <button
                onClick={() => setShowGuide(true)}
                className="text-xs underline text-emerald-200 hover:text-white"
              >
                Enlarge
              </button>
            </div>
            <img
              src="/images/measurements.jpg"
              alt="1/2 Cup, 1 Cup, Olunka, and Rubber Bowl measurements"
              className="w-full h-44 object-cover rounded-xl border border-white/20"
            />
            <p className="text-xs text-emerald-100">
              Compare <strong>½ Cup</strong>, <strong>1 Cup</strong>, <strong>Olunka</strong>, and{" "}
              <strong>Rubber Bowl</strong> before choosing your quantities.
            </p>
          </div>
        </div>
      </section>

      {/* Search & Category Tabs */}
      <main className="max-w-6xl w-full mx-auto px-4 py-8 flex-1">
        {errorMessage && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
            <strong>Database Connection Notice:</strong> {errorMessage}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search maize, beans, yam, chicken, tomato..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                selectedCategory === "ALL"
                  ? "bg-emerald-800 text-white"
                  : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
              }`}
            >
              All Foodstuffs
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                  selectedCategory === cat.id
                    ? "bg-emerald-800 text-white"
                    : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Clean Photo-Free Product Grid */}
        {loading ? (
          <div className="text-center py-20 text-stone-500">Loading fresh market catalog...</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProducts.map((product) => {
              const sortedVariants = [...(product.product_variants || [])].sort(
                (a, b) => a.price_ghc - b.price_ghc
              );
              const activeVariantId = selectedVariants[product.id] || sortedVariants[0]?.id;
              const activeVariant = sortedVariants.find((v) => v.id === activeVariantId);

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between shadow-sm transition ${
                    product.in_stock ? "hover:shadow-md" : "opacity-60"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-stone-900">{product.name}</h3>
                      {!product.in_stock ? (
                        <span className="bg-red-100 text-red-700 font-bold text-xs px-2.5 py-1 rounded-lg whitespace-nowrap">
                          Out of Stock
                        </span>
                      ) : (
                        activeVariant && (
                          <span className="bg-emerald-50 text-emerald-800 font-extrabold text-sm px-2.5 py-1 rounded-lg whitespace-nowrap">
                            GH₵ {Number(activeVariant.price_ghc).toFixed(2)}
                          </span>
                        )
                      )}
                    </div>

                    {product.notes && (
                      <p className="text-xs text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg">
                        {product.notes}
                      </p>
                    )}

                    {product.varieties && product.varieties.length > 0 && (
                      <div>
                        <label className="block text-xs font-semibold text-stone-500 mb-1">
                          Select Type / Option
                        </label>
                        <select
                          disabled={!product.in_stock}
                          value={selectedVarieties[product.id] || product.varieties[0]}
                          onChange={(e) =>
                            setSelectedVarieties((prev) => ({ ...prev, [product.id]: e.target.value }))
                          }
                          className="w-full text-sm border border-stone-200 rounded-lg px-3 py-2 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        >
                          {product.varieties.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {product.prep_services && product.prep_services.length > 0 && (
                      <div>
                        <label className="block text-xs font-semibold text-stone-500 mb-1">
                          Preparation / Milling Service
                        </label>
                        <select
                          disabled={!product.in_stock}
                          value={selectedPreps[product.id] || product.prep_services[0]}
                          onChange={(e) =>
                            setSelectedPreps((prev) => ({ ...prev, [product.id]: e.target.value }))
                          }
                          className="w-full text-sm border border-stone-200 rounded-lg px-3 py-2 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        >
                          {product.prep_services.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-stone-500 mb-1">
                        Measurement / Size
                      </label>
                      <select
                        disabled={!product.in_stock}
                        value={activeVariantId}
                        onChange={(e) =>
                          setSelectedVariants((prev) => ({
                            ...prev,
                            [product.id]: Number(e.target.value),
                          }))
                        }
                        className="w-full text-sm border border-stone-200 rounded-lg px-3 py-2 bg-stone-50 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      >
                        {sortedVariants.map((variant) => (
                          <option key={variant.id} value={variant.id}>
                            {variant.unit_label} — GH₵ {Number(variant.price_ghc).toFixed(2)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    disabled={!product.in_stock}
                    onClick={() => addToCart(product)}
                    className={`mt-4 w-full font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition ${
                      product.in_stock
                        ? "bg-emerald-800 hover:bg-emerald-700 text-white"
                        : "bg-stone-200 text-stone-500 cursor-not-allowed"
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    {product.in_stock ? "Add to Market Basket" : "Currently Unavailable"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Delivery Areas Footer */}
      <footer className="bg-stone-900 text-stone-300 py-8 px-4 mt-12">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-6">
          <div>
            <h4 className="text-white font-bold text-lg">CHOP2DOOR</h4>
            <p className="text-xs text-stone-400 mt-1">
              Your market, your time, your doorstep!!!
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-2">
              Cape Coast Delivery Zones
            </p>
            <div className="flex flex-wrap gap-2">
              {zones.map((z) => (
                <span key={z.id} className="text-xs bg-stone-800 px-2.5 py-1 rounded-md">
                  {z.zone_name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* Measurement Guide Modal */}
      {showGuide && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p