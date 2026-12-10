# 🏠 BETE — Centralized House Rental System

> **Streamlining Addis Ababa’s residential rental market by replacing fragmented, manual house-hunting with a single, verified source of truth.**

[![Course](https://img.shields.io/badge/Course-CoSc3311%20Software%20Engineering-blue)](#)
[![Institution](https://img.shields.io/badge/AAU-Department%20of%20Computer%20Science-green)](#)
[![Methodology](https://img.shields.io/badge/Methodology-Agile%20Scrum-orange)](#)
[![Frontend](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?logo=react)](#)
[![Backend](https://img.shields.io/badge/Backend-Supabase%20(PostgreSQL)-3ECF8E?logo=supabase)](#)

---

## 📖 Overview

Finding a house to rent in Addis Ababa currently relies heavily on exhausting neighborhood foot traffic, informal word-of-mouth broker networks, and unverified verbal agreements. Because listing records are scattered across different brokers and landlords, tenants frequently encounter outdated availability statuses, sudden price changes, and commission disputes, while landlords suffer from prolonged property vacancies.

**BETE** solves this by introducing a **centralized, real-time web platform** connecting **Tenants**, **Landlords**, and **Brokers** under a unified relational database. When a property's status or price is updated, every user sees the change immediately—eliminating wasted trips and establishing market transparency.

---

## 🎯 Core Objectives & Scope

### In-Scope (MVP)
- **Role-Based Access Control (RBAC):** Secure user registration, authentication, and dedicated dashboards for **Tenants**, **Landlords**, and **Brokers** enforced via PostgreSQL Row-Level Security (RLS).
- **Property Listing Management:** Full CRUD operations allowing authorized landlords and brokers to publish listings and update availability statuses (`Available`, `Reserved`, `Occupied`).
- **Dynamic Search & Filtering:** Fast indexed database queries enabling tenants to filter properties by location/sub-city, price range, and house specifications.
- **Real-Time Notifications:** Live subscription alerts notifying tenants whenever a followed property changes price or availability status.

### Out-of-Scope
- Online financial payment gateway integration for rent deposits.
- Native iOS/Android mobile apps (MVP focuses on a responsive web application).
- Automated physical lease contract generation or legal notarization.

---

## 🛠️ Tech Stack & Architecture

BETE uses a modern client–server architecture designed for zero-cost academic hosting and real-time relational data integrity:

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React (Vite) + Tailwind CSS | Responsive, component-driven user interface |
| **Hosting** | GitHub Pages + GitHub Actions | Automated CI/CD build and static deployment |
| **Backend / BaaS** | Supabase | Managed backend APIs, Authentication, and Realtime subscriptions |
| **Database** | PostgreSQL | Normalized relational schema with Row-Level Security (RLS) |

---

## 🔄 Development Methodology (Agile Scrum)

We follow an **8-week Agile Scrum** workflow structured into **2-week sprints**:
- **Backlog Prioritization:** User stories ordered using **MoSCoW** (*Must, Should, Could, Won't*).
- **Version Control:** Feature-branch Git workflow (`feature/<task-name>`) with mandatory pull request reviews before merging into `main`.
- **Quality Assurance:** Unit, integration, system, and user acceptance testing (UAT) conducted across sprints.

### 🗓️ 8-Week Roadmap
1. **Week 1:** Requirements Analysis & Product Backlog Formulation
2. **Weeks 2–3:** System Design (UML Use Case, Class & Sequence Diagrams, ER Schema, UI Prototypes)
3. **Weeks 3–6:** Core Feature Implementation (Auth, Listings, Search, Notifications)
4. **Weeks 6–7:** Integration & System Testing
5. **Week 8:** Final Documentation & Live MVP Demonstration

---

## 👥 Project Team (Group 6 — Batch of 2017)

**Institution:** Addis Ababa University, College of Natural and Computational Sciences, Department of Computer Science  
**Course:** Introduction to Software Engineering (`CoSc3311`) — Semester I, 2026/2027  
**Advisor / Instructor:** Dagmawi Lemma

| Name | Student ID | Scrum Role | Primary Focus Area |
| :--- | :--- | :--- | :--- |
| **Bethlehem Gebremichael** | `UGR/1288/17` | **Product Owner** | Community representation, Backlog & Priorities |
| **Hana Birhanu** | `UGR/1855/17` | **Scrum Master** | Sprint facilitation, Process & Obstacle removal |
| **Hermella Amha** | `UGR/8727/17` | **Developer** | Requirements Analysis & UML Modeling |
| **Hanna Tsegay** | `UGR/8548/17` | **Developer** | UI/UX Design & Frontend Components |
| **Habeshawit Elias** | `UGR/2617/17` | **Developer** | Core Application Logic & API Integration |
| **Bethelhem Zewdu** | `UGR/7774/17` | **Developer** | PostgreSQL Schema & Row-Level Security |
| **Aron Weldegebriel** | `UGR/8495/17` | **Developer** | Testing, Integration & QA Reports |

---

## 🚀 Getting Started (Local Setup)

### Prerequisites
- Node.js (`v18+`) & npm
- A Supabase project URL and anonymous public key

### Installation
```bash
# 1. Clone the repository
git clone [https://github.com/](https://github.com/)<your-org-or-username>/bete-house-rental.git
cd bete-house-rental

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY inside .env

# 4. Run the development server
npm run dev
