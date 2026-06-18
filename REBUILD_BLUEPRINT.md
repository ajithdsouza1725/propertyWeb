# RohanReality — Full Stack Rebuild Blueprint
## React.js + Node.js + Express + MySQL

> Use this document as a comprehensive prompt/specification to rebuild the entire property marketplace from scratch.

---

## 1. PROJECT OVERVIEW

**RohanReality** is a luxury real estate marketplace for Mangalore, India. Three user roles: **Buyer**, **Seller** (owner/agent), **Admin**. Features include property listings with approval workflow, enquiry management, CMS-driven content, SEO pages, and a full admin dashboard.

### Tech Stack (New)
| Layer | Technology |
|-------|-----------|
| Frontend | React.js 18+ with React Router v6, Tailwind CSS, shadcn/ui |
| Backend | Node.js 20+ with Express.js |
| Database | MySQL 8+ with Sequelize ORM (or Prisma) |
| Auth | JWT (access tokens), bcrypt for passwords |
| File Uploads | Multer → local disk (or S3) |
| Migrations | Sequelize migrations (or Prisma migrate) |

---

## 2. FOLDER STRUCTURE

```
rohanreality/
├── client/                     # React frontend (Vite)
│   ├── public/
│   ├── src/
│   │   ├── api/                # Axios instance, API functions
│   │   ├── components/
│   │   │   ├── ui/             # Button, Card, Input, Dialog, etc.
│   │   │   ├── layout/         # Header, Footer, MobileNav, Sidebar
│   │   │   ├── property/       # PropertyCard, EnquiryCard, EMI calc, Gallery
│   │   │   ├── search/         # HeroSearch, Filters
│   │   │   ├── admin/          # AdminGuard, ApprovalBox
│   │   │   └── auth/           # LoginForm, SignupForm, RoleGuard
│   │   ├── hooks/              # useAuth, usePublicCatalog, usePublicLocalities
│   │   ├── lib/                # utils, format, compare store, recently-viewed
│   │   ├── pages/
│   │   │   ├── marketing/      # Home, Listings, PropertyDetail, About, Contact, etc.
│   │   │   ├── auth/           # Login, Signup, ForgotPassword, ResetPassword
│   │   │   ├── account/        # BuyerDashboard, SavedProperties
│   │   │   ├── seller/         # SellerDashboard, MyProperties, CreateProperty, EditProperty, Profile
│   │   │   └── admin/          # Dashboard, Properties, Users, Enquiries, Locations, Settings, etc.
│   │   ├── context/            # AuthContext
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   └── package.json
│
├── server/                     # Express backend
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js           # Sequelize instance
│   │   │   ├── cors.js
│   │   │   └── env.js          # dotenv config
│   │   ├── middleware/
│   │   │   ├── auth.js         # JWT verify middleware
│   │   │   ├── requireRole.js  # Role-based guard
│   │   │   ├── rateLimiter.js  # IP-based rate limiting
│   │   │   └── upload.js       # Multer config
│   │   ├── models/             # Sequelize models
│   │   │   ├── User.js
│   │   │   ├── Property.js
│   │   │   ├── PropertyImage.js
│   │   │   ├── Enquiry.js
│   │   │   ├── Locality.js
│   │   │   ├── PropertyType.js
│   │   │   ├── Amenity.js
│   │   │   ├── PropertyAmenity.js  # Join table
│   │   │   ├── ContactMessage.js
│   │   │   ├── Notification.js
│   │   │   ├── Banner.js
│   │   │   ├── SeoPage.js
│   │   │   ├── Testimonial.js
│   │   │   ├── CmsSection.js
│   │   │   ├── SavedProperty.js
│   │   │   ├── PasswordResetToken.js
│   │   │   └── index.js        # Associations setup
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── public.js
│   │   │   ├── account.js
│   │   │   ├── seller.js
│   │   │   ├── admin.js
│   │   │   └── upload.js
│   │   ├── services/
│   │   │   ├── jwtService.js
│   │   │   ├── authService.js
│   │   │   ├── passwordResetService.js
│   │   │   ├── mailService.js
│   │   │   └── notificationService.js
│   │   ├── jobs/
│   │   │   └── listingExpiry.js  # Cron: expire old listings
│   │   ├── utils/
│   │   │   ├── slugify.js
│   │   │   ├── pagination.js
│   │   │   └── ApiError.js
│   │   └── app.js              # Express app setup
│   ├── migrations/             # Sequelize migrations
│   ├── seeders/                # Bootstrap admin user
│   ├── uploads/                # Local file storage
│   ├── .env
│   └── package.json
│
└── README.md
```

