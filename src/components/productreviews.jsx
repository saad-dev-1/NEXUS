import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, Loader2, BadgeCheck, MessageSquarePlus } from "lucide-react";
import { productAPI, reviewAPI } from "../services/api";
import { useAuth } from "../context/authcontext";
import { useToast } from "../context/toastcontext";

const PAGE_SIZE = 5;

// Field names differ between backends; read whichever is present.
const normalizeReview = (r) => ({
  id: r.id,
  rating: Math.max(0, Math.min(5, Number(r.rating) || 0)),
  title: r.title || "",
  body: r.comment || r.body || r.review || r.content || "",
  author: r.user?.name || r.customer_name || r.name || "Customer",
  verified: Boolean(r.is_verified_purchase ?? r.verified_purchase ?? r.is_verified),
  date: r.created_at ? new Date(r.created_at) : null,
});

function Stars({ value, size = 14 }) {
  const rounded = Math.round(value);
  return (
    <div className="flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          aria-hidden="true"
          className={n <= rounded ? "text-star" : "text-text-muted"}
          fill={n <= rounded ? "currentColor" : "none"}
        />
      ))}
    </div>
  );
}

function RatingInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const labels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
  const shown = hover || value;

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            className="p-0.5"
          >
            <Star
              size={26}
              className={n <= shown ? "text-star" : "text-text-muted"}
              fill={n <= shown ? "currentColor" : "none"}
            />
          </button>
        ))}
      </div>
      {shown > 0 && <span className="text-small text-text-secondary">{labels[shown]}</span>}
    </div>
  );
}

function ReviewForm({ productId, onSubmitted }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!rating) return setError("Please choose a star rating.");
    if (comment.trim().length < 10) return setError("Please write at least 10 characters.");

    setSending(true);
    try {
      await reviewAPI.create({
        product_id: productId,
        rating,
        title: title.trim() || null,
        comment: comment.trim(),
      });
      toast.success("Thanks! Your review will appear after approval.", 5000);
      setRating(0);
      setTitle("");
      setComment("");
      onSubmitted();
    } catch (err) {
      const errors = err.response?.data?.errors;
      setError(
        (errors && Object.values(errors)[0]?.[0]) ||
          err.response?.data?.message ||
          "Couldn't send your review. Please try again."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-bg-tertiary p-5 flex flex-col gap-4">
      <h3 className="text-body font-semibold">Write a review</h3>
      <RatingInput value={rating} onChange={setRating} />
      <div>
        <label htmlFor="review-title" className="text-tiny font-medium text-text-secondary mb-1.5 block">
          Title (optional)
        </label>
        <input
          id="review-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          placeholder="Sum it up in a few words"
          className="w-full rounded-xl border border-border bg-bg-secondary px-3 py-2.5 text-small focus:border-accent focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="review-comment" className="text-tiny font-medium text-text-secondary mb-1.5 block">
          Your review
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          maxLength={2000}
          placeholder="How is the quality? Did it match the photos? Would you recommend it?"
          className="w-full rounded-xl border border-border bg-bg-secondary px-3 py-2.5 text-small focus:border-accent focus:outline-none resize-y"
        />
      </div>
      {error && <p className="text-tiny text-error" role="alert">{error}</p>}
      <button type="submit" disabled={sending} className="btn-accent self-start inline-flex items-center gap-2 disabled:opacity-50">
        {sending && <Loader2 size={16} className="animate-spin" />}
        Submit review
      </button>
    </form>
  );
}

export default function ProductReviews({ product }) {
  const { isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let cancelled = false;
    productAPI
      .reviews(product.slug)
      .then((res) => {
        if (cancelled) return;
        const raw = res.data?.data?.data || res.data?.data || [];
        setReviews(Array.isArray(raw) ? raw.map(normalizeReview) : []);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [product.slug]);

  const count = reviews.length || product.reviews || 0;
  const average = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : product.rating || 0;
  const distribution = [5, 4, 3, 2, 1].map((n) => ({
    stars: n,
    count: reviews.filter((r) => Math.round(r.rating) === n).length,
  }));

  return (
    <section id="reviews" className="section-padding border-t border-border" aria-labelledby="reviews-heading">
      <div className="container-custom">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          {/* Summary */}
          <div>
            <p className="section-label mb-3">Reviews</p>
            <h2 id="reviews-heading" className="text-2xl md:text-3xl font-extrabold tracking-[-0.03em] mb-6">
              What customers say
            </h2>

            {count > 0 ? (
              <div className="flex items-center gap-4 mb-6">
                <span className="text-5xl font-black">{average.toFixed(1)}</span>
                <div>
                  <Stars value={average} size={16} />
                  <p className="text-tiny text-text-muted mt-1">
                    Based on {count} review{count !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-small text-text-secondary mb-6">No reviews yet. Be the first to review this product.</p>
            )}

            {reviews.length > 0 && (
              <ul className="flex flex-col gap-2 mb-6">
                {distribution.map((d) => (
                  <li key={d.stars} className="flex items-center gap-3 text-tiny">
                    <span className="w-8 text-text-secondary">{d.stars} ★</span>
                    <span className="h-2 flex-1 rounded-full bg-bg-elevated overflow-hidden">
                      <span
                        className="block h-full rounded-full bg-star"
                        style={{ width: `${(d.count / reviews.length) * 100}%` }}
                      />
                    </span>
                    <span className="w-6 text-right text-text-muted">{d.count}</span>
                  </li>
                ))}
              </ul>
            )}

            {isAuthenticated ? (
              !showForm && (
                <button onClick={() => setShowForm(true)} className="btn-outline inline-flex items-center gap-2">
                  <MessageSquarePlus size={16} />
                  Write a review
                </button>
              )
            ) : (
              <p className="text-small text-text-secondary">
                <Link
                  to={`/login?redirect=${encodeURIComponent(`/product/${product.slug}#reviews`)}`}
                  className="text-accent hover:underline"
                >
                  Log in
                </Link>{" "}
                to write a review.
              </p>
            )}
          </div>

          {/* List */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {showForm && <ReviewForm productId={product.id} onSubmitted={() => setShowForm(false)} />}

            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 size={24} className="animate-spin text-accent" />
              </div>
            ) : failed ? (
              <p className="text-small text-text-muted">Reviews couldn't be loaded right now.</p>
            ) : (
              <>
                {reviews.slice(0, visible).map((r) => (
                  <article key={r.id} className="rounded-2xl border border-border bg-bg-secondary p-5">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <Stars value={r.rating} />
                        {r.title && <h3 className="text-small font-semibold mt-2">{r.title}</h3>}
                      </div>
                      {r.date && !Number.isNaN(r.date.getTime()) && (
                        <time dateTime={r.date.toISOString()} className="text-tiny text-text-muted shrink-0">
                          {r.date.toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                        </time>
                      )}
                    </div>
                    {r.body && <p className="text-small text-text-secondary leading-relaxed whitespace-pre-line">{r.body}</p>}
                    <p className="mt-3 flex items-center gap-1.5 text-tiny text-text-muted">
                      <span className="font-medium text-text-primary">{r.author}</span>
                      {r.verified && (
                        <span className="inline-flex items-center gap-1 text-success">
                          <BadgeCheck size={12} aria-hidden="true" /> Verified buyer
                        </span>
                      )}
                    </p>
                  </article>
                ))}
                {visible < reviews.length && (
                  <button onClick={() => setVisible((v) => v + PAGE_SIZE)} className="btn-outline self-center">
                    Show more reviews
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
