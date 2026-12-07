# AI and ML delivery

## 16. Plant Doctor and Paid Consultation

Provide free preliminary AI plant care guidance.

For detailed diagnosis or professional assistance, provide paid consultation.

Support:

- Plant photographs
- Symptoms
- Plant history
- Consultation request
- Phone consultation
- Video consultation where available
- Expert home visit
- Consultation fee
- Appointment scheduling
- Treatment recommendations
- Consultation history
- Follow-up requests
- Separate treatment and material charges

A qualified person must verify professional diagnosis and treatment recommendations.

AI must communicate uncertainty and must not present preliminary disease identification as guaranteed diagnosis.

## 20. AI Customer Support

Implement an AI-first support system.

The AI assistant should answer questions using verified nursery information, product data, service details, FAQs and relevant business policies.

Use RAG where it provides meaningful value.

Workflow:

1. Customer contacts support.
2. AI attempts to resolve the issue.
3. AI accesses only authorized information.
4. If unresolved, or if the customer requests human support, create a support ticket.
5. Generate a concise conversation summary.
6. Send an email notification through Brevo to the Owner or configured support recipient.
7. Show the ticket in the authorized dashboard.
8. Owner or Manager responds.
9. Customer receives the response and notification.
10. Track ticket status and history.

AI must not independently issue refunds, change prices, modify orders or perform unauthorized administrative actions.

Protect against prompt injection, sensitive data leakage and unauthorized tool execution.

## 21. AI and ML Features

Implement AI and ML incrementally based on actual business value.

Potential features:

- AI customer support
- RAG knowledge assistant
- AI plant identification
- Preliminary plant disease detection
- Plant care assistant
- Natural-language product search
- Personalized product recommendations
- AI product description generation
- Gardening recommendations
- AI business summaries
- Inventory demand forecasting
- Seasonal sales forecasting
- Low-stock recommendations
- Sales trend analysis
- Customer feedback analysis

Use Python and FastAPI for separate AI functionality only when technically justified.

Do not introduce unnecessary microservices or complex infrastructure.

Use simple deterministic approaches before advanced ML where appropriate.

Do not claim accurate forecasting without sufficient historical data.

Evaluate model accuracy, latency, cost, reliability and privacy.

Gate predictions on sufficient settled transaction history. Compare a seasonal naive baseline against held-out periods before promoting another model.
