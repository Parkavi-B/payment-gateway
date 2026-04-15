import React from "react";
import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";

export default function CheckoutForm() {
  const stripe = useStripe();
  const elements = useElements();

  const handleSubmit = async (e) => {
  e.preventDefault();

  if (!stripe || !elements) return;

  // 1. Tell the user we are working on it
  setIsProcessing(true); 

  // 2. Ask Stripe to confirm the payment
  const { error, paymentIntent } = await stripe.confirmPayment({
    elements,
    confirmParams: {
      // Where to go after payment (can just be your current page)
      return_url: window.location.origin,
    },
    redirect: "if_required", // This prevents the page from reloading immediately
  });

  if (error) {
    alert(error.message);
  } else if (paymentIntent && paymentIntent.status === "succeeded") {
    // THIS IS THE GREEN MESSAGE!
    alert("Payment Successful! Check your Stripe CLI terminal.");
  }

  setIsProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/*<PaymentElement />*/}
      <PaymentElement options={{ layout: "tabs", fields: { billingDetails: { address: 'auto' } } }} />
      <button disabled={!stripe}>Submit</button>
    </form>
  );
}