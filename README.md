<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase" alt="Supabase" />
  <img src="https://img.shields.io/badge/Twilio-SMS%20%7C%20WhatsApp-F22F46?style=for-the-badge&logo=twilio" alt="Twilio" />
  <img src="https://img.shields.io/badge/SendGrid-Email-1A82E2?style=for-the-badge&logo=sendgrid" alt="SendGrid" />
  <img src="https://img.shields.io/badge/Vercel-Deployed-000?style=for-the-badge&logo=vercel" alt="Vercel" />
</p>

<h1 align="center">🔧 FixFlow</h1>
<h3 align="center">India's Modern Repair Management Software</h3>

<p align="center">
  Cloud-based, multi-tenant SaaS platform for repair shops — smartphones, laptops, appliances, and any repair business
</p>

<p align="center">
  <a href="https://fixflow.adambaba.app"><strong>🌐 Live Demo</strong></a> · 
  <a href="https://github.com/Satyam-Raj-4766/fixflow"><strong>📦 GitHub</strong></a>
</p>

---

## 📌 Problem Statement

### The Problem

India has **1.5 million+** mobile and electronics repair shops. Most of them run on:

- 📒 **Paper registers** — handwritten job cards that get lost, smudged, or misplaced
- 📊 **Disconnected spreadsheets** — no real-time visibility into job status, payments, or inventory
- 📱 **Manual WhatsApp messages** — technicians personally text customers for every status update
- 🧾 **No invoicing system** — cash-only transactions with no digital trail
- 📦 **Zero inventory tracking** — parts run out mid-repair, causing delays and lost revenue

This fragmented workflow leads to:

| Pain Point | Business Impact |
|---|---|
| Lost job cards | Devices go missing, customers lose trust |
| No status tracking | Customers call repeatedly asking "is my phone ready?" |
| Manual communication | Technicians waste 1-2 hours/day on WhatsApp updates |
| No inventory alerts | Emergency purchases at 2x markup from local vendors |
| No financial visibility | Owners can't tell if the shop is profitable until month-end |

---

## 💡 Solution — FixFlow

FixFlow replaces **paper, spreadsheets, and WhatsApp chaos** with one intelligent platform that automates the entire repair workflow — from the moment a device walks in the door to the moment it's delivered back with an OTP-verified handover.

### Core Value Proposition

```
1. Customer walks in with a device — a repair ticket is created instantly with all device details.
2. Photos are taken before the repair begins, so the device condition is documented.
3. Ticket is assigned to a technician who updates the status as work progresses.
4. Customer is notified automatically via SMS or WhatsApp at every status change — no need to call the shop.
5. Invoice is generated once the repair is complete, with support for cash, UPI, and card payments.
6. Device is handed over only after the customer verifies a one-time OTP — keeping the process secure.
7. A review request is sent automatically after delivery to help build the shop's reputation.
```

---

## ✨ Feature Set

### 🎫 Repair Ticket Management
- Full lifecycle tracking: **Received → Diagnosed → Waiting for Parts → In Repair → Quality Check → Ready → Delivered**
- Device details capture (brand, model, IMEI/serial, problem description, physical condition)
- Before-repair photo gallery with camera integration
- Technician assignment with comment trail & activity log
- Custom statuses with color-coded badges
- Priority levels (Low / Normal / High / Urgent)
- Ticket cloning for recurring repairs
- QR code sticker printing for quick scan lookups
- Export filtered ticket data to Excel

### 👥 Customer & Lead Management
- Unified customer database across tickets, invoices, and communications
- **Client portal** — customers check live ticket status without calling
- **OTP-verified delivery** — 6-digit code via Twilio before device handover
- Automated review requests post-delivery
- Lead pipeline: **New → Contacted → Quoted → Won / Lost**
- Lead source attribution for marketing ROI
- One-click lead-to-ticket conversion

### 📦 Inventory Management
- Real-time stock dashboard with turnover analytics
- Category, brand, model compatibility, SKU, and barcode support
- **Low-stock alerts** via push notification, SMS, and email
- Auto-deduction when parts are used in tickets or POS sales
- Adjustment with reason codes (theft, damage, return, stocktake)
- Supplier catalogue with contact details

### 🛒 Point of Sale (POS)
- Fast item lookup by name, SKU, or barcode
- Line-item and order-level discounts
- Multiple payment methods: Cash, Card, UPI, Stripe, Bank Transfer
- Instant receipt generation
- Auto inventory deduction on sale
- Daily/weekly/monthly sales reports