---

## 3. DATABASE SCHEMA (MySQL)

### 3.1 Enums (use ENUM type in MySQL)

```
UserRole:       'buyer', 'owner', 'agent', 'admin'
UserStatus:     'active', 'blocked', 'pending'
ApprovalStatus: 'pending', 'approved', 'rejected'
ListingStatus:  'active', 'sold', 'rented', 'inactive', 'expired'
PropertyPurpose:'buy', 'sell', 'rent'
EnquiryStatus:  'NEW', 'ASSIGNED', 'CLOSED'
```

### 3.2 Tables

#### `users`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| full_name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | UNIQUE, nullable |
| phone | VARCHAR(20) | UNIQUE, nullable |
| password_hash | VARCHAR(255) | NOT NULL |
| role | ENUM('buyer','owner','agent','admin') | NOT NULL |
| profile_image | VARCHAR(500) | nullable |
| business_name | VARCHAR(255) | nullable |
| is_verified | BOOLEAN | NOT NULL, DEFAULT false |
| status | ENUM('active','blocked','pending') | NOT NULL, DEFAULT 'active' |
| created_at | TIMESTAMP | NOT NULL, DEFAULT NOW() |
| updated_at | TIMESTAMP | NOT NULL, DEFAULT NOW() ON UPDATE |

#### `property_types`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| name | VARCHAR(100) | NOT NULL |
| slug | VARCHAR(100) | NOT NULL, UNIQUE |
| is_active | BOOLEAN | NOT NULL, DEFAULT true |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

#### `localities`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| city | VARCHAR(100) | NOT NULL |
| name | VARCHAR(100) | NOT NULL |
| slug | VARCHAR(100) | NOT NULL, UNIQUE |
| description | TEXT | nullable |
| image_url | VARCHAR(500) | nullable |
| is_featured | BOOLEAN | NOT NULL, DEFAULT false |
| is_active | BOOLEAN | NOT NULL, DEFAULT true |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

#### `amenities`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| name | VARCHAR(100) | NOT NULL, UNIQUE |
| icon | VARCHAR(50) | nullable |
| is_active | BOOLEAN | NOT NULL, DEFAULT true |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

#### `properties`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| user_id | BIGINT | NOT NULL, FK → users(id) |
| title | VARCHAR(255) | NOT NULL |
| slug | VARCHAR(255) | NOT NULL, UNIQUE |
| purpose | ENUM('buy','sell','rent') | NOT NULL |
| property_type_id | BIGINT | NOT NULL, FK → property_types(id) |
| description | TEXT | nullable |
| price | BIGINT | NOT NULL |
| security_deposit | BIGINT | nullable |
| address_line | VARCHAR(500) | nullable |
| city | VARCHAR(100) | nullable |
| locality_id | BIGINT | nullable, FK → localities(id) |
| pincode | VARCHAR(10) | nullable |
| latitude | DOUBLE | nullable |
| longitude | DOUBLE | nullable |
| bedrooms | INT | nullable |
| bathrooms | INT | nullable |
| balconies | INT | nullable |
| area_sqft | INT | nullable |
| carpet_area_sqft | INT | nullable |
| furnishing_status | VARCHAR(50) | nullable |
| parking_count | INT | nullable |
| property_age | INT | nullable |
| floor_number | INT | nullable |
| total_floors | INT | nullable |
| facing | VARCHAR(20) | nullable |
| possession_status | VARCHAR(50) | nullable |
| ownership_type | VARCHAR(50) | nullable |
| extra_fields | JSON | NOT NULL, DEFAULT '{}' |
| is_featured | BOOLEAN | NOT NULL, DEFAULT false |
| is_verified | BOOLEAN | NOT NULL, DEFAULT false |
| approval_status | ENUM('pending','approved','rejected') | NOT NULL, DEFAULT 'pending' |
| rejection_reason | TEXT | nullable |
| listing_status | ENUM('active','sold','rented','inactive','expired') | NOT NULL, DEFAULT 'active' |
| views_count | BIGINT | NOT NULL, DEFAULT 0 |
| expires_at | TIMESTAMP | nullable |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

