"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ShoppingBag,
  Search,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  X,
  Upload,
  Navigation,
  Star,
  MessageCircle,
  Printer,
  Download,
  Receipt,
  Share2,
  Phone,
} from "lucide-react";
import FlyerShareModal from "@/components/FlyerShareModal";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const WHATSAPP_NUMBER = "0506680765";
const CALL_NUMBER = "0596102287";
const MOMO_NUMBER = "0530462111";
const STORE_URL = "https://chop2door.markets";
const MOMO_NAME = "Uzain Enterprise / Fazerat Khadijah Abubakar";
const LOGO_SRC = "/chop2door-logo.jpg";
const FLYER_SRC = LOGO_SRC;

const PRODUCT_IMAGE_MAP: Record<string, string> = {
  "bambara beans": "/products/Bambara Beans (Aboboi).jpeg",
  "bambara beans (aboboi)": "/products/Bambara Beans (Aboboi).jpeg",
  aboboi: "/products/Bambara Beans (Aboboi).jpeg",
  "burkina beans": "/products/Burkina Beans.jpeg",
  "butter beans": "/products/Butter Beans.jpeg",
  beef: "/products/Beef.jpeg",
  "cow meat": "/products/Cow Meat.jpeg",
  cow: "/products/Cow Meat.jpeg",
  "cassava dough": "/products/Cassava Dough.jpeg",
  "corn dough": "/products/Corn Dough.jpeg",
  "chicken back": "/products/Chicken Back (Only).jpeg",
  "chicken back (only)": "/products/Chicken Back (Only).jpeg",
  "chicken drums": "/products/Chicken Drums (Only).jpeg",
  "chicken drums (only)": "/products/Chicken Drums (Only).jpeg",
  "chicken drumsticks": "/products/Chicken Drums (Only).jpeg",
  "chicken wings": "/products/Chicken Wings (Only).jpeg",
  "chicken wings (only)": "/products/Chicken Wings (Only).jpeg",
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
  image_url?: string | null;
  image?: string | null;
  photo_url?: string | null;
  imageUrl?: string | null;
  image_path?: string | null;
  img_url?: string | null;
  thumbnail_url?: string | null;
  thumbnail?: string | null;
  media_url?: string | null;
  images?: unknown;
  variety_images?: unknown;
  variety_photos?: unknown;
  varietyPhotos?: unknown;
  variety_prices?: unknown;
  varieties?: string[] | null;
  prep_services?: string[] | null;
  notes?: string | null;
  in_stock: boolean;
  product_variants: Variant[];
};

type CartItem = {
  key: string;
  productId: number;
  productName: string;
  variety: string;
  prepService: string;
  unitLabel: string;
  priceGhc: number;
  quantity: number;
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

type OrderSummaryLine = {
  productName: string;
  variety?: string;
  prepService?: string;
  unitLabel: string;
  priceGhc: number;
  quantity: number;
};

type TrackedOrder = {
  order_code: string;
  customer_name: string;
  customer_phone: string;
  delivery_zone: string;
  landmark: string | null;
  delivery_window: string;
  subtotal_ghc: number;
  status: string;
  momo_transaction_id: string | null;
  payment_confirmed: boolean;
  created_at: string;
  items_summary: OrderSummaryLine[] | null;
};

type LocationZone = {
  name: string;
  lat: number;
  lng: number;
};

const LOCATION_ZONES: LocationZone[] = [
  { name: "Abura", lat: 5.125, lng: -1.255 },
  { name: "Kakumdo", lat: 5.134, lng: -1.258 },
  { name: "Esuekyir", lat: 5.138, lng: -1.246 },
  { name: "Ankaful", lat: 5.158, lng: -1.268 },
  { name: "C/poly areas", lat: 5.118, lng: -1.267 },
  { name: "Kotokuraba", lat: 5.107, lng: -1.246 },
  { name: "UCC", lat: 5.115, lng: -1.292 },
  { name: "Science", lat: 5.119, lng: -1.289 },
  { name: "Effutu", lat: 5.132, lng: -1.296 },
];

const DELIVERY_WINDOWS = [
  "Morning Slot (10:00 AM – 1:00 PM)",
  "Afternoon Slot (1:00 PM – 4:00 PM)",
  "Evening Slot (4:00 PM – 7:00 PM)",
];

function getDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestZoneByCoords(lat: number, lng: number): LocationZone {
  let nearest = LOCATION_ZONES[0];
  let bestDist = Infinity;
  for (const zone of LOCATION_ZONES) {
    const d = getDistanceKm(lat, lng, zone.lat, zone.lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = zone;
    }
  }
  return nearest;
}

function toGhanaIntlPhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  if (digits.startsWith("233")) return digits;
  return `233${digits}`;
}

function normalizeKey(value?: string | null): string {
  return (value || "")
    .toLowerCase()
    .replace(/\s*\(\d+\)\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanLabel(value?: string | null): string {
  return (value || "").toLowerCase().replace(/\s+/g, " ").trim();
}

function extractUrlFromValue(val: unknown): string | null {
  if (typeof val === "string" && val.trim().length > 0) {
    return val.trim();
  }
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const nested =
      obj.url ?? obj.image_url ?? obj.imageUrl ?? obj.photo_url ?? obj.path ?? obj.publicUrl;
    if (typeof nested === "string" && nested.trim().length > 0) {
      return nested.trim();
    }
  }
  return null;
}

function parseJsonIfString(val: unknown): unknown {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (
      (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
      (trimmed.startsWith("[") && trimmed.endsWith("]"))
    ) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return val;
      }
    }
  }
  return val;
}

function getVarietyOverridePrice(
  product: Product,
  selectedVariety?: string | null
): number | null {
  if (!selectedVariety) return null;
  const parsed = parseJsonIfString(product.variety_prices);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;

  const mapObj = parsed as Record<string, unknown>;
  const rawExact = selectedVariety.trim();
  const exactClean = cleanLabel(selectedVariety);

  const parsePriceVal = (val: unknown): number | null => {
    if (val === null || val === undefined || val === "") return null;
    const num = Number(val);
    return !Number.isNaN(num) && num >= 0 ? num : null;
  };

  if (rawExact in mapObj) {
    const direct = parsePriceVal(mapObj[rawExact]);
    if (direct !== null) return direct;
  }

  for (const [rawKey, rawVal] of Object.entries(mapObj)) {
    if (cleanLabel(rawKey) === exactClean) {
      const matched = parsePriceVal(rawVal);
      if (matched !== null) return matched;
    }
  }

  return null;
}

