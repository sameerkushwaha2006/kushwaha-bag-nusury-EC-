const https = require('https');

const FROM_EMAIL_NAME = '🌿 Kushwaha Baag Nursury';
const FROM_EMAIL_ADDR = 'sameerkushwaha563@gmail.com';

const sendEmail = async ({ to, subject, html }) => {
  const data = JSON.stringify({
    sender: { name: FROM_EMAIL_NAME, email: FROM_EMAIL_ADDR },
    to: [{ email: to }],
    subject,
    htmlContent: html
  });

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'api.brevo.com',
      path: '/v3/smtp/email',
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) resolve(JSON.parse(body));
        else reject(new Error(`Brevo API error: ${res.statusCode} ${body}`));
      });
    });
    req.on('error', reject);
    req.setTimeout(8000, () => req.destroy(new Error('Email request timed out')));
    req.write(data);
    req.end();
  });
};

// ---- ORDER PLACED EMAIL ----
exports.sendOrderPlacedEmail = async (order, customerEmail, customerName) => {
  if (!customerEmail) return;
  try {
    const itemsHTML = order.items.map(item => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #e8f5e9;"><strong>${item.name}</strong></td>
        <td style="padding:10px;border-bottom:1px solid #e8f5e9;text-align:center;">${item.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #e8f5e9;text-align:right;">₹${item.price * item.quantity}</td>
      </tr>
    `).join('');

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
    <body style="font-family:'Segoe UI',sans-serif;background:#f9fdf9;margin:0;padding:20px;">
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 20px rgba(30,80,30,0.1);">
        <div style="background:linear-gradient(135deg,#1a3a1f,#2d6a35);padding:30px;text-align:center;">
          <h1 style="color:#fff;margin:0;font-size:24px;">🌿 Kushwaha Baag Nursury</h1>
          <p style="color:rgba(255,255,255,0.8);margin:8px 0 0;font-size:14px;">Ghazipur, Uttar Pradesh</p>
        </div>
        <div style="background:#e8f5e9;padding:20px;text-align:center;border-bottom:2px solid #a5d6a7;">
          <div style="font-size:40px;margin-bottom:8px;">✅</div>
          <h2 style="color:#2d6a35;margin:0;font-size:20px;">Order Place Ho Gaya!</h2>
          <p style="color:#6a8a6c;margin:6px 0 0;font-size:13px;">Aapka order confirm ho gaya hai</p>
        </div>
        <div style="padding:24px;">
          <p style="color:#1a2e1c;font-size:15px;">Namaste <strong>${customerName}</strong>,</p>
          <p style="color:#6a8a6c;font-size:13px;margin-bottom:20px;">Aapka order successfully place ho gaya!</p>
          <div style="background:#f9fdf9;border-radius:10px;padding:16px;margin-bottom:20px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span style="color:#6a8a6c;font-size:13px;">Order Number</span>
              <strong style="color:#2d6a35;font-size:15px;">${order.orderNumber}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
              <span style="color:#6a8a6c;font-size:13px;">Payment</span>
              <span style="font-size:13px;font-weight:600;">Cash on Delivery</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:#6a8a6c;font-size:13px;">Date</span>
              <span style="font-size:13px;">${new Date(order.createdAt).toLocaleDateString('hi-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
            </div>
          </div>
          <h3 style="color:#1a3a1f;font-size:15px;margin-bottom:12px;">📦 Order Items</h3>
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
            <thead><tr style="background:#e8f5e9;">
              <th style="padding:10px;text-align:left;font-size:12px;color:#2d6a35;">Product</th>
              <th style="padding:10px;text-align:center;font-size:12px;color:#2d6a35;">Qty</th>
              <th style="padding:10px;text-align:right;font-size:12px;color:#2d6a35;">Total</th>
            </tr></thead>
            <tbody>${itemsHTML}</tbody>
          </table>
          <div style="border-top:2px solid #e8f5e9;padding-top:14px;">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;">
              <span style="color:#6a8a6c;">Subtotal</span><span>₹${order.subtotal}</span>
            </div>
            ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;">
              <span style="color:#2d6a35;">Coupon (${order.couponCode})</span><span style="color:#2d6a35;">-₹${order.discount}</span>
            </div>` : ''}
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;">
              <span style="color:#6a8a6c;">Delivery</span>
              <span>${order.deliveryCharge === 0 ? '<span style="color:#2d6a35;">FREE</span>' : '₹' + order.deliveryCharge}</span>
            </div>
            <div style="display:flex;justify-content:space-between;padding-top:10px;border-top:1px solid #e8f5e9;">
              <strong style="font-size:16px;color:#1a3a1f;">Total</strong>
              <strong style="font-size:18px;color:#2d6a35;">₹${order.totalAmount}</strong>
            </div>
          </div>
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
        <div style="background:#1a3a1f;padding:20px;text-align:center;">
          <p style="color:#a5d6a7;font-size:13px;margin:0;font-weight:600;">🌿 Kushwaha Baag Nursury, Ghazipur</p>
        </div>
      </div>
    </body></html>`;

    await sendEmail({ to: customerEmail, subject: `✅ Order Confirm — ${order.orderNumber} | Kushwaha Baag`, html });
    console.log(`📧 Order placed email sent to ${customerEmail}`);
  } catch (err) { console.error('Email error (order placed):', err.message); }
};

// ---- ORDER DELIVERED EMAIL ----
exports.sendOrderDeliveredEmail = async (order, customerEmail, customerName) => {
  if (!customerEmail) return;
  try {
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
    <body style="font-family:'Segoe UI',sans-serif;background:#f9fdf9;margin:0;padding:20px;">
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#1a3a1f,#2d6a35);padding:30px;text-align:center;">
          <h1 style="color:#fff;margin:0;font-size:24px;">🌿 Kushwaha Baag Nursury</h1>
        </div>
        <div style="background:#e8f5e9;padding:20px;text-align:center;border-bottom:2px solid #a5d6a7;">
          <div style="font-size:40px;margin-bottom:8px;">🎉</div>
          <h2 style="color:#2d6a35;margin:0;">Order Deliver Ho Gaya!</h2>
          <p style="color:#6a8a6c;margin:6px 0 0;font-size:13px;">Aapka poudha pahunch gaya</p>
        </div>
        <div style="padding:24px;">
          <p style="color:#1a2e1c;font-size:15px;">Namaste <strong>${customerName}</strong>,</p>
          <p style="color:#6a8a6c;font-size:13px;margin-bottom:20px;">
            Aapka order <strong style="color:#2d6a35;">${order.orderNumber}</strong> successfully deliver ho gaya! 🌱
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
    </body></html>`;

    await sendEmail({ to: customerEmail, subject: `🎉 Order Deliver Ho Gaya — ${order.orderNumber} | Kushwaha Baag`, html });
    console.log(`📧 Order delivered email sent to ${customerEmail}`);
  } catch (err) { console.error('Email error (delivered):', err.message); }
};

// ---- OTP EMAIL ----
exports.sendOtpEmail = async (email, otp, name) => {
  if (!email) return;
  try {
    await sendEmail({
      to: email,
      subject: 'Password Reset OTP - Kushwaha Baag',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;background:#0a1a0c;color:#f0ede6;padding:32px;border-radius:16px;">
          <h2 style="color:#c9a84c;font-family:Georgia,serif;">🌿 Kushwaha Baag</h2>
          <p>Namaste <strong>${name}</strong>!</p>
          <p>Tumhara password reset OTP hai:</p>
          <div style="text-align:center;margin:28px 0;">
            <div style="background:#1a3a1f;border:2px solid #c9a84c;border-radius:12px;padding:20px;display:inline-block;">
              <span style="font-size:36px;font-weight:900;letter-spacing:10px;color:#c9a84c;">${otp}</span>
            </div>
          </div>
          <p style="color:#aaa;font-size:13px;">⏰ Yeh OTP <strong>10 minutes</strong> mein expire ho jayega.</p>
          <p style="color:#aaa;font-size:13px;">Agar tumne request nahi ki to is email ko ignore karo.</p>
          <hr style="border-color:#1a3a1f;margin:24px 0;" />
          <p style="color:#666;font-size:11px;text-align:center;">Kushwaha Baag Premium Nursury</p>
        </div>`
    });
    console.log(`📧 OTP email sent to ${email}`);
  } catch { throw new Error('OTP delivery unavailable'); }
};

// ---- WELCOME EMAIL ----
exports.sendWelcomeEmail = async (email, name) => {
  if (!email) return;
  try {
    await sendEmail({
      to: email,
      subject: '🌿 Kushwaha Baag mein Swagat Hai!',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:540px;margin:0 auto;background:#0a1a0c;color:#f0ede6;border-radius:16px;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#1a3a1f,#0d2810);padding:36px 32px;text-align:center;border-bottom:2px solid #c9a84c;">
            <div style="font-size:48px;margin-bottom:8px;">🌿</div>
            <h1 style="font-family:Georgia,serif;color:#c9a84c;margin:0;font-size:28px;">Kushwaha Baag</h1>
            <p style="color:#a0936a;font-size:11px;letter-spacing:3px;text-transform:uppercase;margin:6px 0 0;">Premium Nursury</p>
          </div>
          <div style="padding:32px;">
            <h2 style="font-family:Georgia,serif;color:#f0ede6;font-size:22px;margin-bottom:8px;">Namaste, ${name}! 🙏</h2>
            <p style="color:#c5bfb0;font-size:15px;line-height:1.7;margin-bottom:24px;">
              Aapka <strong style="color:#c9a84c;">Kushwaha Baag</strong> mein swagat hai!<br/>
              Ab aap hamare behtareen paudhe apne ghar mangwa sakte hain.
            </p>
            <div style="background:#1a3a1f;border-radius:12px;padding:20px;margin-bottom:24px;">
              <p style="color:#c9a84c;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;margin:0 0 14px;">Aapko kya milega:</p>
              ${[['🪴','500+ premium plants'],['🚚','Free delivery Rs.500+ par'],['⭐','Loyalty points har order pe'],['🎁','Special offers aur coupons']].map(([icon,text]) =>
                `<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
                  <span style="font-size:20px;">${icon}</span>
                  <span style="color:#c5bfb0;font-size:14px;">${text}</span>
                </div>`
              ).join('')}
            </div>
            <hr style="border:none;border-top:1px solid #1a3a1f;margin:24px 0;" />
            <p style="color:#6a8a6c;font-size:12px;text-align:center;margin:0;">
              Koi problem? Humse contact karo<br/>
              <strong style="color:#c9a84c;">Kushwaha Baag Premium Nursury</strong>
            </p>
          </div>
        </div>`
    });
    console.log(`📧 Welcome email sent to ${email}`);
  } catch (err) { console.error('Welcome email error:', err.message); }
};

// ---- REGISTRATION OTP EMAIL ----
exports.sendRegistrationOtp = async (email, otp, name) => {
  if (!email) return;
  try {
    await sendEmail({
      to: email,
      subject: '✅ Email Verify Karo - Kushwaha Baag',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;background:#0a1a0c;color:#f0ede6;padding:32px;border-radius:16px;">
          <div style="text-align:center;margin-bottom:24px;">
            <div style="font-size:40px;">🌿</div>
            <h2 style="font-family:Georgia,serif;color:#c9a84c;margin:8px 0;">Email Verify Karo</h2>
          </div>
          <p>Namaste <strong>${name}</strong>!</p>
          <p style="color:#c5bfb0;">Apna account verify karne ke liye yeh OTP daalo:</p>
          <div style="text-align:center;margin:28px 0;">
            <div style="background:#1a3a1f;border:2px solid #c9a84c;border-radius:12px;padding:24px;display:inline-block;">
              <span style="font-size:40px;font-weight:900;letter-spacing:12px;color:#c9a84c;">${otp}</span>
            </div>
          </div>
          <p style="color:#aaa;font-size:13px;text-align:center;">⏰ Yeh OTP <strong>10 minutes</strong> mein expire ho jayega.</p>
          <hr style="border-color:#1a3a1f;margin:24px 0;" />
          <p style="color:#666;font-size:11px;text-align:center;">Kushwaha Baag Premium Nursury</p>
        </div>`
    });
    console.log(`📧 Registration OTP email sent to ${email}`);
  } catch (err) { console.error('❌ Registration OTP email error:', err.message, err.code); throw err; }
};
exports.sendPickupStatusEmail = async (order, customerEmail) => {
  if (!customerEmail) return;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const status = {
    placed: 'Order received',
    ready_for_pickup: 'Ready for pickup',
    delivered: 'Order collected',
  }[order.orderStatus];
  if (!status) return;
  try {
    await sendEmail({
      to: customerEmail,
      subject: `${status} · ${order.orderNumber} | Kushwaha Baag Nursery`,
      html: `<h1>${status}</h1><p>Order ${escape(order.orderNumber)}</p><p>Pickup location: ${escape(order.pickupLocation)}</p><p>Total: ₹${escape(order.totalAmount)}</p>`,
    });
  } catch { console.error('Pickup email could not be sent'); }
};

exports.sendSupportEmail = async (to, ticket, audience) => {
  if (process.env.SUPPORT_EMAIL_ENABLED !== 'true' || !process.env.BREVO_API_KEY || !to) return 'disabled';
  const customer = audience === 'customer';
  await sendEmail({
    to,
    subject: customer ? 'The nursery replied to your support ticket' : 'A nursery support ticket needs a response',
    html: '<p>' + (customer ? 'View the reply under Support in your account.' : 'Open the Support dashboard to review the ticket.') +
      '</p><p>Ticket reference ' + ticket + '</p>',
  });
  return 'sent';
};
