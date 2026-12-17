/** Glyph stars (the icon font has no filled star). Half stars round to the nearest 0.5. */
export default function Stars({ rating }: { rating: number }) {
  const r = Math.round(Number(rating) * 2) / 2;
  return (
    <span className="stars" role="img" aria-label={`${Number(rating).toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={r >= i ? "" : r >= i - 0.5 ? "half" : "off"}>★</span>)}
    </span>
  );
}
