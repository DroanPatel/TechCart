import { Link } from 'react-router'
import { money } from './catalog'
import { addToCart, removeOne, useAppDispatch, useAppSelector } from './Store'

export default function CartPage() {
  const items = useAppSelector(state => state.cart)
  const dispatch = useAppDispatch()

  const subtotal = items.reduce(
    (total, item) => total + item.product.priceCents * item.quantity,
    0,
  )

  return (
    <section aria-labelledby="cart-heading">
      <Link className="text-link" to="/">← Continue shopping</Link>
      <h1 className="page-heading" id="cart-heading">Your cart</h1>

      {items.length === 0 ? (
        <div className="panel">
          <p>Your cart is empty.</p>
        </div>
      ) : (
        <div className="cart-layout">
          <ul className="cart-list">
            {items.map(({ product, quantity }) => (
              <li className="panel cart-item" key={product.id}>
                <div className="cart-item-name">
                  <h2>{product.name}</h2>
                  <p className="muted">{money(product.priceCents)} each</p>
                </div>

                <div className="quantity" role="group" aria-label={`Quantity for ${product.name}`}>
                  <button
                    type="button"
                    aria-label={`Remove one ${product.name}`}
                    onClick={() => dispatch(removeOne(product.id))}
                  >
                    −
                  </button>
                  <span aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    aria-label={`Add one ${product.name}`}
                    disabled={quantity >= product.stock}
                    onClick={() => dispatch(addToCart(product))}
                  >
                    +
                  </button>
                </div>

                <strong>{money(product.priceCents * quantity)}</strong>
              </li>
            ))}
          </ul>

          <aside className="panel order-summary" aria-labelledby="summary-heading">
            <h2 id="summary-heading">Order summary</h2>
            <p aria-live="polite">
              Subtotal <strong>{money(subtotal)}</strong>
            </p>
          </aside>
        </div>
      )}
    </section>
  )
}