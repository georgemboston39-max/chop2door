"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Star, MessageSquarePlus, CheckCircle2, UserCheck, Send } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Review = {
  id: number;
  customer_name: string;
  delivery_zone: string | null;
  order_code: string | null;
  rating: number;
  comment: string;
  created_at: string;
};

const CAPE_COAST_ZONES = [
  "UCC Campus / Science / Valco / Casford",
  "Abura / Pedu / Estate",
  "Kotokuraba / Chapel Square / London Bridge",
  "Adisadel / Ola / Bakaano",
  "Moree / Yamoransa",
  "Elmina / Ankaful",
  "Other Cape Coast Area",
];

function StarRow({
  rating,
  size = "w-4 h-4",
}: {
  rating: number;
  size?: string;
}) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${
            star <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-stone-200 text-stone-300"
          }`}
        />
      ))}
    </div>
  );
}

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  const [name, setName] = useState("");
  const [zone, setZone] = useState(CAPE_COAST_ZONES[0]);
  const [orderCode, setOrderCode] = useState("");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const loadReviews = async () => {
    const { data, error } = await supabase
      .from("reviews")
      .select("id, customer_name, delivery_zone, order_code, rating, comment, created_at")
      .eq("is_visible", true)
      .order("created_at", { ascending: false })
      .limit(30);

    if (!error && data) {
      setReviews(data as Review[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const stats = useMemo(() => {
    if (reviews.length === 0) {
      return { avg: 5.0, count: 0 };
    }
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return {
      avg: sum / reviews.length,
      count: reviews.length,
    };
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const cleanName = name.trim();
    const cleanComment = comment.trim();
    const cleanCode = orderCode.trim().toUpperCase();

    if (cleanName.length < 2) {
      setNotice({ type: "error", text: "Please enter your name." });
      return;
    }
    if (cleanComment.length < 5) {
      setNotice({ type: "error", text: "Please write a short review (at least 5 characters)." });
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase
      .from("reviews")
      .insert({
        customer_name: cleanName,
        delivery_zone: zone || null,
        order_code: cleanCode || null,
        rating,
        comment: cleanComment,
        is_visible: true,
      })
      .select("id, customer_name, delivery_zone, order_code, rating, comment, created_at")
      .single();

    setSubmitting(false);

    if (error) {
      setNotice({ type: "error", text: error.message });
      return;
    }

    if (data) {
      setReviews((prev) => [data as Review, ...prev]);
    } else {
      await loadReviews();
    }

    setName("");
    setOrderCode("");
    setRating(5);
    setComment("");
    setFormOpen(false);
    setNotice({
      type: "success",
      text: "Thank you! Your review & rating is now live on CHOP2DOOR.",
    });
    setTimeout(() => setNotice(null), 5000);
  };

  return (
    <section
      id="customer-reviews"
      className="max-w-5xl mx-auto px-4 py-8 space-y-5"
    >
      {/* Header & Overall Rating Summary */}
      <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block bg-emerald-100 text-emerald-900 font-extrabold text-[11px] px-2.5 py-0.5 rounded-full uppercase tracking-wide">
            Cape Coast Customer Feedback
          </span>
          <h2 className="text-lg sm:text-xl font-black text-emerald-950">
            Ratings &amp; Reviews from Shoppers
          </h2>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-2xl font-black text-emerald-950">
              {stats.avg.toFixed(1)}
            </span>
            <StarRow rating={stats.avg} size="w-4 h-4" />
            <span className="text-xs font-semibold text-stone-500">
              {stats.count === 0
                ? "(Be the first to rate your CHOP2DOOR order!)"
                : `(${stats.count} customer ${stats.count === 1 ? "review" : "reviews"})`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setNotice(null);
            setFormOpen((prev) => !prev);
          }}
          className="inline-flex items-center justify-center gap-2 bg-emerald-800 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm px-4 py-3 rounded-xl shadow-xs transition shrink-0"
        >
          <MessageSquarePlus className="w-4 h-4 text-amber-300" />
          {formOpen ? "Close Review Form" : "Write a Review & Rate Us"}
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-bold flex items-center gap-2 ${
            notice.type === "error"
              ? "bg-red-50 border-red-300 text-red-800"
              : "bg-emerald-50 border-emerald-300 text-emerald-900"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {/* Review Submission Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-4 text-xs shadow-xs"
        >
          <h3 className="font-extrabold text-sm text-emerald-950">
            Share Your CHOP2DOOR Experience
          </h3>

          {/* Interactive 1–5 Star Selector */}
          <div>
            <label className="block font-bold text-stone-700 mb-1.5">
              Tap to Rate Your Experience *
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((starValue) => {
                const active = (hoverRating ?? rating) >= starValue;
                return (
                  <button
                    key={starValue}
                    type="button"
                    onMouseEnter={() => setHoverRating(starValue)}
                    onMouseLeave={() => setHoverRating(null)}
                    onClick={() => setRating(starValue)}
                    className="p-1 rounded-lg hover:bg-amber-100/60 transition"
                    aria-label={`Rate ${starValue} star${starValue > 1 ? "s" : ""}`}
                  >
                    <Star
                      className={`w-7 h-7 transition ${
                        active
                          ? "fill-amber-400 text-amber-400 scale-105"
                          : "fill-white text-stone-300"
                      }`}
                    />
                  </button>
                );
              })}
              <span className="ml-2 font-extrabold text-emerald-950">
                {rating} / 5{" "}
                {rating === 5
                  ? "— Excellent!"
                  : rating === 4
                  ? "— Very Good"
                  : rating === 3
                  ? "— Good"
                  : rating === 2
                  ? "— Fair"
                  : "— Needs Improvement"}
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Your Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Efua Mensah"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Delivery Area (Optional)
              </label>
              <select
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 font-semibold"
              >
                {CAPE_COAST_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-stone-700 mb-1">
                Order Code (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. C2D-1024"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 font-semibold uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">
              Your Review *
            </label>
            <textarea
              rows={3}
              required
              placeholder="Tell others about the freshness of your foodstuffs, milling quality, or delivery speed..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full bg-white border border-stone-300 rounded-xl px-3 py-2.5 font-medium"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 text-amber-300 font-extrabold px-5 py-2.5 rounded-xl transition"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? "Posting Review..." : "Post Review"}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="bg-white border border-stone-300 text-stone-700 font-bold px-4 py-2.5 rounded-xl hover:bg-stone-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Reviews Grid */}
      {loading ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center text-xs text-stone-500">
          Loading customer reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white border border-dashed border-stone-300 rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-bold text-stone-700">No customer reviews yet</p>
          <p className="text-xs text-stone-500">
            Ordered from CHOP2DOOR? Tap &ldquo;Write a Review &amp; Rate Us&rdquo; above to share your feedback!
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="bg-white border border-stone-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <StarRow rating={rev.rating} size="w-3.5 h-3.5" />
                  <span className="text-[11px] text-stone-400">
                    {new Date(rev.created_at).toLocaleDateString("en-GH", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <p className="text-xs text-stone-700 leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>

              <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2 text-[11px]">
                <div>
                  <p className="font-extrabold text-stone-900">{rev.customer_name}</p>
                  {rev.delivery_zone && (
                    <p className="text-stone-500 truncate max-w-[170px]">
                      {rev.delivery_zone.split("(")[0].trim()}
                    </p>
                  )}
                </div>

                {rev.order_code && (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-2 py-0.5 rounded-full shrink-0">
                    <UserCheck className="w-3 h-3" />
                    Order {rev.order_code}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
