// server/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const app = express();
app.use(cors());
app.use(express.json());

// Define your product database on the server
const CARD_PRICES = {
  "prod_1": 500,  // Premium Card (₹500)
  "prod_2": 1500, // Gold Card (₹1500)
  "prod_3": 3000  // Diamond Card (₹3000)
};

app.post('/create-payment-intent', async (req, res) => {
  const { items } = req.body;

  // Recalculate total: (Price * Quantity)
  const totalAmount = items.reduce((sum, item) => {
    const unitPrice = CARD_PRICES[item.id] || 0;
    return sum + (unitPrice * item.quantity);
  }, 0);

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalAmount * 100, // Convert to paise
      currency: 'inr',
      automatic_payment_methods: { enabled: true },
    });

    res.send({ clientSecret: paymentIntent.client_secret });
  } catch (e) {
    res.status(400).send({ error: e.message });
  }
});

app.listen(4242, () => console.log("Server running on port 4242"));