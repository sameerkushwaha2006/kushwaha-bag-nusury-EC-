const nodemailer = require('nodemailer');

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS, // Gmail App Password
    },
  });
};

// ---- ORDER PLACED EMAIL ----
exports.sendOrderPlacedEmail = async (order, customerEmail, customerName) => {
  if (!customerEmail) return; // Email nahi hai to skip
  try {
    const transporter = createTransporter();

    const itemsHTML = order.items.map(item => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #e8f5e9;">
          <strong>${item.name}</strong>
        </td>
        <td style="padding:10px;border-bottom:1px solid #e8f5e9;text-align:center;">
          ${item.quantity}
        </td>
        <td style="padding:10px;border-bottom:1px solid #e8f5e9;text-align:right;">
          ₹${item.price * item.quantity}
        </td>
      </tr>
    `).join('');

    const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="font-family:'Segoe UI',sans-serif;background:#f9fdf9;margin:0;padding:20px;">
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(30,80,30,0.1);">
        
        <!-- Header -->
        <div style="background:linear-gradient(135deg,#1a3a1f,#2d6a35);padding:30px;text-align:center;">
          <h1 style="color:#fff;margin:0;font-size:24px;">🌿 Kushwaha Baag Nursury</h1>
          <p style="color:rgba(255,255,255,0.8);margin:8px 0 0;font-size:14px;">Ghazipur, Uttar Pradesh</p>
        </div>

        <!-- Order Confirmed Banner -->
        <div style="background:#e8f5e9;padding:20px;text-align:center;border-bottom:2px solid #a5d6a7;">
          <div style="font-size:40px;margin-bottom:8px;">✅</div>
          <h2 style="color:#2d6a35;margin:0;font-size:20px;">Order Place Ho Gaya!</h2>
          <p style="color:#6a8a6c;margin:6px 0 0;font-size:13px;">Aapka order confirm ho gaya hai</p>
        </div>

        <!-- Order Info -->
        <div style="padding:24px;">
          <p style="color:#1a2e1c;font-size:15px;margin-bottom:4px;">Namaste <strong>${customerName}</strong>,</p>
          <p style="color:#6a8a6c;font-size:13px;margin-bottom:20px;">Aapka order successfully place ho gaya! Neeche aapka order summary hai.</p>

          <div style="background:#f9fdf9;border-radius:10px;padding:16px;margin-bottom:20px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span style="color:#6a8a6c;font-size:13px;">Order Number</span>
              <strong style="color:#2d6a35;font-size:15px;">${order.orderNumber}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span style="color:#6a8a6c;font-size:13px;">Payment</span>
              <span style="font-size:13px;text-transform:uppercase;font-weight:600;">Cash on Delivery</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:#6a8a6c;font-size:13px;">Date</span>
              <span style="font-size:13px;">${new Date(order.createdAt).toLocaleDateString('hi-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
            </div>
          </div>

          <!-- Items Table -->
          <h3 style="color:#1a3a1f;font-size:15px;margin-bottom:12px;">📦 Order Items</h3>
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
            <thead>
              <tr style="background:#e8f5e9;">
                <th style="padding:10px;text-align:left;font-size:12px;color:#2d6a35;">Product</th>
                <th style="padding:10px;text-align:center;font-size:12px;color:#2d6a35;">Qty</th>
                <th style="padding:10px;text-align:right;font-size:12px;color:#2d6a35;">Total</th>
              </tr>
            </thead>
            <tbody>${itemsHTML}</tbody>
          </table>

          <!-- Price Summary -->
          <div style="border-top:2px solid #e8f5e9;padding-top:14px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;">
              <span style="color:#6a8a6c;">Subtotal</span>
              <span>₹${order.subtotal}</span>
            </div>
            ${order.discount > 0 ? `
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;">
              <span style="color:#2d6a35;">Coupon Discount (${order.couponCode})</span>
              <span style="color:#2d6a35;">-₹${order.discount}</span>
            </div>` : ''}
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;">
              <span style="color:#6a8a6c;">Delivery Charge</span>
              <span>${order.deliveryCharge === 0 ? '<span style="color:#2d6a35;">FREE</span>' : '₹' + order.deliveryCharge}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid #e8f5e9;">
              <strong style="font-size:16px;color:#1a3a1f;">Total Amount</strong>
              <strong style="font-size:18px;color:#2d6a35;">₹${order.totalAmount}</strong>
            </div>
          </div>

          <!-- Delivery Address -->
          <div style="background:#fff3e0;border-radius:10px;padding:16px;margin-top:20px;">
            <h4 style="color:#e65100;margin:0 0 8px;font-size:13px;">📍 Delivery Address</h4>
            <p style="margin:0;font-size:13px;color:#1a2e1c;line-height:1.6;">
              ${order.deliveryAddress.name}<br>
              ${order.deliveryAddress.street}, ${order.deliveryAddress.city}<br>
              ${order.deliveryAddress.state} - ${order.deliveryAddress.pincode}
              ${order.deliveryAddress.landmark ? '<br>Landmark: ' + order.deliveryAddress.landmark : ''}
            </p>
          </div>
        </div>

        <!-- Footer -->
        <div style="background:#1a3a1f;padding:20px;text-align:center;">
          <p style="color:rgba(255,255,255,0.7);font-size:12px;margin:0;">Koi sawal ho to humse sampark karein</p>
          <p style="color:#a5d6a7;font-size:13px;margin:6px 0 0;font-weight:600;">🌿 Kushwaha Baag Nursury, Ghazipur</p>
        </div>
      </div>
    </body>
    </html>`;

    await transporter.sendMail({
      from: `"🌿 Kushwaha Baag Nursury" <${process.env.EMAIL_USER}>`,
      to: customerEmail,
      subject: `✅ Order Confirm — ${order.orderNumber} | Kushwaha Baag`,
      html,
    });

    console.log(`📧 Order placed email sent to ${customerEmail}`);
  } catch (err) {
    console.error('Email error (order placed):', err.message);
    // Email fail hone pe order cancel nahi hoga
  }
};

// ---- ORDER DELIVERED EMAIL ----
exports.sendOrderDeliveredEmail = async (order, customerEmail, customerName) => {
  if (!customerEmail) return;
  try {
    const transporter = createTransporter();

    const html = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="UTF-8"></head>
    <body style="font-family:'Segoe UI',sans-serif;background:#f9fdf9;margin:0;padding:20px;">
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(30,80,30,0.1);">
        
        <div style="background:linear-gradient(135deg,#1a3a1f,#2d6a35);padding:30px;text-align:center;">
          <h1 style="color:#fff;margin:0;font-size:24px;">🌿 Kushwaha Baag Nursury</h1>
        </div>

        <div style="background:#e8f5e9;padding:20px;text-align:center;border-bottom:2px solid #a5d6a7;">
          <div style="font-size:40px;margin-bottom:8px;">🎉</div>
          <h2 style="color:#2d6a35;margin:0;font-size:20px;">Order Deliver Ho Gaya!</h2>
          <p style="color:#6a8a6c;margin:6px 0 0;font-size:13px;">Aapka poudha pahunch gaya</p>
        </div>

        <div style="padding:24px;">
          <p style="color:#1a2e1c;font-size:15px;">Namaste <strong>${customerName}</strong>,</p>
          <p style="color:#6a8a6c;font-size:13px;margin-bottom:20px;">
            Aapka order <strong style="color:#2d6a35;">${order.orderNumber}</strong> successfully deliver ho gaya! 
            Humein umeed hai ki aapko hamare poudhe pasand aaye honge. 🌱
          </p>

          <div style="background:#f9fdf9;border-radius:10px;padding:16px;margin-bottom:20px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span style="color:#6a8a6c;font-size:13px;">Order Number</span>
              <strong style="color:#2d6a35;">${order.orderNumber}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span style="color:#6a8a6c;font-size:13px;">Total Amount</span>
              <strong style="color:#1a3a1f;">₹${order.totalAmount}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:#6a8a6c;font-size:13px;">Delivered On</span>
              <span style="font-size:13px;">${new Date().toLocaleDateString('hi-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
            </div>
          </div>

          <!-- Review Request -->
          <div style="background:linear-gradient(135deg,#fff8e1,#fff3e0);border-radius:10px;padding:16px;text-align:center;border:1px solid #ffe082;">
            <div style="font-size:28px;margin-bottom:8px;">⭐</div>
            <h4 style="color:#e65100;margin:0 0 6px;font-size:14px;">Humein Review Dijiye!</h4>
            <p style="color:#6a8a6c;font-size:12px;margin:0;">Aapka feedback hamare liye bahut important hai. Website pe jaake review zarur dijiye.</p>
          </div>

          <div style="margin-top:20px;padding:14px;background:#e8f5e9;border-radius:10px;text-align:center;">
            <p style="margin:0;font-size:13px;color:#2d6a35;font-weight:600;">🙏 Kushwaha Baag Nursury mein shopping karne ke liye shukriya!</p>
          </div>
        </div>

        <div style="background:#1a3a1f;padding:20px;text-align:center;">
          <p style="color:#a5d6a7;font-size:13px;margin:0;font-weight:600;">🌿 Kushwaha Baag Nursury, Ghazipur</p>
        </div>
      </div>
    </body>
    </html>`;

    await transporter.sendMail({
      from: `"🌿 Kushwaha Baag Nursury" <${process.env.EMAIL_USER}>`,
      to: customerEmail,
      subject: `🎉 Order Deliver Ho Gaya — ${order.orderNumber} | Kushwaha Baag`,
      html,
    });

    console.log(`📧 Order delivered email sent to ${customerEmail}`);
  } catch (err) {
    console.error('Email error (delivered):', err.message);
  }
};