### 📋 Purchase Order Management
- Create POs linked to suppliers and inventory items
- Line items with quantity, unit cost, and expected delivery
- Status flow: **Draft → Ordered → Partially Received → Received**
- Auto stock increment on receiving
- Purchase history and supplier performance tracking

### 🛡️ AMC (Annual Maintenance Contract) Management
- Contract creation with customer, device, duration, and pricing
- Service usage tracking (e.g., 2/4 services used)
- **Auto expiry alerts** at 30, 15, and 5 days before expiry (SMS + Email)
- Renewal workflow with invoice generation
- Parts coverage toggle

### 📊 Analytics Dashboard
- Real-time KPIs: open tickets, revenue, average repair time
- Revenue reports with date range filters
- Technician performance metrics
- Inventory turnover and low-stock summary

---

## 🏪 Target Users

| Segment | Description |
|---|---|
| 📱 **Mobile Repair Shops** | Single-store to multi-branch smartphone repair businesses |
| 💻 **Laptop/Computer Service Centres** | Desktop and laptop repair workshops |
| 🏠 **Appliance Service Providers** | Home appliance field service and repair |
| 🏢 **Multi-Branch Chains** | Franchises and repair chains needing centralised management

---

## 💰 Monetization Plan

### Revenue Model: **SaaS Subscription (Tiered)**

| Plan | Price (India) | Price (Global) | Target |
|---|---|---|---|
| **Starter** | ₹499/mo | $9/mo | Single shop, 1 user, 500 tickets/mo |
| **Growth** | ₹1,499/mo | $29/mo | Up to 5 users, unlimited tickets, POS, Inventory |
| **Pro** | ₹2,999/mo | $59/mo | Unlimited users, AMC, Purchases, WhatsApp automation, priority support |
| **Enterprise** | Custom | Custom | Multi-branch, API access, white-label, dedicated onboarding |

### Why Will They Pay?

1. **Time savings** — Automated SMS/WhatsApp notifications save 1-2 hours daily per technician
2. **Revenue visibility** — Real-time dashboards replace month-end guesswork
3. **Customer trust** — Professional SMS updates and OTP delivery build brand credibility
4. **Inventory control** — Low-stock alerts prevent emergency purchases at premium markup
5. **Compliance** — GST-ready invoicing and digital records for audit readiness

---

## 📊 Competitive Analysis

| Feature | **FixFlow** | **BytePhase** | **RepairDesk** | **mHelpDesk** | **Repairshopr** |
|---|:---:|:---:|:---:|:---:|:---:|
| **Starting Price** | **₹499/mo** | ₹249/mo | $99/mo (~₹8,300) | $169/mo | $59.99/mo |
| **India-First** | ✅ | ✅ | ❌ (US-focused) | ❌ | ❌ |
| **GST Invoicing** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **UPI / PhonePe Payments** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **WhatsApp Notifications** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **OTP-Verified Delivery** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Multi-Tenant SaaS** | ✅ | ❌ | ✅ | ✅ | ✅ |
| **Row-Level Security** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Real-Time Updates** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Lead Management** | ✅ | ❌ | ❌ | ❌ | ✅ |
| **AMC Management** | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Purchase Orders** | ✅ | ✅ | ✅ | ❌ | ✅ |
| **POS (Point of Sale)** | ✅ | ✅ | ✅ | ❌ | ✅ |
| **Client Portal** | ✅ | ❌ | ✅ | ✅ | ✅ |
| **Data Recovery Module** | ✅ | ✅ | ❌ | ❌ | ❌ |

### FixFlow's Competitive Edge

1. **India-first pricing** — 10–20x cheaper than RepairDesk/mHelpDesk while offering more features
2. **WhatsApp + UPI native** — Indian customers expect WhatsApp updates and UPI payments, not email and cards
3. **Real-time updates** — Ticket status updates live without page refreshes

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), Tailwind CSS, shadcn/ui |
| **Backend / API** | Next.js Route Handlers + Supabase Edge Functions |
| **Database** | Supabase PostgreSQL (with Row-Level Security) |
| **Auth** | Supabase Auth (email/password, magic link, OAuth) |
| **Storage** | Supabase Storage (device images, invoices, attachments) |
| **Realtime** | Supabase Realtime (ticket updates, notifications) |
| **SMS & OTP** | Twilio Programmable SMS + Twilio Verify |
| **WhatsApp** | Twilio WhatsApp Business API (Content Templates) |
| **Email** | SendGrid Dynamic Templates |
| **Payments** | Stripe (international), Razorpay / PhonePe (India) |
| **Deployment** | Vercel (frontend + serverless) 

---