function getAdminVarietyPhoto(
  product: Product,
  selectedVariety?: string | null
): string | null {
  if (!selectedVariety) return null;
  const rawExact = selectedVariety.trim();
  const exactClean = cleanLabel(selectedVariety);
  const targetKey = normalizeKey(selectedVariety);
  if (!exactClean && !targetKey) return null;

  const record = product as Record<string, unknown>;
  const varietyContainers: unknown[] = [
    record.variety_images,
    record.variety_photos,
    record.varietyPhotos,
    record.varietyImages,
  ];

  for (const rawContainer of varietyContainers) {
    const container = parseJsonIfString(rawContainer);
    if (!container) continue;

    if (Array.isArray(container)) {
      for (const entry of container) {
        if (!entry || typeof entry !== "object") continue;
        const obj = entry as Record<string, unknown>;
        const rawLabel = String(obj.variety ?? obj.variety_name ?? obj.name ?? obj.label ?? "");
        const labelClean = cleanLabel(rawLabel);
        const label = normalizeKey(rawLabel);
        if (
          (labelClean && labelClean === exactClean) ||
          (label && (label === targetKey || label.includes(targetKey) || targetKey.includes(label)))
        ) {
          const found = extractUrlFromValue(obj);
          if (found) return found;
        }
      }
    } else if (typeof container === "object") {
      const mapObj = container as Record<string, unknown>;

      if (rawExact in mapObj) {
        const direct = extractUrlFromValue(mapObj[rawExact]);
        if (direct) return direct;
      }

      for (const [rawKey, rawVal] of Object.entries(mapObj)) {
        if (cleanLabel(rawKey) === exactClean) {
          const found = extractUrlFromValue(rawVal);
          if (found) return found;
        }
      }

      for (const [rawKey, rawVal] of Object.entries(mapObj)) {
        const key = normalizeKey(rawKey);
        if (key && (key === targetKey || key.includes(targetKey) || targetKey.includes(key))) {
          const found = extractUrlFromValue(rawVal);
          if (found) return found;
        }
      }
    }
  }

  return null;
}

function getMappedProductAsset(
  productName?: string | null,
  selectedVariety?: string | null
): string | null {
  const varietyKey = normalizeKey(selectedVariety);
  if (varietyKey && PRODUCT_IMAGE_MAP[varietyKey]) {
    return PRODUCT_IMAGE_MAP[varietyKey];
  }

  const nameKey = normalizeKey(productName);
  if (nameKey && PRODUCT_IMAGE_MAP[nameKey]) {
    return PRODUCT_IMAGE_MAP[nameKey];
  }

  for (const [key, assetPath] of Object.entries(PRODUCT_IMAGE_MAP)) {
    if (nameKey && nameKey.includes(key)) {
      return assetPath;
    }
  }

  return null;
}

function getProductDefaultImage(product: Product): string | null {
  const record = product as Record<string, unknown>;
  const candidates: unknown[] = [
    record.image_url,
    record.image,
    record.photo_url,
    record.imageUrl,
    record.image_path,
    record.img_url,
    record.thumbnail_url,
    record.thumbnail,
    record.media_url,
    record.images,
  ];

  for (const val of candidates) {
    const direct = extractUrlFromValue(val);
    if (direct) return direct;
    if (Array.isArray(val) && val.length > 0) {
      const first = extractUrlFromValue(val[0]);
      if (first) return first;
    }
  }

  return getMappedProductAsset(product.name, null);
}

function safeEncodePath(path: string): string {
  try {
    return encodeURI(decodeURI(path));
  } catch {
    return encodeURI(path);
  }
}