**Indexes:** `(slug)`, `(user_id)`, `(approval_status, listing_status)`, `(purpose)`, `(locality_id)`

#### `property_images`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| property_id | BIGINT | NOT NULL, FK → properties(id) ON DELETE CASCADE |
| image_url | VARCHAR(500) | NOT NULL |
| alt_text | VARCHAR(255) | nullable |
| sort_order | INT | NOT NULL, DEFAULT 0 |
| created_at | TIMESTAMP | DEFAULT NOW() |

#### `property_amenities` (join table — no model, raw table)
| Column | Type | Constraints |
|--------|------|-------------|
| property_id | BIGINT | FK → properties(id) ON DELETE CASCADE |
| amenity_id | BIGINT | FK → amenities(id) ON DELETE CASCADE |
| | | PRIMARY KEY (property_id, amenity_id) |

#### `enquiries`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| property_id | BIGINT | NOT NULL, FK → properties(id) |
| user_id | BIGINT | nullable, FK → users(id) |
| assigned_seller_id | BIGINT | nullable, FK → users(id) |
| name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | nullable |
| phone | VARCHAR(20) | NOT NULL |
| message | TEXT | nullable |
| status | ENUM('NEW','ASSIGNED','CLOSED') | NOT NULL, DEFAULT 'NEW' |
| source | VARCHAR(50) | NOT NULL, DEFAULT 'website' |
| assigned_at | TIMESTAMP | nullable |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

#### `saved_properties`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| user_id | BIGINT | NOT NULL, FK → users(id) |
| property_id | BIGINT | NOT NULL, FK → properties(id) |
| created_at | TIMESTAMP | DEFAULT NOW() |
| | | UNIQUE (user_id, property_id) |

#### `contact_messages`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | nullable |
| phone | VARCHAR(20) | nullable |
| message | TEXT | NOT NULL |
| is_read | BOOLEAN | NOT NULL, DEFAULT false |
| created_at | TIMESTAMP | DEFAULT NOW() |

#### `notifications`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| user_id | BIGINT | NOT NULL, FK → users(id) |
| title | VARCHAR(255) | NOT NULL |
| message | TEXT | NOT NULL |
| is_read | BOOLEAN | NOT NULL, DEFAULT false |
| created_at | TIMESTAMP | DEFAULT NOW() |

#### `banners`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| title | VARCHAR(255) | nullable |
| subtitle | VARCHAR(500) | nullable |
| image_url | VARCHAR(500) | nullable |
| button_text | VARCHAR(100) | nullable |
| button_link | VARCHAR(500) | nullable |
| page_type | VARCHAR(50) | NOT NULL, DEFAULT 'homepage' |
| is_active | BOOLEAN | NOT NULL, DEFAULT true |
| created_at | TIMESTAMP | DEFAULT NOW() |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

#### `seo_pages`
| Column | Type | Constraints |
|--------|------|-------------|
| page_key | VARCHAR(128) | PRIMARY KEY (natural key) |
| page_title | VARCHAR(255) | nullable |
| meta_title | VARCHAR(255) | nullable |
| meta_description | TEXT | nullable |
| og_image | VARCHAR(500) | nullable |
| schema_json | JSON | nullable |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

#### `testimonials`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| name | VARCHAR(255) | NOT NULL |
| designation | VARCHAR(255) | nullable |
| comment | TEXT | NOT NULL |
| image_url | VARCHAR(500) | nullable |
| is_active | BOOLEAN | NOT NULL, DEFAULT true |
| sort_order | INT | NOT NULL, DEFAULT 0 |
| created_at | TIMESTAMP | DEFAULT NOW() |

#### `cms_sections`
| Column | Type | Constraints |
|--------|------|-------------|
| section | VARCHAR(64) | PRIMARY KEY (natural key) |
| payload | JSON | NOT NULL, DEFAULT '{}' |
| updated_at | TIMESTAMP | DEFAULT NOW() ON UPDATE |

