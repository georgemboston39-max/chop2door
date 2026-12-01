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
  image_url: string | null;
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

// Real-world foodstuff photos matched automatically by item name (overridden if admin uploads a custom photo)
function getFoodstuffPhoto(product: Product): string {
  if (product.image_url) return product.image_url;
  const n = product.name.toLowerCase();

  if (n.includes("maize") || n.includes("corn"))
    return "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=600&q=80";
  if (n.includes("bambara"))
    return "https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=600&q=80";
  if (n.includes("soya") || n.includes("soy"))
    return "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80";
  if (n.includes("bean"))
    return "https://images.unsplash.com/photo-1551462147-ff29053bfc14?auto=format&fit=crop&w=600&q=80";
  if (n.includes("millet") || n.includes("tombrown") || n.includes("wheat"))
    return "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80";
  if (n.includes("gari"))
    return "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?auto=format&fit=crop&w=600&q=80";
  if (n.includes("rice"))
    return "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80";
  if (n.includes("agushie") || n.includes("akatiwa") || n.includes("werewere") || n.includes("groundnut"))
    return "https://images.unsplash.com/photo-1567892320421-1c657571ea4a?auto=format&fit=crop&w=600&q=80";
  if (n.includes("konkonte") || n.includes("cassava"))
    return "https://images.unsplash.com/photo-1598511757337-fe2cafc31ba0?auto=format&fit=crop&w=600&q=80";
  if (n.includes("yam") || n.includes("cocoyam"))
    return "https://images.unsplash.com/photo-1596097635121-14b63b7a0c19?auto=format&fit=crop&w=600&q=80";
  if (n.includes("plantain"))
    return "https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=600&q=80";
  if (n.includes("potato"))
    return "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80";
  if (n.includes("tomato"))
    return "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80";
  if (n.includes("pepper"))
    return "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=600&q=80";
  if (n.includes("onion"))
    return "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=600&q=80";
  if (n.includes("okro") || n.includes("okra"))
    return "https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?auto=format&fit=crop&w=600&q=80";
  if (n.includes("garden egg") || n.includes("aubergine"))
    return "https://images.unsplash.com/photo-1615484477778-ca3b77940c25?auto=format&fit=crop&w=600&q=80";
  if (n.includes("kontomire") || n.includes("spinach") || n.includes("cabbage") || n.includes("vegetable"))
    return "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80";
  if (n.includes("fish") || n.includes("kako") || n.includes("koobi") || n.includes("momoni") || n.includes("tilapia") || n.includes("herring"))
    return "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=600&q=80";
  if (n.includes("chicken"))
    return "https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=600&q=80";
  if (n.includes("beef") || n.includes("meat") || n.includes("goat"))
    return "https://images.unsplash.com/photo-1603048297172-c92544798d5a?auto=format&fit=crop&w=600&q=80";
  if (n.includes("palm oil"))
    return "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80";
  if (n.includes("oil") || n.includes("frytol"))
    return "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80";
  if (n.includes("sobolo") || n.includes("zomkom") || n.includes("brukina"))
    return "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=600&q=80";
  if (n.includes("sugar") || n.includes("salt"))
    return "https://images.unsplash.com/photo-1581441363689-1f3c3c414635?auto=format&fit=crop&w=600&q=80";

  return "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80";
}