function resolveProductImageSrc(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const cleaned = rawUrl.trim().replace(/\\/g, "/");
  if (!cleaned) return null;
  if (
    cleaned.startsWith("http://") ||
    cleaned.startsWith("https://") ||
    cleaned.startsWith("data:image/")
  ) {
    return cleaned;
  }
  if (cleaned.startsWith("/")) {
    return safeEncodePath(cleaned);
  }
  if (cleaned.startsWith("public/")) {
    return safeEncodePath(`/${cleaned.replace(/^public\//, "")}`);
  }
  const normalizedBucketPath = cleaned.replace(/^product-images\//, "");
  const { data } = supabase.storage
    .from("product-images")
    .getPublicUrl(normalizedBucketPath);
  return data?.publicUrl || safeEncodePath(`/products/${cleaned.replace(/^products\//, "")}`);
}

function getImageCandidateChain(product: Product, selectedVariety?: string | null): string[] {
  const rawList: (string | null)[] = [
    getAdminVarietyPhoto(product, selectedVariety),
    getMappedProductAsset(product.name, selectedVariety),
    getProductDefaultImage(product),
    getMappedProductAsset(product.name, null),
  ];

  const resolved: string[] = [];
  const seen = new Set<string>();

  for (const raw of rawList) {
    const src = resolveProductImageSrc(raw);
    if (!src || seen.has(src)) continue;
    seen.add(src);
    resolved.push(src);

    // If a local /products/*.jpeg path fails, try .jpg and .png variants
    if (src.startsWith("/products/")) {
      for (const ext of [".jpg", ".jpeg", ".png", ".webp"]) {
        const alt = src.replace(/\.(jpe?g|png|webp)$/i, ext);
        if (!seen.has(alt)) {
          seen.add(alt);
          resolved.push(alt);
        }
      }
    }
  }

  return resolved;
}

export default function CustomerStorefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [candidateIndex, setCandidateIndex] = useState<Record<string, number>>({});

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedVariants, setSelectedVariants] = useState<Record<number, number>>({});
  const [selectedVarieties, setSelectedVarieties] = useState<Record<number, string>>({});
  const [priceSource, setPriceSource] = useState<Record<number, "variety" | "variant">>({});
  const [selectedPreps, setSelectedPreps] = useState<Record<number, string>>({});
  const [addedFlashId, setAddedFlashId] = useState<number | null>(null);

  const imageAreaRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const [flyerModalOpen, setFlyerModalOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryZone, setDeliveryZone] = useState("");
  const [deliveryWindow, setDeliveryWindow] = useState(DELIVERY_WINDOWS[0]);
  const [landmark, setLandmark] = useState("");
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const [momoTxnId, setMomoTxnId] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [placedOrderSuccess, setPlacedOrderSuccess] = useState<{
    order: TrackedOrder;
    waUrl: string;
  } | null>(null);

  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [trackCodeInput, setTrackCodeInput] = useState("");
  const [trackingBusy, setTrackingBusy] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<TrackedOrder | null>(null);

  const [reviewName, setReviewName] = useState("");
  const [reviewZone, setReviewZone] = useState("UCC");
  const [reviewOrderCode, setReviewOrderCode] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    const fetchStoreData = async () => {
      setLoading(true);
      const [prodRes, revRes] = await Promise.all([
        supabase.from("products").select("*, product_variants(*)").order("name"),
        supabase
          .from("reviews")
          .select("*")
          .eq("is_visible", true)
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

      if (!prodRes.error && prodRes.data) {
        const list = prodRes.data as Product[];
        setProducts(list);
        setCandidateIndex({});

        const defaultVars: Record<number, number> = {};
        const defaultVariety: Record<number, string> = {};
        const defaultPriceSource: Record<number, "variety" | "variant"> = {};
        const defaultPrep: Record<number, string> = {};

        list.forEach((p) => {
          const sortedVars = [...(p.product_variants || [])].sort(
            (a, b) => Number(a.price_ghc) - Number(b.price_ghc)
          );
          if (sortedVars[0]) defaultVars[p.id] = sortedVars[0].id;
          if (p.varieties && p.varieties.length > 0) {
            const firstVariety = p.varieties[0];
            defaultVariety[p.id] = firstVariety;
            if (getVarietyOverridePrice(p, firstVariety) !== null) {
              defaultPriceSource[p.id] = "variety";
            }
          }
          if (p.prep_services && p.prep_services.length > 0) defaultPrep[p.id] = p.prep_services[0];
        });

        setSelectedVariants(defaultVars);
        setSelectedVarieties(defaultVariety);
        setPriceSource(defaultPriceSource);
        setSelectedPreps(defaultPrep);
      }

      if (!revRes.error && revRes.data) {
        setReviews(revRes.data as CustomerReview[]);
      }

      setLoading(false);
    };

    fetchStoreData();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return products.filter((p) => {
      if (selectedCategory !== "All" && (p.category || "General") !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.notes || "").toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const showInPictureArea = (productId: number, variety?: string) => {
    if (variety !== undefined) {
      setSelectedVarieties((prev) => ({ ...prev, [productId]: variety }));
      setPriceSource((prev) => ({ ...prev, [productId]: "variety" }));
    }
  };

  const getActivePriceGhc = (
    product: Product,
    activeVariety: string | null,
    activeVar: Variant | undefined
  ): number => {
    const source = priceSource[product.id];
    const varietyOverride = getVarietyOverridePrice(product, activeVariety);

    if (source === "variety" && varietyOverride !== null) {
      return varietyOverride;
    }
    if (activeVar) {
      return Number(activeVar.price_ghc);
    }
    if (varietyOverride !== null) {
      return varietyOverride;
    }
    return 0;
  };

  const handleAddToCart = (product: Product) => {
    if (!product.in_stock) return;
    const sortedVars = [...(product.product_variants || [])].sort(
      (a, b) => Number(a.price_ghc) - Number(b.price_ghc)
    );
    const chosenVarId = selectedVariants[product.id] ?? sortedVars[0]?.id;
    const variant = sortedVars.find((v) => v.id === chosenVarId) || sortedVars[0];
    const variety =
      selectedVarieties[product.id] ||
      (product.varieties && product.varieties[0]) ||
      "";
    const priceGhc = getActivePriceGhc(product, variety || null, variant);
    if (!variant && getVarietyOverridePrice(product, variety || null) === null) return;

    const unitLabel =
      priceSource[product.id] === "variety" &&
      variety &&
      getVarietyOverridePrice(product, variety) !== null
        ? `${variety} Price`
        : variant?.unit_label || "Standard";

    const prepService = selectedPreps[product.id] || "";
    const key = `${product.id}|${variant?.id ?? "var"}|${variety}|${prepService}|${priceGhc}`;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          productName: product.name,
          variety,
          prepService,
          unitLabel,
          priceGhc: Number(priceGhc),
          quantity: 1,
        },
      ];
    });

    setAddedFlashId(product.id);
    setTimeout(() => setAddedFlashId((prev) => (prev === product.id ? null : prev)), 1100);
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const itemsSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceGhc * item.quantity, 0),
    [cart]
  );

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setCheckoutError("GPS location is not supported on this browser.");
      return;
    }
    setLocatingGps(true);
    setCheckoutError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setGpsCoords(coords);
        if (!deliveryZone) {
          const nearest = findNearestZoneByCoords(coords.lat, coords.lng);
          setDeliveryZone(nearest.name);
        }
        setLocatingGps(false);
      },
      () => {
        setLocatingGps(false);
        setCheckoutError("Could not read GPS pin—please select your area or type your landmark.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (cart.length === 0) {
      setCheckoutError("Your basket is empty.");
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setCheckoutError("Please enter your name and active phone/WhatsApp number.");
      return;
    }

    setSubmittingOrder(true);

    let uploadedReceiptUrl: string | null = null;
    if (receiptFile) {
      const ext = receiptFile.name.split(".").pop() || "jpg";
      const filePath = `receipts/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from("momo-receipts")
        .upload(filePath, receiptFile, { upsert: true });

      if (!uploadErr) {
        const { data: pub } = supabase.storage.from("momo-receipts").getPublicUrl(filePath);
        uploadedReceiptUrl = pub?.publicUrl || null;
      }
    }

    const orderCode = `C2D-${Math.floor(1000 + Math.random() * 9000)}`;
    const mapsUrl = gpsCoords
      ? `https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`
      : null;

    const fullItemsSummary: OrderSummaryLine[] = cart.map((c) => ({
      productName: c.productName,
      variety: c.variety || undefined,
      prepService: c.prepService || undefined,
      unitLabel: c.unitLabel,
      priceGhc: c.priceGhc,
      quantity: c.quantity,
    }));

    const createdAtIso = new Date().toISOString();
    const zoneForRecord =
      deliveryZone.trim() ||
      (gpsCoords ? findNearestZoneByCoords(gpsCoords.lat, gpsCoords.lng).name : "Cape Coast");

    const { error: insertErr } = await supabase.from("orders").insert({
      order_code: orderCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      delivery_zone: zoneForRecord,
      landmark: landmark.trim() || null,
      delivery_window: deliveryWindow,
      items_summary: fullItemsSummary,
      subtotal_ghc: itemsSubtotal,
      status: "Awaiting MoMo Verification",
      momo_transaction_id: momoTxnId.trim() || null,
      momo_receipt_url: uploadedReceiptUrl,
      payment_confirmed: false,
      latitude: gpsCoords?.lat ?? null,
      longitude: gpsCoords?.lng ?? null,
      google_maps_url: mapsUrl,
    });

    setSubmittingOrder(false);

    if (insertErr) {
      setCheckoutError(`Could not submit order: ${insertErr.message}`);
      return;
    }

    const itemsLines = cart
      .map(
        (i) =>
          `• ${i.quantity}x ${i.productName}${i.variety ? ` (${i.variety})` : ""}${
            i.prepService ? ` [${i.prepService}]` : ""
          } (${i.unitLabel}) - GH₵ ${(i.priceGhc * i.quantity).toFixed(2)}`
      )
      .join("\n");

    const waMsg =
      `Hello CHOP2DOOR! I just placed an order:\n` +
      `*Order Code:* ${orderCode}\n` +
      `*Name:* ${customerName.trim()}\n` +
      `*Area:* ${zoneForRecord}\n` +
      `*Window:* ${deliveryWindow}\n` +
      `${landmark.trim() ? `*Landmark:* ${landmark.trim()}\n` : ""}` +
      `${mapsUrl ? `*GPS Pin:* ${mapsUrl}\n` : ""}` +
      `${momoTxnId.trim() ? `*MoMo Txn ID:* ${momoTxnId.trim()}\n` : ""}` +
      `*Total:* GH₵ ${itemsSubtotal.toFixed(2)}\n\n` +
      `*Items:*\n${itemsLines}`;

    const waUrl = `https://wa.me/${toGhanaIntlPhone(WHATSAPP_NUMBER)}?text=${encodeURIComponent(
      waMsg
    )}`;

    const createdOrderObj: TrackedOrder = {
      order_code: orderCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      delivery_zone: zoneForRecord,
      landmark: landmark.trim() || null,
      delivery_window: deliveryWindow,
      subtotal_ghc: itemsSubtotal,
      status: "Awaiting MoMo Verification",
      momo_transaction_id: momoTxnId.trim() || null,
      payment_confirmed: false,
      created_at: createdAtIso,
      items_summary: fullItemsSummary,
    };

    setPlacedOrderSuccess({ order: createdOrderObj, waUrl });
    setCart([]);
    setMomoTxnId("");
    setReceiptFile(null);
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackedOrder(null);

    const code = trackCodeInput.trim().toUpperCase();
    if (!code) return;

    setTrackingBusy(true);
    const { data, error } = await supabase
      .from("orders")
      .select(
        "order_code, customer_name, customer_phone, delivery_zone, landmark, delivery_window, subtotal_ghc, status, momo_transaction_id, payment_confirmed, created_at, items_summary"
      )
      .eq("order_code", code)
      .maybeSingle();

    setTrackingBusy(false);

    if (error) {
      setTrackError(error.message);
      return;
    }
    if (!data) {
      setTrackError(`No order found with code "${code}". Check your code (e.g. C2D-4821).`);
      return;
    }

    setTrackedOrder(data as TrackedOrder);
  };

  const handlePrintCustomerReceipt = (order: TrackedOrder) => {
    const receiptWin = window.open("", "_blank", "width=520,height=780");
    if (!receiptWin) {
      window.print();
      return;
    }

    const lines = order.items_summary || [];
    const itemsRowsHtml = lines
      .map(
        (item) => `
        <tr>
          <td style="padding:7px 4px;border-bottom:1px dashed #d6d3d1;">
            <strong>${item.quantity} × ${item.productName}</strong>
            <div style="font-size:11px;color:#57534e;">
              ${[item.variety, item.prepService, item.unitLabel].filter(Boolean).join(" • ")}
            </div>
          </td>
          <td style="padding:7px 4px;border-bottom:1px dashed #d6d3d1;text-align:right;font-weight:700;white-space:nowrap;">
            GH₵ ${(Number(item.priceGhc) * Number(item.quantity)).toFixed(2)}
          </td>
        </tr>`
      )
      .join("");

    receiptWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>CHOP2DOOR Receipt - ${order.order_code}</title>
        </head>
        <body style="font-family:'Segoe UI',Arial,sans-serif;background:#f5f5f4;padding:20px;color:#1c1917;">
          <div style="max-width:420px;margin:0 auto;background:#ffffff;border:1px solid #d6d3d1;border-radius:14px;padding:22px;">
            <div style="text-align:center;border-bottom:2px solid #064e3b;padding-bottom:12px;margin-bottom:14px;">
              <img src="${window.location.origin}${LOGO_SRC}" alt="CHOP2DOOR Logo" style="width:76px;height:76px;object-fit:contain;margin:0 auto 6px;display:block;border-radius:999px;" />
              <div style="display:inline-block;background:#064e3b;color:#fbbf24;font-weight:900;font-size:11px;padding:3px 10px;border-radius:999px;letter-spacing:1px;">
                OFFICIAL CUSTOMER RECEIPT
              </div>
              <h1 style="margin:6px 0 2px;font-size:22px;color:#064e3b;">CHOP2DOOR</h1>
              <p style="margin:0;font-size:11px;color:#57534e;">Fresh Market Foodstuffs &amp; Milling • Cape Coast, Ghana</p>
              <p style="margin:2px 0 0;font-size:11px;color:#57534e;">Daily Deliveries: 10:00 AM – 7:00 PM • WhatsApp: ${WHATSAPP_NUMBER} • Call: ${CALL_NUMBER} • MoMo: ${MOMO_NUMBER}</p>
            </div>

            <div style="background:#f5f5f4;border-radius:10px;padding:10px 12px;font-size:12px;margin-bottom:14px;line-height:1.6;">
              <div><strong>Receipt / Order No:</strong> ${order.order_code}</div>
              <div><strong>Date:</strong> ${new Date(order.created_at).toLocaleString("en-GH", {
                dateStyle: "medium",
                timeStyle: "short",
              })}</div>
              <div><strong>Customer:</strong> ${order.customer_name}${
      order.customer_phone ? ` (${order.customer_phone})` : ""
    }</div>
              <div><strong>Delivery Area:</strong> ${order.delivery_zone}</div>
              <div><strong>Delivery Window:</strong> ${order.delivery_window}</div>
              ${order.landmark ? `<div><strong>Landmark:</strong> ${order.landmark}</div>` : ""}
              ${
                order.momo_transaction_id
                  ? `<div><strong>MoMo Txn ID:</strong> ${order.momo_transaction_id}</div>`
                  : ""
              }
              <div><strong>Payment Status:</strong> ${
                order.payment_confirmed ? "VERIFIED PAID ✓" : "Awaiting MoMo Verification"
              }</div>
              <div><strong>Order Status:</strong> ${order.status}</div>
            </div>

            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="border-bottom:1px solid #064e3b;color:#064e3b;text-align:left;">
                  <th style="padding:5px 4px;">Item &amp; Prep</th>
                  <th style="padding:5px 4px;text-align:right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${itemsRowsHtml}
              </tbody>
            </table>

            <div style="margin-top:14px;padding-top:10px;border-top:2px solid #064e3b;display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:900;color:#064e3b;">
              <span>GRAND TOTAL</span>
              <span>GH₵ ${Number(order.subtotal_ghc).toFixed(2)}</span>
            </div>

            <p style="margin:16px 0 0;text-align:center;font-size:11px;color:#78716c;">
              Thank you for shopping with CHOP2DOOR Cape Coast!<br/>
              WhatsApp: ${WHATSAPP_NUMBER} • Call: ${CALL_NUMBER} • MoMo: ${MOMO_NUMBER} (${MOMO_NAME})
            </p>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `);
    receiptWin.document.close();
  };

  const handleDownloadTextReceipt = (order: TrackedOrder) => {
    const lines = (order.items_summary || []).map(
      (i) =>
        `  - ${i.quantity}x ${i.productName}${i.variety ? ` (${i.variety})` : ""}${
          i.prepService ? ` [${i.prepService}]` : ""
        } (${i.unitLabel}): GHC ${(Number(i.priceGhc) * Number(i.quantity)).toFixed(2)}`
    );

    const content = [
      "==========================================",
      "         CHOP2DOOR CAPE COAST",
      "       OFFICIAL CUSTOMER RECEIPT",
      "==========================================",
      `Order Number   : ${order.order_code}`,
      `Date           : ${new Date(order.created_at).toLocaleString("en-GH")}`,
      `Customer       : ${order.customer_name}`,
      order.customer_phone ? `Phone          : ${order.customer_phone}` : null,
      `Delivery Area  : ${order.delivery_zone}`,
      `Delivery Slot  : ${order.delivery_window}`,
      order.landmark ? `Landmark       : ${order.landmark}` : null,
      order.momo_transaction_id ? `MoMo Txn ID    : ${order.momo_transaction_id}` : null,
      `Payment Status : ${order.payment_confirmed ? "VERIFIED PAID" : "Awaiting Verification"}`,
      `Order Status   : ${order.status}`,
      "------------------------------------------",
      "ITEMS:",
      ...lines,
      "------------------------------------------",
      `GRAND TOTAL    : GHC ${Number(order.subtotal_ghc).toFixed(2)}`,
      "==========================================",
      "Deliveries Daily: 10:00 AM - 7:00 PM",
      `WhatsApp       : ${WHATSAPP_NUMBER}`,
      `Call Line      : ${CALL_NUMBER}`,
      `MoMo Line      : ${MOMO_NUMBER} (${MOMO_NAME})`,
    ]
      .filter(Boolean)
      .join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CHOP2DOOR-Receipt-${order.order_code}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewNotice(null);

    if (!reviewName.trim() || !reviewComment.trim()) {
      setReviewNotice({ type: "error", text: "Please enter your name and review comment." });
      return;
    }

    setSubmittingReview(true);
    const { data, error } = await supabase
      .from("reviews")
      .insert({
        customer_name: reviewName.trim(),
        delivery_zone: reviewZone.trim() || null,
        order_code: reviewOrderCode.trim().toUpperCase() || null,
        rating: reviewRating,
        comment: reviewComment.trim(),
        is_visible: true,
      })
      .select()
      .single();

    setSubmittingReview(false);

    if (error) {
      setReviewNotice({ type: "error", text: error.message });
      return;
    }

    if (data) {
      setReviews((prev) => [data as CustomerReview, ...prev]);
    }
    setReviewName("");
    setReviewOrderCode("");
    setReviewComment("");
    setReviewRating(5);
    setReviewNotice({
      type: "success",
      text: "Thank you! Your review has been posted.",
    });
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col pb-20 sm:pb-0">
      {/* Compact Promo Ticker Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-emerald-950 text-[11px] sm:text-xs font-extrabold py-1.5 px-3 text-center tracking-wide">
        <span>🌾 Fresh Market &amp; Milling • Daily Delivery 10 AM – 7 PM</span>
      </div>

      {/* Clean Sticky Storefront Header */}
      <header className="sticky top-0 z-40 bg-emerald-950/95 backdrop-blur-md text-white border-b border-emerald-800/80 shadow-md">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white p-0.5 shadow-md ring-2 ring-amber-400/80 overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src={LOGO_SRC}
                alt="CHOP2DOOR Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-base sm:text-xl tracking-tight text-white truncate">
                  CHOP<span className="text-amber-400">2</span>DOOR
                </span>
                <span className="bg-emerald-800/90 border border-emerald-600/60 text-amber-300 text-[9px] sm:text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0">
                  CAPE COAST
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-emerald-200/90 font-medium">
                Clean Market Foodstuffs &amp; Fresh Milling • WhatsApp: {WHATSAPP_NUMBER} • Call: {CALL_NUMBER} • MoMo: {MOMO_NUMBER}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFlyerModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 border border-amber-400/60 text-amber-300 text-xs font-extrabold px-3 py-2 rounded-xl transition"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Flyer</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTrackError(null);
                setTrackModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 border border-emerald-700 text-emerald-100 text-xs font-bold px-3 py-2 rounded-xl transition"
            >
              <Receipt className="w-3.5 h-3.5 text-amber-400" />
              <span>Track / Receipt</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPlacedOrderSuccess(null);
                setCartOpen(true);
              }}
              className="relative inline-flex items-center gap-1.5 sm:gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-emerald-950 text-xs sm:text-sm font-black px-3.5 py-2 rounded-xl shadow-md transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Basket</span>
              {totalCartCount > 0 && (
                <span className="bg-emerald-950 text-amber-300 text-[11px] font-black px-1.5 py-0.5 rounded-full">
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Quick Utility Strip */}
        <div className="sm:hidden border-t border-emerald-800/70 bg-emerald-900/60 px-3.5 py-2 flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setFlyerModalOpen(true)}
            className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-950/80 border border-amber-400/40 text-amber-300 font-extrabold py-1.5 rounded-lg"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Flyer</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setTrackError(null);
              setTrackModalOpen(true);
            }}
            className="flex-1 inline-flex items-center justify-center gap-1 bg-emerald-950/80 border border-emerald-700/80 text-emerald-100 font-bold py-1.5 rounded-lg"
          >
            <Receipt className="w-3.5 h-3.5 text-amber-400" />
            <span>Track / Receipt</span>
          </button>
        </div>
      </header>

      {/* Spacious, Mobile-First Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative max-w-6xl mx-auto px-4 py-7 sm:py-12 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold text-amber-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Cups, Olunkas &amp; Rubbers • Cape Coast</span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black tracking-tight leading-[1.2]">
              Fresh Market Foodstuffs &amp;{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400">
                Clean Corn &amp; Millet Milling
              </span>{" "}
              to Your Door.
            </h1>

            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-xl leading-relaxed">
              Hand-sorted grains, beans, gari, tubers, fish &amp; palm oil from Kotokuraba &amp;
              Abura markets—cleaned, milled, and delivered{" "}
              <strong>10:00 AM – 7:00 PM</strong>.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              <a
                href="#market-catalog"
                className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-emerald-950 font-black text-sm px-5 py-3 rounded-xl shadow-lg transition"
              >
                <span>Shop Market Items</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href={`tel:${CALL_NUMBER}`}
                className="sm:hidden inline-flex items-center justify-center gap-2 bg-white/10 border border-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl"
              >
                <Phone className="w-3.5 h-3.5 text-amber-300" />
                <span>Call: {CALL_NUMBER} • WhatsApp: {WHATSAPP_NUMBER}</span>
              </a>
            </div>
          </div>

          {/* Highlight Card */}
          <div className="hidden md:block lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-white p-0.5 shadow-md ring-2 ring-amber-300/70 overflow-hidden shrink-0">
                    <img
                      src={LOGO_SRC}
                      alt="CHOP2DOOR Brand Emblem"
                      className="w-full h-full object-contain rounded-full"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                      Daily Delivery Hours
                    </span>
                    <h2 className="font-black text-base text-white">
                      10:00 AM – 7:00 PM Drop-off
                    </h2>
                  </div>
                </div>
                <span className="bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0">
                  Open
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-2xl p-3">
                  <p className="font-black text-amber-300 text-sm">100% Measured</p>
                  <p className="text-[11px] text-emerald-100/80 mt-0.5">
                    Exact Cups, Olunkas &amp; Rubbers
                  </p>
                </div>
                <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-2xl p-3">
                  <p className="font-black text-amber-300 text-sm">Custom Prep</p>
                  <p className="text-[11px] text-emerald-100/80 mt-0.5">
                    Washed, stone-picked, or milled smooth
                  </p>
                </div>
                <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-2xl p-3">
                  <p className="font-black text-amber-300 text-sm">Instant Receipt</p>
                  <p className="text-[11px] text-emerald-100/80 mt-0.5">
                    Print or download anytime with order code
                  </p>
                </div>
                <div className="bg-emerald-950/60 border border-emerald-800/80 rounded-2xl p-3">
                  <p className="font-black text-amber-300 text-sm">Doorstep Drop</p>
                  <p className="text-[11px] text-emerald-100/80 mt-0.5">
                    UCC, Abura, Kotokuraba &amp; more
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog & Storefront */}
      <main
        id="market-catalog"
        className="max-w-6xl w-full mx-auto px-3.5 sm:px-4 py-6 sm:py-8 space-y-6 sm:space-y-10 flex-1"
      >
        {/* Search & Horizontal Swipeable Categories */}
        <section className="bg-white border border-stone-200 rounded-2xl p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="font-black text-base sm:text-xl text-emerald-950">
                Cape Coast Market Foodstuffs
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-500">
                Select variety, prep/milling, and measurement size
              </p>
            </div>

            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search maize, gari, beans, fish..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition ${
                  selectedCategory === cat
                    ? "bg-emerald-900 text-amber-300 shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* Products Grid */}
        {loading ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
            Loading fresh market foodstuffs...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-500">
            No foodstuffs match your search.
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredProducts.map((product) => {
              const sortedVars = [...(product.product_variants || [])].sort(
                (a, b) => Number(a.price_ghc) - Number(b.price_ghc)
              );
              const activeVarId = selectedVariants[product.id] ?? sortedVars[0]?.id;
              const activeVar =
                sortedVars.find((v) => v.id === activeVarId) || sortedVars[0];
              const activeVariety =
                selectedVarieties[product.id] ||
                (product.varieties && product.varieties[0]) ||
                null;
              const activePrice = getActivePriceGhc(product, activeVariety, activeVar);
              const candidates = getImageCandidateChain(product, activeVariety);
              const chainKey = `${product.id}|${activeVariety || ""}`;
              const idx = candidateIndex[chainKey] ?? 0;
              const imgToRender = candidates[idx] ?? null;

              return (
                <div
                  key={product.id}
                  onClick={() => showInPictureArea(product.id)}
                  className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4 shadow-xs cursor-pointer transition ${
                    product.in_stock
                      ? "border-stone-200 hover:border-emerald-300"
                      : "border-stone-200 opacity-70"
                  }`}
                >
                  <div className="space-y-3.5">
                    {imgToRender && (
                      <div
                        ref={(node) => {
                          imageAreaRefs.current[product.id] = node;
                        }}
                        className="w-full h-44 rounded-xl overflow-hidden bg-stone-100 border border-stone-200/80"
                      >
                        <img
                          src={imgToRender}
                          alt={
                            activeVariety
                              ? `${product.name} - ${activeVariety}`
                              : product.name
                          }
                          onError={() => {
                            setCandidateIndex((prev) => {
                              const current = prev[chainKey] ?? 0;
                              if (current + 1 < candidates.length) {
                                return { ...prev, [chainKey]: current + 1 };
                              }
                              return { ...prev, [chainKey]: candidates.length };
                            });
                          }}
                          className="w-full h-full object-cover transition-opacity duration-150"
                        />
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        {product.category && (
                          <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                            {product.category}
                          </span>
                        )}
                        <h3 className="font-black text-base sm:text-lg text-stone-900 leading-snug">
                          {product.name}
                        </h3>
                      </div>

                      <span
                        className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                          product.in_stock
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {product.in_stock ? "In Stock" : "Out"}
                      </span>
                    </div>

                    {product.notes && (
                      <p className="text-xs text-stone-500 leading-relaxed">{product.notes}</p>
                    )}

                    {product.varieties && product.varieties.length > 0 && (
                      <div
                        className="space-y-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="block text-[11px] font-bold text-stone-600">
                          Variety:
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {product.varieties.map((v) => {
                            const selected =
                              (selectedVarieties[product.id] || product.varieties![0]) === v;
                            const vPrice = getVarietyOverridePrice(product, v);
                            return (
                              <button
                                key={v}
                                type="button"
                                onClick={() => showInPictureArea(product.id, v)}
                                className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition ${
                                  selected
                                    ? "bg-emerald-900 border-emerald-900 text-white"
                                    : "bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100"
                                }`}
                              >
                                <span>{v}</span>
                                {vPrice !== null && (
                                  <span
                                    className={`ml-1.5 text-[11px] ${
                                      selected ? "text-amber-300 font-extrabold" : "text-emerald-800 font-extrabold"
                                    }`}
                                  >
                                    GH₵ {vPrice.toFixed(2)}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {product.prep_services && product.prep_services.length > 0 && (
                      <div
                        className="space-y-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="block text-[11px] font-bold text-stone-600">
                          Prep / Milling Option:
                        </label>
                        <select
                          value={selectedPreps[product.id] || product.prep_services[0]}
                          onChange={(e) =>
                            setSelectedPreps((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-full text-xs font-bold border border-stone-300 rounded-xl px-3 py-2.5 bg-stone-50"
                        >
                          {product.prep_services.map((prep) => (
                            <option key={prep} value={prep}>
                              {prep}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {sortedVars.length > 0 && (
                      <div
                        className="space-y-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="block text-[11px] font-bold text-stone-600">
                          Measurement Size:
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {sortedVars.map((variant) => {
                            const isSelected =
                              priceSource[product.id] !== "variety" &&
                              activeVar?.id === variant.id;
                            return (
                              <button
                                key={variant.id}
                                type="button"
                                onClick={() => {
                                  setSelectedVariants((prev) => ({
                                    ...prev,
                                    [product.id]: variant.id,
                                  }));
                                  setPriceSource((prev) => ({
                                    ...prev,
                                    [product.id]: "variant",
                                  }));
                                }}
                                className={`text-left px-3 py-2.5 rounded-xl border text-xs transition ${
                                  isSelected
                                    ? "bg-amber-50 border-amber-400 text-emerald-950 font-extrabold"
                                    : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
                                }`}
                              >
                                <span className="block truncate">{variant.unit_label}</span>
                                <span className="text-xs font-black text-emerald-800 mt-0.5 block">
                                  GH₵ {Number(variant.price_ghc).toFixed(2)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    className="pt-3.5 border-t border-stone-100 flex items-center justify-between gap-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div>
                      <span className="text-[10px] font-bold text-stone-400 uppercase block">
                        Price
                      </span>
                      <span className="text-lg font-black text-emerald-950">
                        GH₵ {activePrice.toFixed(2)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={
                        !product.in_stock ||
                        (!activeVar && getVarietyOverridePrice(product, activeVariety) === null)
                      }
                      onClick={() => handleAddToCart(product)}
                      className={`inline-flex items-center justify-center gap-1.5 text-xs font-extrabold px-4 py-3 rounded-xl transition ${
                        !product.in_stock
                          ? "bg-stone-200 text-stone-500 cursor-not-allowed"
                          : addedFlashId === product.id
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-900 hover:bg-emerald-800 text-amber-300"
                      }`}
                    >
                      {addedFlashId === product.id ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Added!</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>Add to Basket</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Customer Reviews Showcase & Submission */}
        <section className="bg-white border border-stone-200 rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-4">
            <div>
              <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                Verified Cape Coast Feedback
              </span>
              <h2 className="font-black text-lg sm:text-xl text-emerald-950">
                What Our Customers Say
              </h2>
            </div>
            <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-extrabold text-amber-950 self-start sm:self-auto">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Trusted across UCC, Abura &amp; Cape Coast</span>
            </div>
          </div>

          {reviews.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-stone-50 border border-stone-200/80 rounded-2xl p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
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
                    <p className="text-xs text-stone-700 leading-relaxed">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <div className="pt-2 border-t border-stone-200/70 text-[11px]">
                    <p className="font-extrabold text-stone-900">{rev.customer_name}</p>
                    <p className="text-stone-500">
                      {rev.delivery_zone || "Cape Coast"}
                      {rev.order_code ? ` • ${rev.order_code}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmitReview}
            className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-3 text-xs"
          >
            <h3 className="font-extrabold text-sm text-emerald-950">
              Share Your Experience
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                placeholder="Your Name *"
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                className="bg-white border border-stone-300 rounded-xl px-3 py-2.5"
              />
              <input
                type="text"
                placeholder="Area (e.g. UCC, Abura)"
                value={reviewZone}
                onChange={(e) => setReviewZone(e.target.value)}
                className="bg-white border border-stone-300 rounded-xl px-3 py-2.5"
              />
              <input
                type="text"
                placeholder="Order Code (optional)"
                value={reviewOrderCode}
                onChange={(e) => setReviewOrderCode(e.target.value)}
                className="bg-white border border-stone-300 rounded-xl px-3 py-2.5"
              />
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="bg-white border border-stone-300 rounded-xl px-3 py-2.5 font-bold"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Star{r > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                required
                placeholder="Write a quick note about freshness or delivery..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="flex-1 bg-white border border-stone-300 rounded-xl px-3.5 py-2.5"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-extrabold px-5 py-3 rounded-xl shrink-0 transition"
              >
                {submittingReview ? "Posting..." : "Post Review"}
              </button>
            </div>

            {reviewNotice && (
              <p
                className={`font-bold ${
                  reviewNotice.type === "error" ? "text-red-600" : "text-emerald-800"
                }`}
              >
                {reviewNotice.text}
              </p>
            )}
          </form>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-emerald-950 text-emerald-100 border-t border-emerald-900 mt-10">
        <div className="max-w-6xl mx-auto px-4 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow-md ring-2 ring-amber-400/70 overflow-hidden shrink-0 hidden sm:flex items-center justify-center">
              <img
                src={LOGO_SRC}
                alt="CHOP2DOOR Logo"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="font-black text-base text-white">
                  CHOP<span className="text-amber-400">2</span>DOOR
                </span>
                <span className="text-[10px] font-bold bg-emerald-900 text-amber-300 px-2 py-0.5 rounded-full">
                  Cape Coast
                </span>
              </div>
              <p className="text-emerald-300/80">
                10:00 AM – 7:00 PM Daily • WhatsApp: {WHATSAPP_NUMBER} • Call: {CALL_NUMBER} • MoMo: {MOMO_NUMBER}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 text-center sm:text-right">
            <span className="inline-flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-[11px] font-semibold text-emerald-200">
              <span>Powered &amp; Engineered by</span>
              <strong className="text-amber-300 font-extrabold">JamilTech</strong>
            </span>
            <span className="text-[11px] text-emerald-400/70">
              © {new Date().getFullYear()} CHOP2DOOR Markets. All rights reserved.
            </span>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Bottom Basket Bar */}
      {totalCartCount > 0 && !cartOpen && (
        <div className="sm:hidden fixed bottom-3 inset-x-3.5 z-40">
          <button
            type="button"
            onClick={() => {
              setPlacedOrderSuccess(null);
              setCartOpen(true);
            }}
            className="w-full bg-emerald-950 border border-amber-400/60 text-white px-4 py-3.5 rounded-2xl shadow-2xl flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <span className="bg-amber-400 text-emerald-950 font-black text-xs px-2.5 py-1 rounded-full">
                {totalCartCount}
              </span>
              <span className="font-extrabold text-sm">View Basket &amp; Checkout</span>
            </div>
            <span className="font-black text-amber-300 text-sm">
              GH₵ {itemsSubtotal.toFixed(2)}
            </span>
          </button>
        </div>
      )}

      {/* Basket & MoMo Checkout Drawer */}
      {cartOpen && (
        <div
          onClick={() => setCartOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 flex justify-end"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md h-full overflow-y-auto p-4 sm:p-5 flex flex-col justify-between space-y-5 shadow-2xl"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-stone-200 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-emerald-800" />
                  <h2 className="font-black text-base text-emerald-950">
                    Your Market Basket ({totalCartCount})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="p-2 rounded-lg hover:bg-stone-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {placedOrderSuccess ? (
                <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
                  <h3 className="font-black text-lg text-emerald-950">Order Placed!</h3>
                  <p className="text-xs text-stone-700">
                    Save your Order Number to track status or regenerate your receipt anytime:
                  </p>
                  <div className="bg-white border border-emerald-300 rounded-xl py-2.5 px-4 font-black text-xl text-emerald-900 tracking-wider">
                    {placedOrderSuccess.order.order_code}
                  </div>
                  <p className="text-xs text-stone-600">
                    Total: <strong>GH₵ {placedOrderSuccess.order.subtotal_ghc.toFixed(2)}</strong>
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handlePrintCustomerReceipt(placedOrderSuccess.order)}
                      className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-stone-100 border border-stone-300 text-stone-900 font-extrabold text-xs py-2.5 px-3 rounded-xl transition"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-800" />
                      Print / PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadTextReceipt(placedOrderSuccess.order)}
                      className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-stone-100 border border-stone-300 text-stone-900 font-extrabold text-xs py-2.5 px-3 rounded-xl transition"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-800" />
                      Download
                    </button>
                  </div>

                  <a
                    href={placedOrderSuccess.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold text-xs py-3 px-4 rounded-xl transition"
                  >
                    <MessageCircle className="w-4 h-4 text-amber-300" />
                    Send Receipt on WhatsApp ({WHATSAPP_NUMBER})
                  </a>
                </div>
              ) : cart.length === 0 ? (
                <div className="py-16 text-center text-sm text-stone-500">
                  Your market basket is empty. Add foodstuffs from the catalog to begin!
                </div>
              ) : (
                <>
                  {/* Basket Items */}
                  <div className="divide-y divide-stone-200 border border-stone-200 rounded-2xl px-3">
                    {cart.map((item) => (
                      <div
                        key={item.key}
                        className="py-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-stone-900 truncate">
                            {item.productName}
                          </p>
                          <p className="text-[11px] text-stone-500">
                            {[item.variety, item.prepService, item.unitLabel]
                              .filter(Boolean)
                              .join(" • ")}
                          </p>
                          <p className="font-bold text-emerald-800 mt-0.5">
                            GH₵ {(item.priceGhc * item.quantity).toFixed(2)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, -1)}
                            className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 flex items-center justify-center"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-extrabold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, 1)}
                            className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 flex items-center justify-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.key, -item.quantity)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Checkout Form */}
                  <form onSubmit={handlePlaceOrder} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-bold text-stone-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Kwame Mensah"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2.5"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 024XXXXXXX"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2.5"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Delivery Town / Area *
                      </label>
                      <select
                        value={deliveryZone}
                        onChange={(e) => setDeliveryZone(e.target.value)}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold bg-white"
                      >
                        <option value="">Select your location...</option>
                        {LOCATION_ZONES.map((z) => (
                          <option key={z.name} value={z.name}>
                            {z.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Delivery Time Slot (10:00 AM – 7:00 PM) *
                      </label>
                      <select
                        value={deliveryWindow}
                        onChange={(e) => setDeliveryWindow(e.target.value)}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2.5 font-bold bg-white"
                      >
                        {DELIVERY_WINDOWS.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-stone-700 mb-1">
                        Hostel / House Landmark &amp; Notes
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Valco Hall Gate, Blue Gate near Abura Station..."
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full border border-stone-300 rounded-xl px-3 py-2.5"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleCaptureGps}
                      disabled={locatingGps}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-900 font-bold py-2.5 rounded-xl transition"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      {locatingGps
                        ? "Getting GPS Location..."
                        : gpsCoords
                        ? `GPS Location Pinned (${gpsCoords.lat.toFixed(4)}, ${gpsCoords.lng.toFixed(4)}) ✓`
                        : "Pin My Exact GPS Location for Rider"}
                    </button>

                    {/* MoMo Payment Box */}
                    <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 space-y-2">
                      <p className="font-extrabold text-amber-950">
                        Mobile Money Payment Details:
                      </p>
                      <p className="text-amber-900 leading-relaxed">
                        Send <strong>GH₵ {itemsSubtotal.toFixed(2)}</strong> to{" "}
                        <strong>{MOMO_NUMBER}</strong> (<strong>{MOMO_NAME}</strong>) and enter
                        your Transaction ID or upload a screenshot below:
                      </p>
                      <input
                        type="text"
                        placeholder="MoMo Transaction ID (optional)"
                        value={momoTxnId}
                        onChange={(e) => setMomoTxnId(e.target.value)}
                        className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2.5"
                      />
                      <label className="flex items-center justify-center gap-1.5 bg-white border border-dashed border-amber-400 rounded-xl py-2.5 px-3 cursor-pointer font-bold text-amber-950 hover:bg-amber-100/50">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {receiptFile ? receiptFile.name : "Upload MoMo Screenshot (Optional)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Total Summary */}
                    <div className="bg-stone-100 rounded-xl p-3 flex justify-between text-sm font-black text-emerald-950">
                      <span>Total:</span>
                      <span>GH₵ {itemsSubtotal.toFixed(2)}</span>
                    </div>

                    {checkoutError && (
                      <p className="text-red-600 font-bold text-center">{checkoutError}</p>
                    )}

                    <button
                      type="submit"
                      disabled={submittingOrder}
                      className="w-full bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 text-amber-300 font-black text-sm py-3.5 rounded-xl shadow-md transition"
                    >
                      {submittingOrder ? "Submitting Order..." : "Confirm & Place Market Order"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Track Order & Customer Receipt Generator Modal */}
      {trackModalOpen && (
        <div
          onClick={() => setTrackModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3.5 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-4 sm:px-5 py-3.5 bg-emerald-950 text-white flex items-center justify-between shrink-0">
              <span className="font-extrabold text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-400" />
                Track Order &amp; Receipt
              </span>
              <button
                type="button"
                onClick={() => setTrackModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-emerald-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto">
              <p className="text-stone-600">
                Enter your CHOP2DOOR order number (e.g. <strong>C2D-4821</strong>) to check your
                delivery status and print or download your receipt.
              </p>

              <form onSubmit={handleTrackOrder} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  placeholder="Order Number (e.g. C2D-4821)"
                  value={trackCodeInput}
                  onChange={(e) => setTrackCodeInput(e.target.value)}
                  className="flex-1 uppercase font-extrabold border border-stone-300 rounded-xl px-3.5 py-2.5"
                />
                <button
                  type="submit"
                  disabled={trackingBusy}
                  className="bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-extrabold px-4 py-2.5 rounded-xl shrink-0"
                >
                  {trackingBusy ? "Searching..." : "Get Receipt"}
                </button>
              </form>

              {trackError && (
                <p className="text-red-600 font-bold text-center">{trackError}</p>
              )}

              {trackedOrder && (
                <div className="bg-stone-50 border border-stone-300 rounded-2xl p-3.5 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-2.5">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase text-emerald-700 block">
                        Official Receipt
                      </span>
                      <span className="font-black text-base text-emerald-950">
                        {trackedOrder.order_code}
                      </span>
                    </div>
                    <span className="bg-emerald-100 text-emerald-900 font-extrabold px-2.5 py-1 rounded-full">
                      {trackedOrder.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-white border border-stone-200 rounded-xl p-3">
                    <div>
                      <span className="text-stone-500 block">Customer</span>
                      <strong className="text-stone-900">{trackedOrder.customer_name}</strong>
                    </div>
                    <div>
                      <span className="text-stone-500 block">Date</span>
                      <strong className="text-stone-900">
                        {new Date(trackedOrder.created_at).toLocaleDateString("en-GH", {
                          dateStyle: "medium",
                        })}
                      </strong>
                    </div>
                    <div>
                      <span className="text-stone-500 block">Delivery Area</span>
                      <strong className="text-stone-900">{trackedOrder.delivery_zone}</strong>
                    </div>
                    <div>
                      <span className="text-stone-500 block">Delivery Slot</span>
                      <strong className="text-stone-900">{trackedOrder.delivery_window}</strong>
                    </div>
                    {trackedOrder.landmark && (
                      <div className="sm:col-span-2">
                        <span className="text-stone-500 block">Landmark</span>
                        <strong className="text-stone-900">{trackedOrder.landmark}</strong>
                      </div>
                    )}
                    <div>
                      <span className="text-stone-500 block">Payment</span>
                      <strong
                        className={
                          trackedOrder.payment_confirmed ? "text-emerald-700" : "text-amber-700"
                        }
                      >
                        {trackedOrder.payment_confirmed
                          ? "Verified Paid ✓"
                          : "Awaiting Verification"}
                      </strong>
                    </div>
                    {trackedOrder.momo_transaction_id && (
                      <div>
                        <span className="text-stone-500 block">MoMo Txn ID</span>
                        <strong className="text-stone-900">
                          {trackedOrder.momo_transaction_id}
                        </strong>
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-100 px-3">
                    {(trackedOrder.items_summary || []).map((item, idx) => (
                      <div
                        key={`${item.productName}-${idx}`}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-stone-900">
                            {item.quantity} × {item.productName}
                          </span>
                          <span className="block text-[11px] text-stone-500">
                            {[item.variety, item.prepService, item.unitLabel]
                              .filter(Boolean)
                              .join(" • ")}
                          </span>
                        </div>
                        <span className="font-extrabold text-stone-900 shrink-0">
                          GH₵ {(Number(item.priceGhc) * Number(item.quantity)).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between font-black text-emerald-950 text-sm pt-1">
                    <span>Grand Total</span>
                    <span>GH₵ {Number(trackedOrder.subtotal_ghc).toFixed(2)}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handlePrintCustomerReceipt(trackedOrder)}
                      className="inline-flex items-center justify-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 text-amber-300 font-extrabold text-xs py-2.5 px-3 rounded-xl transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Print / PDF
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadTextReceipt(trackedOrder)}
                      className="inline-flex items-center justify-center gap-1.5 bg-stone-800 hover:bg-stone-700 text-white font-extrabold text-xs py-2.5 px-3 rounded-xl transition"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-300" />
                      Download
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Flyer & Advertisement Share Modal */}
      <FlyerShareModal
        open={flyerModalOpen}
        onClose={() => setFlyerModalOpen(false)}
        flyerImagePath={FLYER_SRC}
        whatsappNumber={WHATSAPP_NUMBER}
        callNumber={CALL_NUMBER}
        momoNumber={MOMO_NUMBER}
        storeUrl={STORE_URL}
      />
    </div>
  );
}