**CMS sections used:** `homepage`, `settings`, `seo`, `privacy`, `terms`

#### `password_reset_tokens`
| Column | Type | Constraints |
|--------|------|-------------|
| id | BIGINT AUTO_INCREMENT | PRIMARY KEY |
| user_id | BIGINT | NOT NULL, FK → users(id) |
| token_hash | VARCHAR(255) | NOT NULL |
| expires_at | TIMESTAMP | NOT NULL |
| used | BOOLEAN | NOT NULL, DEFAULT false |
| created_at | TIMESTAMP | DEFAULT NOW() |

---

## 4. API ENDPOINTS (75 total)

### 4.1 Auth — `/api/auth` (Public)

| Method | Path | Body | Response |
|--------|------|------|----------|
| POST | `/signup` | fullName, email?, phone?, password, role | {accessToken} |
| POST | `/login` | identifier, password | {accessToken} |
| GET | `/me` | — | {id, fullName, email, phone, businessName, role, status} |
| POST | `/forgot-password` | identifier | {ok: true} |
| POST | `/reset-password` | token, newPassword | {ok: true} |

**Logic:**
- Login accepts email OR phone as `identifier`
- Signup creates user with bcrypt hashed password, returns JWT
- JWT contains: userId, role, iat, exp (default 720 min TTL)
- Forgot password: generate random token, hash with SHA-256, store in password_reset_tokens, email link
- Reset password: verify token hash, check not expired/used, update password

### 4.2 Public — `/api/public` (No auth)

| Method | Path | Params | Response |
|--------|------|--------|----------|
| GET | `/property-types` | — | [{id, name, slug}] |
| GET | `/localities` | — | [{id, city, name, slug, isFeatured}] |
| GET | `/properties` | purpose, locality, type, q, minPrice, maxPrice, minBedrooms, maxBedrooms, minAreaSqft, maxAreaSqft, sort, page, size | PageResponse of PropertySummary |
| GET | `/properties/:slug` | — | Full PropertyDetails + images + amenities |
| GET | `/properties/featured` | ids (comma-separated) | [PropertySummary] |
| GET | `/banners` | pageType? | [{id, title, subtitle, imageUrl, ...}] |
| GET | `/testimonials` | — | [{id, name, designation, comment, ...}] |
| GET | `/seo-pages/:pageKey` | — | {pageKey, metaTitle, metaDescription, ...} |
| POST | `/enquiries` | propertyId/propertySlug, name, phone, email?, message? | {id, status} |
| POST | `/contact` | name, email?, phone?, message | {id, ok} |
| GET | `/cms/:section` | section: homepage/settings/seo/privacy/terms | JSON payload |

**Rate limits:** POST `/enquiries` = 10/IP/10min, POST `/contact` = 5/IP/10min

**PropertySummary fields:** id, title, slug, purpose, price, locality, city, propertyType, bedrooms, bathrooms, areaSqft, thumbUrl, isFeatured, isVerified, createdAt

**PropertyDetails fields:** all PropertySummary + description, securityDeposit, addressLine, pincode, latitude, longitude, balconies, carpetAreaSqft, furnishingStatus, parkingCount, propertyAge, floorNumber, totalFloors, facing, possessionStatus, ownershipType, extraFields, viewsCount, images[], amenities[], isSaved (if JWT present), seller{id, fullName, businessName, phone}

### 4.3 Account — `/api/account` (Any authenticated)

| Method | Path | Body/Params | Response |
|--------|------|-------------|----------|
| GET | `/profile` | — | {id, fullName, email, phone, role, isVerified, createdAt} |
| PUT | `/profile` | fullName, phone? | updated profile |
| POST | `/profile/change-password` | currentPassword, newPassword | {message} |
| GET | `/saved` | page, size | PageResponse of PropertySummary |
| GET | `/saved/check` | propertyId | {saved: bool} |
| POST | `/saved/:propertyId` | — | {saved: true} |
| DELETE | `/saved/:propertyId` | — | {saved: false} |
| GET | `/enquiries` | page, size | PageResponse of user's enquiries |
| GET | `/notifications` | page, size | PageResponse |
| GET | `/notifications/unread-count` | — | {count} |
| POST | `/notifications/:id/read` | — | {id, read: true} |
| POST | `/notifications/read-all` | — | {updated: count} |

