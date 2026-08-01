<div align="center">

# SaarthiAI — Aapka Apna AI Saarthi

### India's AI-Native Insurance Advisory Platform

> *Steering families through life's uncertain moments — marriage, a new baby, a first home, a diagnosis — with intelligent, bias-aware, privacy-first guidance.*

<br/>

![Top 10 National Hackathon](https://img.shields.io/badge/Top%2010%20%E2%80%94%20National%20Hackathon%20(300%2B%20Teams)-gold?style=for-the-badge&labelColor=%2312172B&color=%23F2A93B)
![React 19](https://img.shields.io/badge/React_19-Vite_7-blue?style=for-the-badge&logo=react&logoColor=61DAFB)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore%20%7C%20Functions-orange?style=for-the-badge&logo=firebase)
![DPDP 2023](https://img.shields.io/badge/DPDP_2023-Compliant-green?style=for-the-badge)
![Groq AI](https://img.shields.io/badge/Groq_AI-Llama_3.3_70B-purple?style=for-the-badge)

<br/>

**[Live Demo](https://saarthi-ai-mu.vercel.app)** · **[Report Bug](https://github.com/anomalyco/opencode/issues)** · **[Request Feature](https://github.com/anomalyco/opencode/issues)**

</div>

---

## Table of Contents

- [Achievement](#-achievement)
- [What is SaarthiAI](#-what-is-saarthiai)
- [Architecture Overview](#-architecture-overview)
- [Tech Stack](#-tech-stack)
- [Features Deep Dive](#-features-deep-dive)
- [AI System](#-ai-system)
- [Marketing Automation Engine](#-marketing-automation-engine)
- [Privacy & Compliance (DPDP 2023)](#-privacy--compliance-dpdp-2023)
- [Design System](#-design-system)
- [Cloud Functions](#-cloud-functions)
- [Getting Started](#-getting-started)
- [Project Structure](#-project-structure)
- [Key Metrics](#-key-metrics)
- [Vision](#-vision-for-bharat)

---

## Achievement

<div align="center">

```
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🏆  TOP 10  /  300+ TEAMS                                  ║
║                                                               ║
║   National Level Hackathon — 2026                             ║
║   Built, shipped, and ranked in 48 hours.                     ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
```

</div>

SaarthiAI placed **top 10 out of 300+ teams** at a national-level hackathon. The judges highlighted the project's production-grade architecture, DPDP 2023 compliance, and the depth of its AI + marketing automation stack — features rarely seen in hackathon submissions.

---

## What is SaarthiAI?

SaarthiAI is not another insurance comparison website. It is a **full-stack AI advisory platform** that:

1. **Detects life events** from natural conversation (marriage, baby, home purchase, retirement)
2. **Classifies users into segments** based on coverage gaps (5 distinct segments)
3. **Recommends real products** from a catalogue of 99 Indian insurance products across 45+ insurers
4. **Automates outreach** via WhatsApp, SMS, and Email — triggered by behavior, time, and life events
5. **Complies with DPDP 2023** through PII masking, consent management, and bias detection — not as a checkbox, but as an architectural layer

Built for **Bharat** — bilingual (Hindi + English), works on low-bandwidth, and uses culturally-aware design tokens named after Indian concepts (`raat`, `diya`, `dhoop`, `megh`, `sindoor`).

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        CLIENT (React 19 + Vite)                         │
│                                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │ Landing  │  │Dashboard │  │  Chat    │  │Compare   │  │Claims    │ │
│  │   Page   │  │  + Banner│  │  Agent   │  │  Engine  │  │ Tracker  │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘ │
│       │              │              │              │              │       │
│  ┌────▼──────────────▼──────────────▼──────────────▼──────────────▼────┐ │
│  │                    AI Orchestration Layer                           │ │
│  │  ┌─────────────┐ ┌──────────────┐ ┌────────────┐ ┌──────────────┐ │ │
│  │  │Product      │ │Life Event    │ │Marketing   │ │Recommendation│ │ │
│  │  │Retriever    │ │Detector      │ │Copy Engine │ │Engine        │ │ │
│  │  └──────┬──────┘ └──────┬───────┘ └─────┬──────┘ └──────┬───────┘ │ │
│  └─────────┼───────────────┼───────────────┼───────────────┼──────────┘ │
│            │               │               │               │            │
│  ┌─────────▼───────────────▼───────────────▼───────────────▼──────────┐ │
│  │                   Privacy & Compliance Layer                       │ │
│  │  ┌──────────────┐  ┌───────────────┐  ┌─────────────────────────┐ │ │
│  │  │ PII Masker   │  │ Consent Gate  │  │ Bias Detector + Auditor │ │ │
│  │  └──────────────┘  └───────────────┘  └─────────────────────────┘ │ │
│  └────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
              ┌─────────────────┼─────────────────┐
              │                 │                 │
   ┌──────────▼──────┐  ┌──────▼──────┐  ┌──────▼──────────────┐
   │   Groq AI API   │  │   Firebase   │  │  Communication APIs │
   │  Llama 3.3 70B  │  │   Backend    │  │                     │
   │  (Free Tier)    │  │              │  │  • Twilio (WhatsApp)│
   │                 │  │  • Auth      │  │  • Nodemailer (Mail)│
   │                 │  │  • Firestore │  │  • Fast2SMS (SMS)   │
   │                 │  │  • Storage   │  │  • EmailJS (Client) │
   │                 │  │  • Functions │  │  • TextBee (SMS)    │
   └─────────────────┘  └──────┬──────┘  │  • OneSignal (Push) │
                               │         │  • Vapi AI (Voice)  │
                        ┌──────▼──────┐  └─────────────────────┘
                        │  Cloud      │
                        │  Functions  │
                        │  (6 funcs)  │
                        │             │
                        │  • WhatsApp │
                        │  • Email    │
                        │  • SMS      │
                        │  • Scheduled│
                        └─────────────┘
```

---

## Tech Stack

### Core Platform

| Layer | Technology | Version | Why This |
|---|---|---|---|
| **UI Framework** | React | 19.2.0 | Latest concurrent features, React 19 signals |
| **Build Tool** | Vite | 7.3.1 | Sub-second HMR, native ESM, optimized builds |
| **Routing** | React Router DOM | 7.13.0 | Nested layouts, role-based route guards |
| **Styling** | TailwindCSS | 3.4.19 | Utility-first, custom design tokens |
| **Animations** | Framer Motion | 12.34.1 | Scroll-driven, layout, gesture animations |
| **Charts** | Recharts | 3.8.1 | Declarative, composable financial visualizations |

### Backend & Auth

| Layer | Technology | Purpose |
|---|---|---|
| **Authentication** | Firebase Auth | Email/Password, Google OAuth, Phone OTP |
| **Database** | Cloud Firestore | Real-time NoSQL, 12+ collections |
| **Cloud Functions** | Firebase Functions | 6 server-side triggers, Node 24 runtime |
| **Storage** | Firebase Storage | Product assets, claim documents |
| **Admin SDK** | Firebase Admin | Firestore sync scripts, role management |

### AI & Intelligence

| Layer | Technology | Purpose |
|---|---|---|
| **LLM** | Groq API (Llama 3.3 70B) | Chat, recommendations, life event detection, marketing copy |
| **Product Retrieval** | Custom engine | Category + keyword matching over 99 products |
| **Recommendation** | Hybrid (rules + LLM) | Rule-based fast path + AI-powered deep path |
| **Bias Detection** | Custom rules | 3 fairness rules, system prompt injection, audit trail |

### Communication

| Channel | Provider | Layer | Notes |
|---|---|---|---|
| **WhatsApp** | Twilio | Server (Cloud Functions) | Business API via sandbox number |
| **WhatsApp** | TextMeBot | Client | Direct messaging via CORS proxy |
| **Email** | Nodemailer | Server (Cloud Functions) | Gmail SMTP, HTML templates |
| **Email** | EmailJS | Client | Browser-side, service ID based |
| **SMS** | Fast2SMS | Server (Cloud Functions) | HTTPS Callable Function |
| **SMS** | TextBee | Client | REST API via CORS proxy |
| **SMS** | Textbelt | Vercel Serverless | Free tier (1/day) |
| **Push** | OneSignal | Client | Web push notifications |
| **Voice** | Vapi AI | Client | AI voice call integration |

### Deployment

| Target | Provider | Purpose |
|---|---|---|
| **Frontend** | Vercel | SPA hosting, serverless API functions |
| **Backend** | Firebase Cloud Functions | Firestore triggers, PubSub cron |
| **Database** | Cloud Firestore | 12+ collections, security rules |

---

## Features Deep Dive

### 1. AI Chat Advisor

A bilingual (Hindi + English / Hinglish) conversational agent that:

- Understands insurance queries in natural language
- Detects life events from conversation (marriage, baby, home, retirement, health, car, business)
- Retrieves real products from the 99-product catalogue with official insurer URLs
- Masks PII before sending to AI (6 data types: email, phone, Aadhaar, PAN, name, DOB)
- Checks every response for bias (gender, caste, religion, ethnicity, region)
- Persists chat history to Firestore with session caching

```
User: "Maine abhi shaadi ki hai, mujhe kya lena chahiye?"
  → Life Event Detected: MARRIAGE
  → Segment: family_unprotected (if no policies)
  → Recommendations: Joint term life, family floater health
  → Products: LIC, HDFC Life, Star Health (real plans)
```

### 2. Premium Calculator

Real-time premium estimation with:

- **8 pricing factors**: Age band, BMI, occupation, smoker status, pincode/region, coverage type, sum assured, family size
- **Interactive charts**: Recharts area chart showing premium over time
- **Quote persistence**: Save/load quotes to Firestore
- **IRDAI compliance**: Regulatory disclaimers on every calculation
- **Admin-tunable**: Premium factors stored in Firestore `config/premiumFactors`

### 3. Policy Comparison Engine

Side-by-side comparison of insurance policies:

- **5 categories**: Health, Term Life, Motor, Property, Retirement
- **Real-time data**: Reads from Firestore (synced from `insuranceProducts.json`)
- **Structured fields**: Sum insured, premiums, CSR, waiting periods, copay, restoration, network hospitals
- **IRDAI data**: Claim settlement ratios from official sources

### 4. Claims Tracker

End-to-end claims lifecycle management:

- **4 statuses**: Submitted → Under Review → Approved / Rejected
- **Timeline audit**: Every status change logged with timestamp and note
- **Automated notifications**: Email + WhatsApp on every status change
- **Admin workflow**: Agents and admins can update claim status

### 5. Risk Assessment

5-question interactive quiz:

- Income bracket
- Number of dependents
- Existing liabilities
- Current health cover
- Lifestyle factors

Outputs a risk score with personalized recommendations.

### 6. Family Manager

Manage insurance for your entire family:

- Self, spouse, parents, children
- Per-member coverage tracking
- Gap analysis per family member

### 7. Voice Call Integration

Vapi AI voice agent integration:

- Real-time voice conversations with AI advisor
- Mute/unmute toggle
- Call state management (idle → connecting → active → ended)
- Demo mode for development

### 8. Journey Path Visualization

SVG-based life journey component:

- **5 milestones**: Marriage → Baby → Home → Retirement → Legacy
- **Status indicators**: Gold filled (done), hollow pulsing (current), faint (future)
- **Hand-drawn aesthetic**: Dashed chariot trail with CSS path-draw animation

---

## AI System

### Product Retriever

```
┌─────────────────────────────────────────────────┐
│              Product Retriever                   │
│                                                  │
│  User Message                                    │
│      │                                           │
│      ▼                                           │
│  ┌──────────┐    ┌──────────────┐               │
│  │ Category │───▶│  Keyword     │               │
│  │ Detector │    │  Matcher     │               │
│  └──────────┘    └──────┬───────┘               │
│                         │                        │
│                    ┌────▼────┐                   │
│                    │ Named   │                   │
│                    │ Product │                   │
│                    │ Lookup  │                   │
│                    └────┬────┘                   │
│                         │                        │
│                    ┌────▼────────────┐           │
│                    │ Insurer Diversity│           │
│                    │ + Field Filter   │           │
│                    └────┬────────────┘           │
│                         │                        │
│                    Top 3 Products                │
│                    (with official URLs)          │
└─────────────────────────────────────────────────┘
```

- **99 products** across 5 categories from 45+ Indian insurers
- **Hinglish support**: "health", "sehat", "medical", "hospital" all map to health category
- **Named lookup**: "Optima Restore", "Star Health", "LIC" detected directly in messages
- **Insurer diversity**: Deliberately diversifies recommendations across companies
- **Field filtering**: Only surfaces category-differentiating fields to keep AI prompt tokens low

### Life Event Detection

8 detectable life events from natural conversation:

| Event | Trigger Phrases (examples) |
|---|---|
| `MARRIAGE` | "shaadi", "married", "wedding", "biyah" |
| `NEW_BABY` | "baby", "bacha", "pregnant", "expecting" |
| `HOME_PURCHASE` | "ghar", "house", "flat", "property" |
| `NEW_JOB` | "new job", "promotion", "naukri" |
| `RETIREMENT_PLAN` | "retire", "pension", "401k" |
| `HEALTH_CONCERN` | "bimar", "hospital", "diagnosis" |
| `CAR_PURCHASE` | "car", "gaadi", "vehicle" |
| `BUSINESS_START` | "business", "startup", "company" |

Detection uses Groq AI with a JSON-returning prompt. Results are persisted to Firestore and trigger personalized recommendations + automated outreach.

### Bias Detection

Every AI response passes through 3 fairness rules:

1. **NO_GENDER_BIAS**: No gender-specific product filtering ("this is only for men/women")
2. **NO_CASTE_DISCRIMINATION**: No caste/religion-based filtering
3. **INCLUSIVE_LANGUAGE**: No exclusionary or discriminatory language

A **fairness system prompt** (7 non-negotiable guidelines) is injected into every AI call. Bias events are logged to Firestore for audit.

---

## Marketing Automation Engine

### Client-Side Triggers (EmailJS)

| Trigger | Condition | Cooldown |
|---|---|---|
| **Day 3 Drip** | 3 days since first login | One-time |
| **Day 7 Drip** | 7 days since first login | One-time |
| **Day 14 Drip** | 14 days since first login | One-time |
| **Inactivity** | 7 days since last login | Resets on return |
| **Product Interest** | 3+ views of same product | One-time per product |
| **Scroll Depth** | 75%+ page scroll | One-time |
| **Time Spent** | 3+ minutes on site | One-time |

### Server-Side Triggers (Cloud Functions)

| Trigger | Condition | Cooldown |
|---|---|---|
| **Onboarding Complete** | `onboardingComplete` flips true | 72 hours |
| **Life Event Detected** | New event added to `lifeEvents[]` | 48 hours per event |
| **Product View** | 2+ recent product views | 6 hours |
| **High Intent** | `intentScore >= 70` | 48 hours |
| **Inactive User** | 3+ days since last seen | 72 hours |
| **Claim Status Change** | Claim status updated | None (always fires) |

### Multi-Channel Delivery

Every trigger sends across **3 channels** simultaneously:

```
Template (marketingMessages.json)
      │
      ├──▶ Email (subject + body)
      │     • Client: EmailJS
      │     └─ Server: Nodemailer (Gmail SMTP)
      │
      ├──▶ SMS (160-char optimized)
      │     • Client: TextBee
      │     └─ Server: Fast2SMS
      │
      └──▶ WhatsApp (rich text)
            • Client: TextMeBot
            └─ Server: Twilio
```

### Segmented Messaging

5 user segments receive tailored content:

| Segment | Condition | Message Focus |
|---|---|---|
| `family_unprotected` | No policies, has dependents | Urgency, family protection |
| `partial_gap_life` | Health but no life cover | Life cover importance |
| `partial_gap_health` | Life but no health cover | Medical cost exposure |
| `covered` | Both active | Optimization, review |
| `young_unprotected` | No policies, no dependents | Low premiums, lock-in |

### Single Source of Truth

All 100+ marketing templates live in **one file**: `src/data/marketingMessages.json` (357 lines). Edit once, deploy everywhere. Templates use `{{placeholder}}` syntax:

```json
{
  "day3": {
    "family_unprotected": {
      "email": {
        "subject": "{{firstName}}, your household has {{dependents}} dependents and zero active cover",
        "body": "Namaste {{firstName}}! 🙏..."
      },
      "sms": "SAARTHI AI: {{dependents}} dependents, zero cover...",
      "whatsapp": "Namaste {{firstName}}! 🙏..."
    }
  }
}
```

---

## Privacy & Compliance (DPDP 2023)

SaarthiAI implements India's Digital Personal Data Protection Act as an **architectural layer**, not a checkbox.

### PII Masking

Every user message is sanitized before reaching any AI model:

| Data Type | Detection Pattern | Redaction |
|---|---|---|
| Email | `user@domain.com` | `[EMAIL_REDACTED]` |
| Phone | `+91 98765 43210` | `[PHONE_REDACTED]` |
| Aadhaar | 12-digit numeric | `[AADHAAR_REDACTED]` |
| PAN | `ABCDE1234F` | `[PAN_REDACTED]` |
| Name | Contextual patterns | `[NAME_REDACTED]` |
| DOB | Date formats | `[DOB_REDACTED]` |

### Consent Management

5 granular consent types:

| Type | Required | Controls |
|---|---|---|
| `essential` | Always | Core functionality |
| `analytics` | Optional | Behavior tracking |
| `marketing` | Optional | Personalized offers |
| `aiProcessing` | Optional | AI model calls |
| `voice` | Optional | Voice agent features |

- **Storage**: Cookies (365-day expiry, SameSite=Strict, Secure in production) + Firestore
- **Audit**: Every grant/revoke written to `consentAudit` collection
- **Withdrawal**: Clears cookies, localStorage, revokes Firestore consent
- **Modal**: Shown on first visit with "Accept All", "Essential Only", and granular toggles

### Bias Monitoring

- **System prompt injection**: 7 fairness guidelines in every AI call
- **Response auditing**: Every AI response checked for gender, caste, religion, ethnicity, region bias
- **Audit trail**: Bias events logged with timestamp, input, output, and rule violated

### Firestore Security Rules

```javascript
// Role-based access control
match /users/{uid} {
  allow read, update: if isSignedIn() && (resource.data.uid == request.auth.uid || hasRole('admin'));
  allow create: if isSignedIn() && request.resource.data.uid == request.auth.uid;
}

match /products/{id} {
  allow read: if true;  // Public catalog
  allow write: if hasRole('admin');
}

match /claims/{id} {
  allow create: if isSignedIn() && request.resource.data.uid == request.auth.uid;
  allow read, update: if isSignedIn() && (resource.data.uid == request.auth.uid || hasRole('admin') || hasRole('agent'));
}
```

---

## Design System

### Indian Cultural Palette

| Token | Hindi | Hex | Usage |
|---|---|---|---|
| `raat` | रात (Night) | `#12172B` | Dark surfaces, nav, sidebar |
| `diya` | दीया (Lamp) | `#F2A93B` | Primary accent, CTAs, gold |
| `dhoop` | धूप (Sunlight) | `#F7F2E6` | Light backgrounds |
| `megh` | मेघ (Cloud) | `#7C8598` | Muted text, borders |
| `sindoor` | सिंदूर (Vermilion) | `#8C2F2F` | Alerts, errors |
| `safed` | सफ़ेद (White) | `#FFFFFF` | Card surfaces |

### Typography

- **Primary**: IBM Plex Sans + IBM Plex Sans Devanagari (bilingual)
- **Display**: Instrument Serif (italic hero lines)
- **Mono**: IBM Plex Mono (data, code)

### CSS Features

- **Glass morphism**: `backdrop-blur` cards with translucent backgrounds
- **Gradient text**: Marigold gold gradients for headings
- **Card hover lift**: `translateY(-4px)` with shadow transition
- **Button press**: `scale(0.96)` on active click
- **Loading skeletons**: Shimmer animation for async states
- **Custom scrollbars**: Themed to match design tokens
- **Path draw animation**: SVG trail for JourneyPath component

---

## Cloud Functions

6 serverless functions running on Firebase Cloud Functions (Node 24):

| Function | Trigger | Purpose |
|---|---|---|
| `onOnboardingComplete` | `users/{uid}` onUpdate | WhatsApp welcome message via Twilio |
| `onLifeEventDetected` | `users/{uid}` onUpdate | WhatsApp + Email notification |
| `onProductView` | `behaviorLogs` onWrite | WhatsApp follow-up after 2+ views |
| `scheduledOutreach` | PubSub daily (9:30 AM IST) | High-intent + inactive user outreach |
| `onClaimStatusChange` | `claims/{id}` onUpdate | Email + WhatsApp status notification |
| `sendSMS` | HTTPS Callable | Fast2SMS SMS delivery |

**Anti-spam**: Cooldown periods (6–72 hours) prevent message fatigue.

**AI-Generated Messages**: WhatsApp messages are generated by Groq AI with hardcoded fallbacks.

---

## Getting Started

### Prerequisites

- Node.js 20+
- Firebase project (Auth, Firestore, Functions enabled)
- Groq API key (free tier available)
- Twilio account (for WhatsApp, optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/anomalyco/opencode.git
cd opencode

# Install dependencies
npm install

# Install Cloud Functions dependencies
cd functions && npm install && cd ..
```

### Development

```bash
npm run dev          # Start Vite dev server
npm run build        # Production build
npm run lint         # ESLint
npm run preview      # Preview production build
```

### Seed Product Data

```bash
npm run sync:products   # Sync insuranceProducts.json to Firestore
```

### Deploy

```bash
npm run build                    # Build frontend
firebase deploy --only functions # Deploy Cloud Functions
vercel --prod                    # Deploy frontend to Vercel
```

---

## Project Structure

```
SAARTHI-AI-main/
├── src/
│   ├── ai/                          # AI Orchestration Layer
│   │   ├── claudeAgent.js           # Groq AI chat agent (Llama 3.3 70B)
│   │   ├── recommendationEngine.js  # Hybrid rule + AI recommendations
│   │   ├── lifeEventDetector.js     # LLM-based life event detection
│   │   ├── productRetriever.js      # Category + keyword product matching
│   │   ├── marketingCopy.js         # Template resolver for all channels
│   │   ├── messageGenerator.js      # Proactive message generation
│   │   └── userStatus.js            # 5-segment user classifier
│   │
│   ├── components/
│   │   ├── CustomerLayout.jsx       # Shell layout with sidebar + topnav
│   │   ├── ChatWidget.jsx           # Floating AI chat widget
│   │   ├── ConsentModal.jsx         # DPDP consent popup
│   │   ├── VoiceCallButton.jsx      # Vapi AI voice call UI
│   │   ├── JourneyPath.jsx          # SVG life journey visualization
│   │   ├── ProductCard.jsx          # Insurance product display
│   │   ├── blocks/
│   │   │   └── AnimatedCardsStack.jsx  # Scroll-driven card animation
│   │   └── ui/
│   │       ├── Avatar.jsx           # Radix UI avatar
│   │       └── GlowingShadow.jsx    # Glow effect component
│   │
│   ├── data/
│   │   ├── insuranceProducts.json   # 99 products, 45+ insurers, 5 categories
│   │   └── marketingMessages.json   # 100+ templates: email, SMS, WhatsApp
│   │
│   ├── firebase/
│   │   ├── config.js                # Firebase app initialization
│   │   ├── auth.js                  # Auth methods (Google, Email, Phone OTP)
│   │   └── firestore.js             # All Firestore CRUD (415 lines)
│   │
│   ├── hooks/
│   │   ├── useAuth.jsx              # Auth context (user, profile, consent, roles)
│   │   ├── useBehaviorTracker.jsx   # Page views, product views, time tracking
│   │   ├── useConsent.jsx           # DPDP consent submit/withdraw
│   │   ├── useEmailTriggers.js      # 7 email trigger types
│   │   └── useNotifications.jsx     # Notification center
│   │
│   ├── pages/                       # 21 page components
│   │   ├── Landing.jsx              # Marketing landing page
│   │   ├── Login.jsx / Signup.jsx   # Auth pages (Google, Email, Phone OTP)
│   │   ├── Onboarding.jsx           # 3-step onboarding with DPDP consent
│   │   ├── CustomerDashboard.jsx    # Main dashboard (Journey, Recs, Banner)
│   │   ├── ChatAgent.jsx            # Bilingual AI chat with voice
│   │   ├── PolicyCompare.jsx        # Side-by-side policy comparison
│   │   ├── PremiumCalculator.jsx    # Real-time premium estimation
│   │   ├── ClaimsTracker.jsx        # Claims lifecycle management
│   │   ├── RiskAssessment.jsx       # 5-question risk quiz
│   │   ├── FamilyManager.jsx        # Family insurance management
│   │   ├── AdminPanel.jsx           # Full admin dashboard
│   │   ├── AgentDashboard.jsx       # Insurance agent dashboard
│   │   └── ...                      # 10 more pages
│   │
│   ├── utils/
│   │   ├── piiMasker.js             # PII detection & masking (6 types)
│   │   ├── biasDetector.js          # Responsible AI bias checking
│   │   └── consentChecker.js        # Cookie + Firestore consent management
│   │
│   ├── App.jsx                      # Route definitions (21 routes)
│   └── main.jsx                     # React root + providers
│
├── functions/                       # Firebase Cloud Functions (Node 24)
│   ├── index.js                     # 6 exported functions (428 lines)
│   ├── marketingMessages.json       # Copy of templates for server use
│   └── package.json
│
├── api/                             # Vercel Serverless Functions
│   ├── send-email.js                # EmailJS proxy
│   └── send-sms.js                  # Textbelt SMS proxy
│
├── scripts/
│   ├── syncProductsToFirestore.js   # JSON → Firestore sync
│   ├── enrichProducts.js            # Product data enrichment
│   └── parse_products.py            # HTML → JSON product parser
│
├── firestore.rules                  # Firestore security rules (71 lines)
├── storage.rules                    # Firebase Storage rules
├── vercel.json                      # Vercel rewrites + SPA fallback
├── firebase.json                    # Firebase project config
├── tailwind.config.js               # Custom design system tokens
└── vite.config.js                   # Vite config with proxies
```

---

## Key Metrics

| Metric | Value |
|---|---|
| **Page Components** | 21 |
| **Cloud Functions** | 6 |
| **Insurance Products** | 99 |
| **Insurance Companies** | 45+ |
| **Product Categories** | 5 (Health, Life, Motor, Property, Retirement) |
| **Marketing Templates** | 100+ (Email, SMS, WhatsApp) |
| **User Segments** | 5 |
| **Life Events Detected** | 8 |
| **Consent Types** | 5 |
| **PII Types Masked** | 6 |
| **Bias Rules** | 3 |
| **Firestore Collections** | 12+ |
| **Email Trigger Types** | 7 |
| **Cloud Function Triggers** | 6 |
| **Routes** | 21 |
| **Design Tokens** | 6 (Indian cultural names) |
| **Communication Channels** | 8 (WhatsApp ×2, SMS ×3, Email ×2, Push, Voice) |

---

## Vision for Bharat

> India has **400M+ uninsured people**. Insurance advisory is broken — opaque, biased, and inaccessible.

SaarthiAI is built to fix this:

- **Accessible**: Bilingual (Hindi + English), works on low-bandwidth, culturally-aware design
- **Transparent**: No hidden terms, clear comparisons, real product data from 45+ insurers
- **Ethical**: DPDP 2023 compliant, bias-monitored, PII-masked, consent-first
- **Intelligent**: AI that understands life events, not just search queries
- **Automated**: Marketing that reaches users at the right moment, on the right channel

---

## License

This project is licensed under the **MIT License**.

```
MIT License

Copyright (c) 2026 SaarthiAI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="">

**Built with conviction. Shipped in 48 hours. Ranked top 10 nationally.**

*SaarthiAI — Har ghar ki ek raah hoti hai.* 🛡️

</div>
