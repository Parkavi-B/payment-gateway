import React, { useState, useEffect } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";

// 1. Move PRODUCTS definition to the TOP so it is always defined
const PRODUCTS = [
  { id: "prod_1", name: "Premium Card", price: 500 },
  { id: "prod_2", name: "Gold Card", price: 1500 },
  { id: "prod_3", name: "Diamond Card", price: 3000 },
];

// REPLACE WITH YOUR ACTUAL KEY
const stripePromise = loadStripe("pk_test_51T4GC39RTAkpQlQyPnjQhwdZq5KKADg0x3U408ZosSQ1pRoCKVC3VipItcmmJ5ZfZxjXyTjVFSGZvqSJFuFjjRXe00sJt4eYsH");

// 2. Separate CheckoutForm component to prevent "Invalid Hook Call"
function CheckoutForm({ total }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handlePay = async (e) => {
    e.preventDefault();

    // CRITICAL CHECK: If stripe/elements aren't ready, don't let the user click
    if (!stripe || !elements) {
      console.error("Stripe.js has not loaded yet.");
      return;
    }

    setIsProcessing(true);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: window.location.origin },
      redirect: "if_required"
    });

    if (error) {
      // This will catch the "Invalid value" error and show it on screen
      setErrorMessage(error.message);
      setIsProcessing(false);
    } else if (paymentIntent && paymentIntent.status === "succeeded") {
      alert(`Success! You paid ₹${total}`);
      window.location.reload(); 
    }
  };

  return (
    <form onSubmit={handlePay}>
      {/* The PaymentElement handles the card input field */}
      <PaymentElement onReady={() => console.log("Card field is ready!")} />
      
      {/* Show the error message if something goes wrong */}
      {errorMessage && <div style={{color: 'red', marginTop: '10px'}}>{errorMessage}</div>}

      <button disabled={isProcessing || !stripe || !elements} style={{ marginTop: '20px', width: '100%', padding: '10px' }}>
        {isProcessing ? "Processing..." : `Pay ₹${total} Now`}
      </button>
    </form>
  );
}

export default function App() {
  const [step, setStep] = useState(1); // 1: Products, 2: Cart/Review, 3: Payment
  const [cart, setCart] = useState([]);
  const [clientSecret, setClientSecret] = useState("");

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // --- Functions ---
  const updateQuantity = (productId, amount) => {
    setCart((prev) => prev.map(item => 
      item.id === productId ? { ...item, quantity: Math.max(0, item.quantity + amount) } : item
    ).filter(item => item.quantity > 0));
  };

  const addToCart = (product) => {
    const exists = cart.find(item => item.id === product.id);
    if (exists) updateQuantity(product.id, 1);
    else setCart([...cart, { ...product, quantity: 1 }]);
  };

  const startPayment = () => {
    fetch("http://localhost:4242/create-payment-intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart }),
    })
      .then(res => res.json())
      .then(data => {
        setClientSecret(data.clientSecret);
        setStep(3); // Move to Payment Details Page
      });
  };

  return (
    <div style={{ padding: "40px", maxWidth: "800px", margin: "0 auto", fontFamily: "Arial" }}>
      
      {/* PAGE 1: PRODUCT DETAILS */}
      {step === 1 && (
        <div>
          <h2>Step 1: Select Products</h2>
          <div style={{ display: 'grid', gap: '20px' }}>
            {PRODUCTS.map(p => {
              // Check if this specific product is in the cart
              const cartItem = cart.find(item => item.id === p.id);

              return (
                <div key={p.id} style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3>{p.name}</h3>
                    <p>₹{p.price}</p>
                  </div>

                  <div>
                    {!cartItem ? (
                      // If not in cart, show "Add to Cart"
                      <button 
                        onClick={() => addToCart(p)}
                        style={{ padding: '8px 16px', cursor: 'pointer', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }}
                      >
                        Add to Cart
                      </button>
                    ) : (
                      // If already in cart, show + and - controls immediately
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button onClick={() => updateQuantity(p.id, -1)} style={{ width: '30px' }}>-</button>
                        <span style={{ fontWeight: 'bold' }}>{cartItem.quantity}</span>
                        <button onClick={() => updateQuantity(p.id, 1)} style={{ width: '30px' }}>+</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Navigation */}
          <div style={{ marginTop: '30px', borderTop: '2px solid #eee', paddingTop: '20px', display: 'flex', justifyContent: 'space-between' }}>
            <h4>Total Items: {cart.reduce((sum, item) => sum + item.quantity, 0)}</h4>
            <button 
              disabled={cart.length === 0} 
              onClick={() => setStep(2)}
              style={{ padding: '10px 20px', background: 'green', color: 'white', border: 'none', cursor: 'pointer' }}
            >
              Review Order & Pay →
            </button>
          </div>
        </div>
      )}

      {/* PAGE 2: CART REVIEW & PROCEED */}
      {step === 2 && (
        <div>
          <button onClick={() => setStep(1)}>← Back to Products</button>
          <h2>Step 2: Review Your Order</h2>
          {cart.map(item => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
              <span>{item.name} (₹{item.price})</span>
              <div>
                <button onClick={() => updateQuantity(item.id, -1)}>-</button>
                <span style={{ margin: '0 15px' }}>{item.quantity}</span>
                <button onClick={() => updateQuantity(item.id, 1)}>+</button>
              </div>
            </div>
          ))}
          <hr />
          <h3>Total: ₹{total}</h3>
          <button onClick={startPayment} style={{ width: '100%', padding: '15px', background: '#6772e5', color: '#fff' }}>
            Proceed to Payment
          </button>
        </div>
      )}

      {/* PAGE 3: STRIPE PAYMENT DETAILS */}
      {step === 3 && (
        <div>
          <button onClick={() => setStep(2)}>← Back to Review</button>
          <h2>Step 3: Secure Payment</h2>
          <p>Paying: <strong>₹{total}</strong></p>
          {clientSecret ? (
            <Elements key={clientSecret} stripe={stripePromise} options={{ clientSecret }}>
              <CheckoutForm total={total} />
            </Elements>
          ) : (
            <p>Loading Stripe Securing Connection...</p>
          )}
        </div>
      )}
    </div>
  );
}