### 4.4 Seller — `/api/seller` (Roles: owner, agent, admin)

| Method | Path | Body/Params | Response |
|--------|------|-------------|----------|
| GET | `/dashboard/stats` | — | {totalListings, activeListings, pendingListings, ...} |
| GET | `/properties` | page, size, q | PageResponse of seller's listings |
| GET | `/properties/:id` | — | Full property (own only) |
| POST | `/properties` | title, purpose, propertyTypeId, price, ... (see schema) | {id, status} |
| PUT | `/properties/:id` | same as create | {id, approvalStatus} |
| DELETE | `/properties/:id` | — | {deleted: true} |
| POST | `/properties/:id/resubmit` | — | {id, approvalStatus: 'pending'} |
| POST | `/properties/:id/images` | {urls: [string]} | {id, imageUrls} |
| DELETE | `/properties/:id/images/:imageId` | — | {message} |
| PUT | `/properties/:id/images/reorder` | {imageIds: [long]} | {message} |
| POST | `/properties/:id/renew` | — | {message} (extends expires_at) |
| POST | `/properties/:id/status` | {status} | {id, listingStatus} |
| POST | `/uploads` | multipart file | {url} |
| GET | `/enquiries` | page, size, q | Assigned enquiries |
| GET | `/profile` | — | MeResponse |
| PUT | `/profile` | fullName, email?, phone?, businessName? | MeResponse |
| POST | `/profile/password` | currentPassword, newPassword | {ok} |

**Property create logic:**
1. Auto-generate slug from title (slugify + append random if duplicate)
2. Set approval_status = 'pending', listing_status = 'active'
3. Set expires_at = now + 90 days
4. Assign user_id from JWT
5. Create notification for admin: "New property submitted for review"

### 4.5 Admin — `/api/admin` (Role: admin)

#### Properties & Approval
| Method | Path | Body/Params | Response |
|--------|------|-------------|----------|
| GET | `/properties` | status? | All properties with seller info |
| GET | `/properties/:id` | — | Full detail + seller + images |
| PUT | `/properties/:id` | partial fields | {updated: true} |
| POST | `/properties/:id/approve` | — | {approvalStatus: 'approved'} |
| POST | `/properties/:id/reject` | {reason} | {approvalStatus: 'rejected'} |
| POST | `/properties/:id/featured` | — | Toggle isFeatured |
| DELETE | `/properties/:id` | — | Hard delete |
| GET | `/properties/:id/enquiries` | — | Enquiries for property |
| GET | `/properties/:id/similar` | — | Top 5 similar properties |

#### Enquiries
| Method | Path | Body/Params | Response |
|--------|------|-------------|----------|
| GET | `/enquiries` | page, size, status, q, dateFrom, dateTo, sellerId | PageResponse |
| GET | `/enquiries/export` | same filters | CSV download |
| PUT | `/enquiries/:id` | name?, phone?, email?, message? | {updated: true} |
| POST | `/enquiries/:id/assign` | {sellerId} | {assignedSellerId} |
| POST | `/enquiries/:id/status` | {status} | {id, status} |
| DELETE | `/enquiries/:id` | — | {deleted: true} |

#### Dashboard
| GET | `/dashboard/stats` | — | {propertiesPending, propertiesApproved, usersTotal, enquiriesNew, ...} |

#### Catalog (Locations, Property Types, Amenities)
Full CRUD for each — GET list, POST create, PUT update, DELETE (soft disable)

#### Content (Banners, SEO Pages, Testimonials)
Full CRUD for each

#### Users
| GET | `/users` | q?, role?, status? | List with propertyCount, enquiryCount |
| POST | `/users` | fullName, password, role, ... | {id} |
| PUT | `/users/:id` | partial fields | {id} |
| DELETE | `/users/:id` | — | Soft block (status='blocked') |

#### CMS
| GET | `/cms/:section` | — | JSON payload |
| PUT | `/cms/:section` | free-form JSON | Updated payload |

