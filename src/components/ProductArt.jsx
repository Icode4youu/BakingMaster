// Simple product tile — big emoji on a warm bakery gradient card.
const GRADIENTS = {
  'soft-roll': 'linear-gradient(160deg, #f6d9a8, #e8b36a)',
  cookie: 'linear-gradient(160deg, #e8c9a0, #c98d55)',
  'swiss-roll': 'linear-gradient(160deg, #f7d9dc, #e8a8b0)',
  'moist-chocolate': 'linear-gradient(160deg, #c9a187, #8a5a3a)',
}

export default function ProductArt({ product, label = true }) {
  return (
    <figure className="product-art">
      <span
        className="product-art-img"
        style={{ background: GRADIENTS[product.id] || GRADIENTS['soft-roll'] }}
        role="img"
        aria-label={product.name}
      >
        {product.emoji}
      </span>
      {label && <figcaption>{product.name}</figcaption>}
    </figure>
  )
}
