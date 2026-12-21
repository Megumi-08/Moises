 <div align="center">

<img src="https://res.cloudinary.com/r484dugg/image/upload/v1797254116/Moises_Logo_on_a_Glossy_Halftone_Background_eroqyv.png" alt="Moises Logo" width="512" />

# MOISES

### Curated Fashion & Beauty

*A modern e-commerce experience designed to bring fashion and beauty together.*

[Live Website](https://moises-theta.vercel.app/) · [GitHub Repository](https://github.com/Megumi-08/Moises)

</div>

---

## About the Project

**Moises** is a full-stack e-commerce platform focused on curated fashion and beauty products. It combines a modern shopping experience with personalized features, intelligent styling assistance, and administrative tools.

The project aims to make online shopping more engaging through a clean interface, product discovery, and AI-powered assistance.

## Features

- **Modern Shopping Experience** — Browse curated fashion and beauty products.
- **User Authentication** — Account registration, login, and profile management.
- **Product Discovery** — Explore products and discover different collections.
- **Wishlist & Shopping** — Save favourite products and manage shopping activities.
- **AI Stylist** — Get AI-powered fashion assistance using Google's Gemini API.
- **Admin Dashboard** — Manage the store and its administrative features.
- **Feed Customization** — Customize the storefront's product feed.
- **Order Management** — Support for managing customer orders.
- **Responsive Interface** — Designed to provide a consistent experience across screen sizes.
- **Payment Integration** — Stripe integration for payment-related functionality.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| AI Integration | Google Gemini API |
| Payments | Stripe |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git & GitHub |

## Architecture

Moises uses a separated frontend and backend architecture.

```text
                MOISES
                   |
          +--------+--------+
          |                 |
       Frontend           Backend
        Vercel             Render
          |                 |
          +--------API------+
                   |
              MongoDB Atlas
                   |
             Application Data
```

The React frontend communicates with the Node.js/Express backend through API endpoints. MongoDB Atlas provides persistent database storage.

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- MongoDB Atlas account (for your own backend setup)
- Google Gemini API key (for AI Stylist functionality)
- Stripe credentials (if configuring payment functionality)

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/Megumi-08/Moises.git
cd Moises
```

**2. Install project dependencies**

```bash
npm install
```

**3. Configure environment variables**

Create the necessary environment files using `.env.example` as a reference.

Configure the required credentials for:

- MongoDB connection
- JWT authentication
- Google Gemini API
- Stripe integration

Never commit actual API keys, database credentials, or other secrets to GitHub.

**4. Start the backend**

```bash
cd backend
npm install
node server.js
```

**5. Start the frontend**

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend and backend can now run locally, provided their environment variables and configurations are correctly set.

## Deployment

The production application uses separate hosting services:

- **Vercel:** React frontend.
- **Render:** Node.js and Express backend.
- **MongoDB Atlas:** Database.

The application is deployed at:

**https://moises-theta.vercel.app/**

## Project Goals

Moises is an ongoing development project focused on building a polished, responsive, and user-friendly e-commerce experience while exploring full-stack development and AI integration.

---

<div align="center">

**MOISES — Curated Fashion & Beauty**

Built with creativity, technology, and attention to detail.

</div>