#### Contact Messages
| GET | `/contact-messages` | page, size | PageResponse |
| DELETE | `/contact-messages/:id` | — | {deleted} |
| POST | `/contact-messages/:id/read` | — | {isRead: true} |
| GET | `/contact-messages/unread-count` | — | {count} |

---

## 5. FRONTEND PAGES & FEATURES

### 5.1 Marketing Pages (Public)

| Route | Page | Features |
|-------|------|----------|
| `/` | Homepage | Hero with search (Buy/Rent tabs), featured properties carousel, property type cards, stats counter, trust signals, testimonials, CTA sections |
| `/listings` | Property Listings | Filters (purpose, type, locality, price range, bedrooms, area), sort, pagination, property cards grid |
| `/property/:slug` | Property Detail | Image gallery with lightbox, details grid, EMI calculator, enquiry form, WhatsApp button, map embed, JSON-LD structured data, share/save buttons |
| `/localities` | All Localities | Grid of locality cards with property count |
| `/locality/:slug` | Locality Detail | Description, properties in this locality |
| `/type/:slug` | Property Type | Properties filtered by type |
| `/buy`, `/rent`, `/sell` | Purpose pages | Redirect to listings with purpose filter |
| `/compare` | Compare Properties | Side-by-side comparison of up to 3 properties (stored in localStorage) |
| `/about` | About Us | Static content |
| `/contact` | Contact | Contact form → POST /api/public/contact |
| `/list-your-property` | Sell CTA | Info page linking to seller signup |
| `/privacy`, `/terms` | Legal | CMS-driven content from /api/public/cms/privacy and /terms |
| `/committee` | Committee Directory | SRK Event committee listing (standalone page) |

### 5.2 Auth Pages

| Route | Page | Features |
|-------|------|----------|
| `/login` | Buyer Login | Email/phone + password, link to signup, link to forgot-password |
| `/signup` | Buyer Signup | Role selection (buyer/owner/agent), form fields: fullName, email, phone, password |
| `/forgot-password` | Forgot Password | Enter email/phone, sends reset link |
| `/reset-password` | Reset Password | Token from URL, new password form |
| `/seller/login` | Seller Login | Same form, redirects to seller panel |
| `/admin/login` | Admin Login | Same form, redirects to admin panel |

### 5.3 Account Pages (Buyer — authenticated)

| Route | Page | Features |
|-------|------|----------|
| `/account` | Buyer Dashboard | Saved properties, my enquiries, notifications, profile edit, change password |

### 5.4 Seller Panel (owner/agent — authenticated)

| Route | Page | Features |
|-------|------|----------|
| `/seller` | Seller Dashboard | Stats cards (total, active, pending, rejected listings), recent enquiries |
| `/seller/properties` | My Listings | Table with status badges, edit/delete actions |
| `/seller/properties/new` | Create Property | Full form: title, purpose, type, locality, price, description, bedrooms, bathrooms, area, amenities, images upload |
| `/seller/properties/:id/edit` | Edit Property | Same form pre-filled, resubmit if rejected |
| `/seller/enquiries` | My Enquiries | Enquiries assigned to this seller |
| `/seller/profile` | Profile | Edit name, email, phone, business name, change password |

### 5.5 Admin Panel (admin — authenticated)

| Route | Page | Features |
|-------|------|----------|
| `/admin` | Dashboard | Stats grid: pending/approved/rejected properties, users, enquiries, messages |
| `/admin/properties` | All Properties | Table with filters by status, approve/reject actions |
| `/admin/properties/:id` | Property Detail | Full detail view, approve/reject/feature buttons, edit fields, view enquiries |
| `/admin/enquiries` | All Enquiries | Filterable table, assign to seller, change status, CSV export |
| `/admin/users` | Users | Table with role/status filters, create/edit/block users |
| `/admin/locations` | Localities CRUD | Add/edit/disable localities |
| `/admin/property-types` | Property Types CRUD | Add/edit/disable types |
| `/admin/amenities` | Amenities CRUD | Add/edit/disable amenities |
| `/admin/homepage` | Homepage CMS | Edit hero title, subtitle, CTA text |
| `/admin/marketing` | Banners | CRUD for promotional banners |
| `/admin/seo` | SEO Pages | Edit meta titles, descriptions, OG images per page |
| `/admin/settings` | Site Settings | Site name, tagline, contact info, company details |
| `/admin/contact-messages` | Contact Messages | View/delete messages, mark as read |
| `/admin/reports` | Reports | Basic analytics view |
| `/admin/privacy`, `/admin/terms` | Legal Editor | Rich text editor for privacy/terms content |

