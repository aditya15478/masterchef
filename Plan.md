# ChefOnDemand – Enterprise Grade Full Stack Architecture Prompt

Build a production-grade enterprise-level full stack project for a startup called **ChefOnDemand**.

ChefOnDemand is a two-sided marketplace platform where customers can book professional chefs for home cooking services.

I want a **fresh project from scratch**.

## Tech Stack (STRICT – DO NOT CHANGE)

Frontend:

* Next.js
* TypeScript

Backend:

* Node.js
* Next.js
* TypeScript

Database:

* PostgreSQL (Structured relational database)

Infrastructure:

* Redis for caching and real-time state
* WebSockets / Socket.io for chat and live updates

Do NOT change this stack.

---

# PROJECT STRUCTURE

Create ONLY TWO main folders.

```text
project-root/

frontend/
backend/
```

Do NOT create multiple applications for different roles.

Forbidden structure:

```text
/admin
/chef
/user
/admin-app
/chef-app
/user-app
```

There must be:

* One frontend application
* One backend application
* One centralized database

Follow enterprise architecture principles.

---

# AUTHENTICATION SYSTEM

Implement centralized authentication.

Requirements:

* JWT Authentication
* Refresh Token mechanism
* Secure HTTP-only cookies
* Phone OTP verification support
* Email verification support
* Session management
* Logout from all devices
* Password reset flow
* bcrypt password hashing

Authentication must be centralized.

No separate authentication logic for different roles.

---

# AUTHORIZATION SYSTEM (IMPORTANT)

Implement enterprise-level **RBAC (Role Based Access Control)**.

RBAC must be implemented **inside backend and database**.

DO NOT create separate applications based on role.

Store role inside database.

Example roles:

```text
ADMIN
CHEF
USER
```

Example users table:

```sql
users
-----

id
name
email
phone
password_hash
role
is_verified
created_at
updated_at
```

Role determines API access permissions.

Authorization must happen using middleware.

Example:

```ts
requireRole(["ADMIN"])
requireRole(["CHEF"])
requireRole(["USER"])
```

JWT payload:

```json
{
  "userId": "123",
  "role": "CHEF"
}
```

---

# IMPORTANT FRONTEND RULE

There must be ONE frontend.

Do NOT create separate frontend pages for each role.

Example:

```text
frontend/

login
signup
dashboard
profile
bookings
requests
chat
payments
settings
```

DO NOT make:

```text
admin-dashboard/
chef-dashboard/
user-dashboard/
```

No separate role-based page structure.

Frontend should remain common.

Frontend only sends requests.

Authorization is controlled by backend.

Example:

Frontend calls:

GET /api/bookings

Backend checks role and returns only authorized data.

Frontend should NOT implement business logic for role permissions.

Backend handles authorization.

---

# BACKEND ARCHITECTURE

Use enterprise-grade architecture.

Required structure:

```text
backend/

src/

config/
controllers/
services/
repositories/
routes/
middleware/
validators/
types/
interfaces/
database/
prisma/
utils/
events/
websocket/
cron/
jobs/
constants/
logs/
tests/
```

Architecture pattern:

```text
Controller → Service → Repository → Database
```

Separate business logic properly.

Do not write large monolithic files.

Follow clean architecture principles.

---

# DATABASE DESIGN

Use PostgreSQL.

Use proper normalization.

Suggested tables:

## USERS

```sql
id
name
email
phone
password_hash
role
profile_image
created_at
updated_at
```

---

## CHEF_PROFILES

```sql
id
user_id
experience_years
specialties
documents
health_certificate
availability_status
rating
reviews_count
created_at
updated_at
```

---

## USER_ADDRESSES

```sql
id
user_id
latitude
longitude
address
city
state
country
```

---

## REQUESTS

```sql
id
user_id
dish_name
cuisine
people_count
date
time
budget
ingredients_list
status
created_at
```

---

## BOOKINGS

```sql
id
request_id
user_id
chef_id
booking_status
agreed_price
completion_time
created_at
```

---

## PAYMENTS

```sql
id
booking_id
amount
platform_fee
chef_amount
payment_status
payment_method
transaction_id
created_at
```

---

## REVIEWS

```sql
id
booking_id
reviewer_id
reviewed_user_id
rating
comment
created_at
```

---

## CHAT_MESSAGES

```sql
id
booking_id
sender_id
receiver_id
message
seen
created_at
```

---

## NOTIFICATIONS

```sql
id
user_id
type
message
is_read
created_at
```

---

# API DESIGN

Use REST API.

Versioning required.

Example:

```text
/api/v1/auth
/api/v1/users
/api/v1/bookings
/api/v1/payments
/api/v1/requests
/api/v1/reviews
/api/v1/chat
/api/v1/notifications
```

---

# BUSINESS LOGIC

USER can:

* Create cooking request
* Search chefs
* Book chef
* Make payment
* Chat with chef
* Review chef

CHEF can:

* Accept booking requests
* Reject booking requests
* Manage availability
* View earnings
* Complete service
* Chat with customer

ADMIN can:

* Verify chef documents
* Suspend users
* Manage disputes
* View analytics
* Approve chefs
* Monitor transactions

All permission validation must happen in backend.

Frontend should not decide permissions.

---

# REAL TIME FEATURES

Implement:

* WebSocket / Socket.io

For:

* Chat system
* Booking status updates
* Chef request notifications
* Live service status changes

Use Redis pub/sub if needed.

---

# PAYMENT SYSTEM

Integrate:

* Razorpay
* Stripe

Flow:

```text
User creates booking
↓

Payment initiated

↓

Amount locked

↓

Chef completes service

↓

Platform deducts commission (15%)

↓

Remaining amount released to chef
```

Store payment logs.

Store transaction history.

Maintain audit trail.

---

# SECURITY REQUIREMENTS

Enterprise-grade security required.

Implement:

* JWT access + refresh tokens
* bcrypt password hashing
* SQL injection prevention
* ORM usage
* Helmet security headers
* CORS protection
* CSRF protection
* API rate limiting
* Input validation
* Request sanitization
* Audit logs
* Session management
* Secure cookies
* HTTPS support
* Environment variable protection
* Role-based middleware
* Route guards

---

# PERFORMANCE REQUIREMENTS

Implement:

* Redis caching
* Database indexing
* Query optimization
* Pagination everywhere
* Lazy loading
* CDN support
* Image optimization
* API response compression

---

# DEVOPS / DEPLOYMENT

Frontend:

* Vercel

Backend:

* AWS EC2 / Railway

Database:

* PostgreSQL

Storage:

* AWS S3

Caching:

* Redis

Monitoring:

* Winston logging
* Error tracking
* Centralized logs

---

# CODE QUALITY REQUIREMENTS

Strict TypeScript everywhere.

Implement:

* ESLint
* Prettier
* Husky pre-commit hooks
* Unit testing
* Integration testing
* Environment validation
* Reusable components
* Reusable services
* No duplicate code

---

# FINAL REQUIREMENT

Build this as a **startup-grade enterprise production architecture**.

Priorities:

* Scalability
* Security
* Maintainability
* Clean architecture
* Modular code
* Production readiness

Important:

Do NOT simplify architecture.

Do NOT create multiple applications for roles.

Do NOT create separate frontend/backend for admin, chef, or user.

Use centralized backend authorization using RBAC stored in database.

One frontend.

One backend.

Enterprise-grade architecture only.
