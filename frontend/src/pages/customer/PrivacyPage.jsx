export default function PrivacyPage() {
  return (
    <main className="container page-wrap feature-page">
      <article className="feature-panel">
        <h1>Privacy at Kushwaha Baag Nursery</h1>
        <dl>
          <div>
            <dt><strong>Account and delivery</strong></dt>
            <dd>We use your name, email and phone to manage your account. We use your delivery address and order details to fulfil orders and handle returns. Authorised nursery staff can access the details needed for their work.</dd>
          </div>
          <div>
            <dt><strong>Email</strong></dt>
            <dd>Brevo processes your email address and message content when we send verification codes, order updates or restock alerts you request.</dd>
          </div>
          <div>
            <dt><strong>Plant identification</strong></dt>
            <dd>If you choose to identify a plant from a photo, the image is sent to OpenAI to suggest possible matches. Upload a photo of the plant and avoid including people or identifying details.</dd>
          </div>
          <div>
            <dt><strong>Payments and browser storage</strong></dt>
            <dd>The current checkout uses cash on delivery. We do not collect card details. The site stores your cart and language preference in your browser.</dd>
          </div>
          <div>
            <dt><strong>Corrections and deletion requests</strong></dt>
            <dd>You can edit your name from your profile. For other corrections or deletion requests, contact Kushwaha Baag Nursery, Aalampatti, Ghazipur, Uttar Pradesh.</dd>
          </div>
        </dl>
      </article>
    </main>
  );
}