### 5.6 Key Frontend Features

1. **Auth State** — React Context with JWT in httpOnly cookie (set via backend proxy). `useAuth()` hook returns `{user, loading}`.

2. **Property Search** — Hero search with tabs (Buy/Rent), locality autocomplete, budget range. Redirects to `/listings?purpose=buy&locality=...`

3. **Listing Filters** — Sidebar/top filters: purpose toggle, property type checkboxes, locality dropdown, price range slider, bedrooms select, area range. All as URL query params.

4. **Compare** — localStorage array of property IDs (max 3). Compare bar at bottom. `/compare` page shows side-by-side table.

5. **Recently Viewed** — localStorage ring buffer of last 10 property slugs. Shown as horizontal strip on listing pages.

6. **EMI Calculator** — Client-side calculator on property detail. Inputs: loan amount, interest rate, tenure. Shows monthly EMI.

7. **Image Gallery + Lightbox** — Grid of property images. Click opens fullscreen lightbox with prev/next navigation.

8. **WhatsApp Integration** — Button on enquiry card. Opens wa.me link with pre-filled message including property title, location, price.

9. **Save Property** — Heart icon toggle. Calls POST/DELETE `/api/account/saved/:propertyId`. Shows saved count on account page.

10. **Notifications** — Bell icon in header with unread count badge. Dropdown shows recent notifications. Mark as read.

11. **Cookie Consent** — Banner at bottom. Stores consent in localStorage. Controls Google Analytics and AdSense loading.

12. **Mobile Navigation** — Bottom tab bar (Browse, Saved, Post, Account) on mobile. Sheet/drawer for hamburger menu.

13. **Animated Elements** — Scroll-triggered fade-in animations, counter animations on stats, cursor glow effects, tilt cards.

---

## 6. AUTH FLOW

```
┌──────────┐    POST /api/auth/login     ┌──────────┐
│  Client   │ ──────────────────────────► │  Server  │
│  (React)  │   {identifier, password}    │ (Express)│
│           │ ◄────────────────────────── │          │
│           │   {accessToken}             │          │
└──────────┘                              └──────────┘
     │                                         │
     │  Store JWT in httpOnly cookie            │  bcrypt.compare()
     │  via Set-Cookie header                   │  jwt.sign({userId, role})
     │                                         │
     │  Every request:                         │
     │  Cookie sent automatically              │  JwtAuthMiddleware:
     │  OR Authorization: Bearer <token>       │  jwt.verify() → req.user
```

**Frontend auth proxy (optional but recommended):**
- `/api/auth/login` route on frontend receives JWT from backend, sets httpOnly cookie, returns user info
- `/api/auth/me` route reads cookie, calls backend `/api/auth/me`
- `/api/auth/logout` route clears cookie

---

## 7. KEY BUSINESS LOGIC

### Property Approval Workflow
```
Seller creates property → approval_status = 'pending'
                        → Admin notified
Admin reviews:
  → Approve: approval_status = 'approved' → visible on public listing
  → Reject: approval_status = 'rejected', rejection_reason set → seller notified
Seller can:
  → Edit and resubmit (POST /resubmit) → status back to 'pending'
```

### Listing Expiry
- Properties get `expires_at = NOW() + 90 days` on creation
- Cron job runs daily: properties where `expires_at < NOW()` and `listing_status = 'active'` → set to `listing_status = 'expired'`
- Seller can renew (POST /renew) → extends expires_at by 90 days

### Enquiry Assignment
- Public user submits enquiry → status = 'NEW'
- Admin assigns to seller → status = 'ASSIGNED', assigned_seller_id set, assigned_at set
- Seller sees assigned enquiries in their panel
- Admin can close → status = 'CLOSED'

### Notifications
- Created server-side on events: new enquiry, property approved/rejected, enquiry assigned
- Polled by frontend via GET /api/account/notifications

### Rate Limiting
- Public enquiry submission: 10 requests per IP per 10 minutes
- Public contact form: 5 requests per IP per 10 minutes