export default function Chop2DoorStore() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Modals
  const [selectedCategory, setSelectedCategory] = useState<number | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showGuide, setShowGuide] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Product Customization State per card
  const [selectedVarieties, setSelectedVarieties] = useState<Record<number, string>>({});
  const [selectedPreps, setSelectedPreps] = useState<Record<number, string>>({});
  const [selectedVariants, setSelectedVariants] = useState<Record<number, number>>({});

  // Cart & Checkout State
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

  // GPS & Google Maps State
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

        {/* Product Grid With Real-World Photos */}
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
                  className={`bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col justify-between shadow-sm transition ${
                    product.in_stock ? "hover:shadow-md" : "opacity-60"
                  }`}
                >
                  <div>
                    {/* Real-world foodstuff photo banner */}
                    <div className="relative h-44 w-full bg-stone-100 overflow-hidden">
                      <img
                        src={getFoodstuffPhoto(product)}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                      {!product.in_stock ? (
                        <span className="absolute top-3 right-3 bg-red-600 text-white font-bold text-xs px-2.5 py-1 rounded-lg shadow">
                          Out of Stock
                        </span>
                      ) : (
                        activeVariant && (
                          <span className="absolute top-3 right-3 bg-emerald-900/95 text-white font-extrabold text-sm px-3 py-1 rounded-lg shadow">
                            GH₵ {Number(activeVariant.price_ghc).toFixed(2)}
                          </span>
                        )
                      )}
                    </div>

                    <div className="p-5 space-y-3">
                      <h3 className="text-lg font-bold text-stone-900">{product.name}</h3>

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
                  </div>

                  <div className="px-5 pb-5">
                    <button
                      disabled={!product.in_stock}
                      onClick={() => addToCart(product)}
                      className={`w-full font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition ${
                        product.in_stock
                          ? "bg-emerald-800 hover:bg-emerald-700 text-white"
                          : "bg-stone-200 text-stone-500 cursor-not-allowed"
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      {product.in_stock ? "Add to Market Basket" : "Currently Unavailable"}
                    </button>
                  </div>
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
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">CHOP2DOOR Measurement Size Guide</h3>
              <button onClick={() => setShowGuide(false)} className="p-1 rounded-lg hover:bg-stone-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src="/images/measurements.jpg"
              alt="Measurement guide showing 1/2 Cup, 1 Cup, Olunka, and Rubber Bowl"
              className="w-full rounded-xl object-contain max-h-[65vh]"
            />
            <p className="text-sm text-stone-600">
              Use this visual reference when selecting <strong>½ Cup</strong>, <strong>1 Cup</strong>,{" "}
              <strong>Olunka</strong>, or <strong>Rubber Bowl</strong> sizes.
            </p>
          </div>
        </div>
      )}

      {/* Slide-Over WhatsApp & GPS Checkout Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col justify-between overflow-y-auto">
            <div className="p-5 border-b border-stone-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                <ShoppingBasket className="w-5 h-5 text-emerald-800" />
                <h3 className="font-bold text-lg">Your Market Basket</h3>
              </div>
              <button onClick={() => setCartOpen(false)} className="p-1.5 rounded-lg hover:bg-stone-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 flex-1 space-y-6">
              {cart.length === 0 ? (
                <p className="text-center text-stone-500 py-12">
                  Your market basket is empty. Add foodstuffs to begin your order!
                </p>
              ) : (
                <>
                  {/* Basket Items */}
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 bg-stone-50 p-3 rounded-xl border border-stone-200"
                      >
                        <div className="flex-1">
                          <p className="font-bold text-sm text-stone-900">{item.productName}</p>
                          <p className="text-xs text-stone-500">
                            {[item.variety, item.prepService, item.unitLabel].filter(Boolean).join(" • ")}
                          </p>
                          <p className="text-xs font-bold text-emerald-800 mt-1">
                            GH₵ {(item.priceGhc * item.quantity).toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateQty(item.key, -1)}
                            className="p-1.5 bg-white border border-stone-200 rounded-lg hover:bg-stone-100"
                          >
                            {item.quantity === 1 ? (
                              <Trash2 className="w-3.5 h-3.5 text-red-600" />
                            ) : (
                              <Minus className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.key, 1)}
                            className="p-1.5 bg-white border border-stone-200 rounded-lg hover:bg-stone-100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Step 1: MoMo Payment Instructions Card */}
                  <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                      <Smartphone className="w-4 h-4 text-amber-700" />
                      <span>Step 1: Send MoMo Payment First</span>
                    </div>
                    <p className="text-xs text-amber-900/90 leading-relaxed">
                      Send <strong>GH₵ {subtotal.toFixed(2)}</strong> via Mobile Money before submitting your
                      order. Orders proceed to market shopping once payment is confirmed.
                    </p>
                    <div className="bg-white rounded-xl p-3 border border-amber-200 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-stone-500">Network:</span>
                        <span className="font-bold text-stone-900">{MOMO_NETWORK}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-stone-500">MoMo Number:</span>
                        <button
                          type="button"
                          onClick={copyMomoNumber}
                          className="font-extrabold text-emerald-800 flex items-center gap-1 hover:underline"
                        >
                          <span>{MOMO_NUMBER}</span>
                          {copiedMomo ? (
                            <Check className="w-3.5 h-3.5 text-green-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-stone-500">Account Name:</span>
                        <span className="font-bold text-stone-900">{MOMO_ACCOUNT_NAME}</span>
                      </div>
                    </div>
                  </div>

                  {/* Step 2: Delivery, GPS & Payment Proof Form */}
                  <form id="whatsapp-checkout" onSubmit={handleWhatsAppOrder} className="space-y-3 pt-1">
                    <h4 className="font-bold text-sm text-stone-800">Step 2: Payment Proof & Delivery Location</h4>

                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">
                        Upload MoMo Payment Screenshot (or send on WhatsApp)
                      </label>
                      <label className="flex items-center justify-center gap-2 w-full border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 rounded-xl px-3 py-3 text-xs font-semibold text-emerald-900 cursor-pointer transition">
                        <Upload className="w-4 h-4 text-emerald-700" />
                        <span>
                          {screenshotFile
                            ? `Selected: ${screenshotFile.name}`
                            : "Tap to attach MoMo receipt screenshot"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">
                        MoMo Transaction ID (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 29481048219"
                        value={momoTxId}
                        onChange={(e) => setMomoTxId(e.target.value)}
                        className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Kwame Mensah"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 024XXXXXXX"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">
                        <MapPin className="w-3.5 h-3.5 inline mr-1" />
                        Cape Coast Delivery Area *
                      </label>
                      <select
                        value={selectedZone}
                        onChange={(e) => setSelectedZone(e.target.value)}
                        className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2 bg-white"
                      >
                        {zones.map((z) => (
                          <option key={z.id} value={z.zone_name}>
                            {z.zone_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">
                        House / Office Landmark
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Near UCC Old Site Gate / Blue Kiosk"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2"
                      />
                    </div>

                    {/* GPS Pin & Live Google Map Preview */}
                    <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-stone-700">Exact Delivery Pin (GPS)</span>
                        <button
                          type="button"
                          onClick={captureGpsLocation}
                          disabled={locatingGps}
                          className="bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          {locatingGps
                            ? "Locating..."
                            : gpsCoords
                            ? "GPS Pin Captured ✓"
                            : "Pin My Exact Location"}
                        </button>
                      </div>

                      {gpsError && <p className="text-[11px] text-red-600">{gpsError}</p>}

                      {gpsCoords && (
                        <p className="text-[11px] text-emerald-800 font-medium">
                          Coordinates: {gpsCoords.lat.toFixed(5)}, {gpsCoords.lng.toFixed(5)}
                        </p>
                      )}

                      <div className="rounded-lg overflow-hidden border border-stone-200 h-36 w-full">
                        <iframe
                          title="Delivery Location Map"
                          src={mapEmbedUrl}
                          className="w-full h-full border-0"
                          loading="lazy"
                        />
                      </div>

                      <a
                        href={googleMapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Preview in Google Maps
                      </a>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">
                        <Clock className="w-3.5 h-3.5 inline mr-1" />
                        Preferred Delivery Time
                      </label>
                      <select
                        value={deliveryWindow}
                        onChange={(e) => setDeliveryWindow(e.target.value)}
                        className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2 bg-white"
                      >
                        <option>4:00 PM – 6:00 PM</option>
                        <option>6:00 PM – 8:00 PM (After Work)</option>
                        <option>8:00 PM – 9:30 PM (Late Evening)</option>
                        <option>Next Morning (7:00 AM – 9:00 AM)</option>
                      </select>
                    </div>
                  </form>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-stone-600">Foodstuffs Subtotal</span>
                  <span className="text-xl font-extrabold text-emerald-900">
                    GH₵ {subtotal.toFixed(2)}
                  </span>
                </div>
                <button
                  type="submit"
                  form="whatsapp-checkout"
                  disabled={submitting}
                  className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-lg transition"
                >
                  <MessageCircle className="w-5 h-5" />
                  {submitting ? "Uploading & Opening WhatsApp..." : "Send Order & Receipt via WhatsApp"}
                </button>
                <p className="text-[11px] text-center text-stone-500 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                  Attach your MoMo screenshot in WhatsApp if you didn&apos;t upload above
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}