### Bootstrap Admin
- On first run, create default admin user if no admin exists
- Default: admin@rohanreality.in / admin123 (change immediately)

---

## 8. ENVIRONMENT VARIABLES

### Server (.env)
```
# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=rohanreality
DB_USER=root
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your-long-random-secret-key-min-32-chars
JWT_EXPIRY_MINUTES=720

# Server
PORT=8080
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

# File uploads
UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=5

# Mail (optional)
MAIL_ENABLED=false
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=noreply@rohanreality.in
ADMIN_ALERT_EMAIL=admin@rohanreality.in

# Bootstrap
ADMIN_EMAIL=admin@rohanreality.in
ADMIN_PASSWORD=admin123
```

### Client (.env)
```
VITE_API_BASE_URL=http://localhost:8080
VITE_GOOGLE_MAPS_KEY=
VITE_GA_MEASUREMENT_ID=
VITE_ADSENSE_CLIENT=
```

---

## 9. RELATIONSHIPS DIAGRAM

```
users ─┬──< properties ──< property_images
       │         │
       │         ├──< property_amenities >── amenities
       │         │
       │         ├──< enquiries
       │         │
       │         └──< saved_properties
       │
       ├──< enquiries (as buyer / as assigned_seller)
       ├──< notifications
       ├──< saved_properties
       └──< password_reset_tokens

localities ──< properties
property_types ──< properties

banners (standalone)
seo_pages (standalone, natural PK: page_key)
testimonials (standalone)
cms_sections (standalone, natural PK: section)
contact_messages (standalone)
```

---

## 10. IMPLEMENTATION ORDER

### Phase 1 — Foundation
1. Initialize Node.js/Express project with folder structure
2. Configure MySQL + Sequelize connection
3. Create all models with associations
4. Run migrations to create tables
5. Seed bootstrap admin user
6. Setup JWT auth middleware
7. Implement auth routes (signup, login, me, forgot/reset password)

### Phase 2 — Public APIs
8. Property types, localities, amenities GET endpoints
9. Properties listing with filters, sorting, pagination
10. Property detail by slug
11. Featured properties endpoint
12. Public enquiry submission with rate limiting
13. Contact form with rate limiting
14. Banners, testimonials, SEO pages, CMS endpoints

### Phase 3 — Seller Panel
15. Seller property CRUD (create, read, update, delete)
16. Image upload (multer) + image management
17. Property resubmit, renew, status change
18. Seller dashboard stats
19. Seller enquiries list
20. Seller profile management

### Phase 4 — Admin Panel
21. Admin dashboard stats
22. Property approval/rejection workflow
23. Enquiry management + assignment + CSV export
24. User management CRUD
25. Catalog management (locations, types, amenities)
26. Content management (banners, testimonials, SEO)
27. CMS sections (homepage, settings, legal pages)
28. Contact messages management

### Phase 5 — Frontend
29. Setup Vite + React + Tailwind + Router
30. Auth context + login/signup pages
31. Public pages: homepage, listings, property detail
32. Search, filters, sort, pagination
33. Compare, recently viewed, save property
34. EMI calculator, image lightbox, WhatsApp
35. Buyer account page
36. Seller panel pages
37. Admin panel pages
38. Mobile responsive + bottom nav
39. Animations, luxury branding, R logo

### Phase 6 — Polish
40. Listing expiry cron job
41. Notification system
42. SEO: meta tags, robots.txt, sitemap, JSON-LD
43. Cookie consent + analytics
44. Error handling + loading states
45. Testing + deployment

---

## 11. PROMPT TO USE

Copy this entire document and give it as context when asking AI to build each phase. Start with:

> "Build Phase 1 of RohanReality using the REBUILD_BLUEPRINT.md specification. Create the Express server with MySQL/Sequelize, all 16 models with associations, migrations, JWT auth middleware, and auth routes (signup, login, me, forgot-password, reset-password). Follow the exact database schema, enums, and field types from the blueprint."

Then for each subsequent phase:

> "Continue with Phase 2. Implement all public API endpoints as specified in the blueprint section 4.2. Include rate limiting on enquiry and contact endpoints."

And so on for each phase.
