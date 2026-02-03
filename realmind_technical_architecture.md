# RealMind.in - Technical Architecture & Feature Specification

## Executive Summary

RealMind.in is a comprehensive digital wellness platform designed to help users overcome digital addiction through community support, meaningful content, and real-world connections. This document outlines the complete technical architecture, database design, API structure, and implementation roadmap.

---

## 1. Technology Stack Recommendation

### 1.1 Frontend Framework: Next.js 14 (App Router)

**Justification:**
- **Server-Side Rendering (SSR)** for SEO optimization and faster initial page loads - critical for content-heavy sections like recovery stories and articles
- **Static Site Generation (SSG)** for landing pages and marketing content
- **Built-in API routes** for serverless functions, reducing backend complexity
- **Image optimization** with automatic WebP conversion and lazy loading
- **TypeScript-first** development for type safety across the stack
- **Vercel deployment** for optimal performance in India with edge locations
- **Progressive Web App (PWA)** capabilities for mobile-like experience without app store dependency

**Supporting Libraries:**
- Tailwind CSS for utility-first styling
- shadcn/ui for accessible component library
- React Query (TanStack Query) for server state management
- Zustand for client state management
- Framer Motion for animations
- React Hook Form + Zod for form handling

### 1.2 Backend Framework: Node.js with Express + TypeScript

**Justification:**
- **JavaScript/TypeScript ecosystem** consistency with frontend
- **High concurrency** with event-driven architecture for real-time features
- **Rich npm ecosystem** for third-party integrations
- **Scalable microservices** architecture support
- **Strong community** and extensive documentation
- **Cost-effective** hosting on AWS/DigitalOcean

**Alternative Considered:** NestJS for enterprise-grade structure, but Express provides flexibility for MVP phase with easier onboarding.

### 1.3 Database: PostgreSQL (Primary) + Redis (Cache/Sessions)

**Justification:**
- **Relational data** with complex relationships (users, stories, books, friendships)
- **ACID compliance** for transactions (book marketplace payments)
- **JSON support** for flexible schema evolution (user preferences, metadata)
- **Full-text search** capabilities for content discovery
- **PostGIS extension** for location-based book searches
- **Redis** for session storage, real-time counters, and caching hot content

### 1.4 Authentication: NextAuth.js + JWT

**Implementation:**
- **NextAuth.js** for seamless Next.js integration
- **JWT tokens** with refresh token rotation
- **Social providers:** Google, Facebook, Apple (for iOS users)
- **Email/password** with bcrypt hashing
- **Two-factor authentication** (optional for premium users)
- **Magic links** for passwordless login option

### 1.5 File Storage: AWS S3 + CloudFront CDN

**Configuration:**
- **S3 buckets** organized by content type (avatars, story-images, art-submissions, book-covers)
- **CloudFront** for global CDN with India edge locations (Mumbai, Chennai, Delhi)
- **Presigned URLs** for secure direct uploads
- **Image optimization** pipeline with Sharp (thumbnail generation)
- **Video storage** for art submissions (compressed to max 50MB)

### 1.6 Real-Time Features: Socket.io

**Use Cases:**
- Direct messaging between users
- Real-time notifications (friend requests, story comments, book availability)
- Live activity feed updates
- Community challenge leaderboards
- Admin moderation dashboard

### 1.7 Payment Gateway: Razorpay

**Justification for Indian Market:**
- **UPI integration** (most popular in India)
- **Paytm, PhonePe, Google Pay** support
- **Credit/Debit cards** with EMI options
- **Net banking** for 50+ Indian banks
- **RazorpayX** for vendor payouts (book sellers)

### 1.8 Hosting Infrastructure

**Frontend:**
- **Vercel Pro** for production deployment
- **Edge caching** in Mumbai, Singapore
- **Automatic previews** for pull requests

**Backend:**
- **AWS ECS Fargate** for containerized API servers
- **Auto-scaling** based on CPU/memory metrics
- **Application Load Balancer** for traffic distribution
- **RDS PostgreSQL** with Multi-AZ deployment
- **ElastiCache Redis** for session/cache layer

**Monitoring:**
- **Datadog/New Relic** for APM
- **Sentry** for error tracking
- **AWS CloudWatch** for infrastructure monitoring

---

## 2. Database Schema Design

### 2.1 Core Tables

#### Users Table
```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255), -- Nullable for social auth
    full_name VARCHAR(100) NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    bio TEXT,
    avatar_url VARCHAR(500),
    phone VARCHAR(20),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    date_of_birth DATE,
    gender VARCHAR(20),
    preferred_language VARCHAR(10) DEFAULT 'en',
    is_email_verified BOOLEAN DEFAULT FALSE,
    is_phone_verified BOOLEAN DEFAULT FALSE,
    is_premium BOOLEAN DEFAULT FALSE,
    premium_expires_at TIMESTAMP,
    privacy_level VARCHAR(20) DEFAULT 'public', -- public, friends, private
    notification_preferences JSONB DEFAULT '{}',
    onboarding_completed BOOLEAN DEFAULT FALSE,
    last_active_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP -- Soft delete
);

CREATE INDEX idx_users_city ON users(city);
CREATE INDEX idx_users_location ON users USING GIST (point(longitude, latitude));
CREATE INDEX idx_users_premium ON users(is_premium) WHERE is_premium = TRUE;
```

#### User Social Auth Table
```sql
CREATE TABLE user_social_auth (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL, -- google, facebook, apple
    provider_user_id VARCHAR(255) NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(provider, provider_user_id)
);
```

#### Friendships Table
```sql
CREATE TABLE friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID REFERENCES users(id) ON DELETE CASCADE,
    addressee_id UUID REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending', -- pending, accepted, rejected, blocked
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(requester_id, addressee_id)
);

CREATE INDEX idx_friendships_requester ON friendships(requester_id);
CREATE INDEX idx_friendships_addressee ON friendships(addressee_id);
CREATE INDEX idx_friendships_status ON friendships(status);
```

### 2.2 Recovery Stories

#### Stories Table
```sql
CREATE TABLE stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    excerpt VARCHAR(500),
    addiction_type VARCHAR(50) NOT NULL, -- social_media, gaming, streaming, scrolling, general
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected, featured
    is_anonymous BOOLEAN DEFAULT FALSE,
    featured_at TIMESTAMP,
    featured_until TIMESTAMP,
    view_count INTEGER DEFAULT 0,
    upvote_count INTEGER DEFAULT 0,
    comment_count INTEGER DEFAULT 0,
    rejection_reason TEXT,
    moderated_by UUID REFERENCES users(id),
    moderated_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_stories_author ON stories(author_id);
CREATE INDEX idx_stories_addiction_type ON stories(addiction_type);
CREATE INDEX idx_stories_status ON stories(status);
CREATE INDEX idx_stories_featured ON stories(featured_at) WHERE featured_at IS NOT NULL;
CREATE INDEX idx_stories_created ON stories(created_at DESC);
```

#### Story Tags Table
```sql
CREATE TABLE story_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    usage_count INTEGER DEFAULT 0
);

CREATE TABLE story_tag_mappings (
    story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
    tag_id UUID REFERENCES story_tags(id) ON DELETE CASCADE,
    PRIMARY KEY (story_id, tag_id)
);
```

#### Story Reactions Table
```sql
CREATE TABLE story_reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    reaction_type VARCHAR(20) NOT NULL, -- upvote, empathy, inspiring, helpful
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(story_id, user_id, reaction_type)
);

CREATE INDEX idx_story_reactions_story ON story_reactions(story_id);
CREATE INDEX idx_story_reactions_user ON story_reactions(user_id);
```

#### Story Comments Table
```sql
CREATE TABLE story_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES story_comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE INDEX idx_story_comments_story ON story_comments(story_id);
CREATE INDEX idx_story_comments_parent ON story_comments(parent_id) WHERE parent_id IS NOT NULL;
```

### 2.3 Tips & Strategies Hub

#### Tips Table
```sql
CREATE TABLE tips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL, -- daily_tip, detox_guide, expert_advice, challenge
    difficulty_level VARCHAR(20), -- beginner, intermediate, advanced
    estimated_duration INTEGER, -- in minutes
    author_type VARCHAR(20) DEFAULT 'community', -- community, expert, admin
    author_id UUID REFERENCES users(id),
    expert_credentials TEXT,
    is_featured BOOLEAN DEFAULT FALSE,
    view_count INTEGER DEFAULT 0,
    save_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tips_category ON tips(category);
CREATE INDEX idx_tips_featured ON tips(is_featured) WHERE is_featured = TRUE;
```

#### Challenges Table
```sql
CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- weekend_detox, 30_day, festival_based
    duration_days INTEGER NOT NULL,
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    participant_count INTEGER DEFAULT 0,
    completion_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE challenge_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    progress_percent INTEGER DEFAULT 0,
    accountability_partner_id UUID REFERENCES users(id),
    UNIQUE(challenge_id, user_id)
);
```

### 2.4 Book Recommendations & Marketplace

#### Books Table
```sql
CREATE TABLE books (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    isbn VARCHAR(20) UNIQUE,
    title VARCHAR(300) NOT NULL,
    subtitle VARCHAR(300),
    author VARCHAR(200) NOT NULL,
    description TEXT,
    cover_image_url VARCHAR(500),
    publisher VARCHAR(200),
    publication_year INTEGER,
    page_count INTEGER,
    language VARCHAR(50) DEFAULT 'English',
    category VARCHAR(100), -- self_improvement, mindfulness, fiction, indian_authors
    tags TEXT[],
    average_rating DECIMAL(2,1) DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    is_featured BOOLEAN DEFAULT FALSE,
    featured_week_start DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_books_category ON books(category);
CREATE INDEX idx_books_author ON books(author);
CREATE INDEX idx_books_featured ON books(featured_week_start) WHERE featured_week_start IS NOT NULL;
```

#### Book Reviews Table
```sql
CREATE TABLE book_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    book_id UUID REFERENCES books(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    is_recommended BOOLEAN,
    helpful_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(book_id, user_id)
);

CREATE INDEX idx_book_reviews_book ON book_reviews(book_id);
CREATE INDEX idx_book_reviews_user ON book_reviews(user_id);
```

#### Book Listings Table (Marketplace)
```sql
CREATE TABLE book_listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID REFERENCES users(id) ON DELETE CASCADE,
    book_id UUID REFERENCES books(id),
    -- For user-added books not in our database
    custom_title VARCHAR(300),
    custom_author VARCHAR(200),
    custom_description TEXT,
    custom_cover_url VARCHAR(500),
    
    listing_type VARCHAR(20) NOT NULL, -- sell, exchange, donate
    condition VARCHAR(20) NOT NULL, -- new, like_new, good, acceptable
    condition_notes TEXT,
    price DECIMAL(10, 2), -- NULL for exchange/donate
    currency VARCHAR(3) DEFAULT 'INR',
    
    city VARCHAR(100) NOT NULL,
    locality VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    
    status VARCHAR(20) DEFAULT 'available', -- available, reserved, sold, withdrawn
    view_count INTEGER DEFAULT 0,
    inquiry_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP -- Auto-expire listings after 30 days
);

CREATE INDEX idx_book_listings_seller ON book_listings(seller_id);
CREATE INDEX idx_book_listings_book ON book_listings(book_id);
CREATE INDEX idx_book_listings_city ON book_listings(city);
CREATE INDEX idx_book_listings_location ON book_listings USING GIST (point(longitude, latitude));
CREATE INDEX idx_book_listings_status ON book_listings(status);
CREATE INDEX idx_book_listings_type ON book_listings(listing_type);
```

#### Book Wishlist Table
```sql
CREATE TABLE book_wishlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    book_id UUID REFERENCES books(id) ON DELETE CASCADE,
    city_preference VARCHAR(100),
    max_price DECIMAL(10, 2),
    is_notified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, book_id)
);
```

#### Book Transactions Table
```sql
CREATE TABLE book_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id UUID REFERENCES book_listings(id),
    buyer_id UUID REFERENCES users(id),
    seller_id UUID REFERENCES users(id),
    
    transaction_type VARCHAR(20) NOT NULL, -- purchase, exchange, donation
    amount DECIMAL(10, 2),
    platform_fee DECIMAL(10, 2) DEFAULT 0,
    
    status VARCHAR(20) DEFAULT 'pending', -- pending, confirmed, completed, cancelled, disputed
    
    meetup_location VARCHAR(300),
    meetup_latitude DECIMAL(10, 8),
    meetup_longitude DECIMAL(11, 8),
    meetup_scheduled_at TIMESTAMP,
    
    buyer_rating INTEGER,
    buyer_review TEXT,
    seller_rating INTEGER,
    seller_review TEXT,
    
    razorpay_order_id VARCHAR(100),
    razorpay_payment_id VARCHAR(100),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

CREATE INDEX idx_book_transactions_buyer ON book_transactions(buyer_id);
CREATE INDEX idx_book_transactions_seller ON book_transactions(seller_id);
CREATE INDEX idx_book_transactions_status ON book_transactions(status);
```

### 2.5 Art Showcase

#### Art Submissions Table
```sql
CREATE TABLE art_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artist_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    title VARCHAR(200) NOT NULL,
    description TEXT,
    
    art_type VARCHAR(50) NOT NULL, -- music, dance, writing, visual_art, photography
    category VARCHAR(50) NOT NULL, -- inspiring, thought_provoking, joyful, healing
    
    -- Media storage
    media_url VARCHAR(500) NOT NULL,
    thumbnail_url VARCHAR(500),
    media_type VARCHAR(20) NOT NULL, -- image, video, audio
    
    -- For written content
    written_content TEXT,
    word_count INTEGER,
    
    -- Duration for audio/video (in seconds)
    duration INTEGER,
    
    status VARCHAR(20) DEFAULT 'pending_review', -- pending_review, approved, rejected, featured
    moderation_notes TEXT,
    moderated_by UUID REFERENCES users(id),
    moderated_at TIMESTAMP,
    
    is_featured BOOLEAN DEFAULT FALSE,
    featured_month DATE,
    
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    comment_count INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_art_submissions_artist ON art_submissions(artist_id);
CREATE INDEX idx_art_submissions_type ON art_submissions(art_type);
CREATE INDEX idx_art_submissions_category ON art_submissions(category);
CREATE INDEX idx_art_submissions_status ON art_submissions(status);
CREATE INDEX idx_art_submissions_featured ON art_submissions(featured_month) WHERE featured_month IS NOT NULL;
```

#### Art Comments Table
```sql
CREATE TABLE art_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    art_id UUID REFERENCES art_submissions(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_constructive BOOLEAN DEFAULT TRUE, -- Flag for moderation
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE INDEX idx_art_comments_art ON art_comments(art_id);
```

#### Artist Collaborations Table
```sql
CREATE TABLE artist_collaborations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID REFERENCES users(id) ON DELETE CASCADE,
    collaborator_id UUID REFERENCES users(id) ON DELETE CASCADE,
    project_idea TEXT,
    status VARCHAR(20) DEFAULT 'pending', -- pending, accepted, declined, completed
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2.6 Goal Tracking & Analytics

#### User Goals Table
```sql
CREATE TABLE user_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    goal_type VARCHAR(50) NOT NULL, -- screen_time, reading, connections, creativity
    title VARCHAR(200) NOT NULL,
    description TEXT,
    
    target_value DECIMAL(10, 2), -- e.g., 120 minutes screen time
    current_value DECIMAL(10, 2),
    unit VARCHAR(20), -- minutes, hours, books, posts
    
    frequency VARCHAR(20), -- daily, weekly, monthly
    start_date DATE NOT NULL,
    end_date DATE,
    
    is_active BOOLEAN DEFAULT TRUE,
    is_completed BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_goals_user ON user_goals(user_id);
CREATE INDEX idx_user_goals_active ON user_goals(is_active) WHERE is_active = TRUE;
```

#### Daily Progress Table
```sql
CREATE TABLE daily_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    
    -- Screen time (manual input or API integration)
    screen_time_minutes INTEGER,
    screen_time_goal INTEGER,
    
    -- Reading progress
    books_read_today INTEGER DEFAULT 0,
    pages_read INTEGER DEFAULT 0,
    reading_minutes INTEGER DEFAULT 0,
    
    -- Connections
    new_connections INTEGER DEFAULT 0,
    meetups_attended INTEGER DEFAULT 0,
    
    -- Creativity
    art_submissions INTEGER DEFAULT 0,
    
    -- Overall score (calculated)
    daily_score INTEGER,
    
    journal_entry TEXT,
    mood VARCHAR(20), -- great, good, neutral, low, bad
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, date)
);

CREATE INDEX idx_daily_progress_user ON daily_progress(user_id);
CREATE INDEX idx_daily_progress_date ON daily_progress(date);
```

#### User Badges Table
```sql
CREATE TABLE badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    icon_url VARCHAR(500),
    category VARCHAR(50), -- milestone, streak, community, creativity
    requirement_type VARCHAR(50), -- days_clean, books_read, connections, submissions
    requirement_value INTEGER,
    rarity VARCHAR(20) DEFAULT 'common' -- common, rare, epic, legendary
);

CREATE TABLE user_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    badge_id UUID REFERENCES badges(id) ON DELETE CASCADE,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_showcased BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, badge_id)
);
```

#### Reading Streaks Table
```sql
CREATE TABLE reading_streaks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_read_date DATE,
    total_books_read INTEGER DEFAULT 0,
    total_pages_read INTEGER DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2.7 Messaging System

#### Conversations Table
```sql
CREATE TABLE conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE conversation_participants (
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_read_at TIMESTAMP,
    is_muted BOOLEAN DEFAULT FALSE,
    PRIMARY KEY (conversation_id, user_id)
);
```

#### Messages Table
```sql
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text', -- text, image, book_share, location
    media_url VARCHAR(500),
    
    -- For book sharing in messages
    shared_listing_id UUID REFERENCES book_listings(id),
    
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_created ON messages(created_at);
```

### 2.8 Notifications

#### Notifications Table
```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    
    type VARCHAR(50) NOT NULL, -- friend_request, story_comment, book_inquiry, art_like, goal_milestone
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    
    -- Deep linking
    action_url VARCHAR(500),
    entity_type VARCHAR(50), -- story, book_listing, art_submission, user
    entity_id UUID,
    
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;
```

### 2.9 Content Moderation

#### Moderation Queue Table
```sql
CREATE TABLE moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type VARCHAR(50) NOT NULL, -- story, art, comment, book_listing
    content_id UUID NOT NULL,
    reporter_id UUID REFERENCES users(id),
    
    reason VARCHAR(100) NOT NULL,
    details TEXT,
    
    ai_flagged BOOLEAN DEFAULT FALSE,
    ai_confidence DECIMAL(3, 2),
    ai_reasons JSONB,
    
    status VARCHAR(20) DEFAULT 'pending', -- pending, reviewed, resolved, escalated
    reviewed_by UUID REFERENCES users(id),
    review_notes TEXT,
    action_taken VARCHAR(50), -- approved, removed, warning, banned
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP
);

CREATE INDEX idx_moderation_status ON moderation_queue(status);
CREATE INDEX idx_moderation_type ON moderation_queue(content_type);
```

#### User Violations Table
```sql
CREATE TABLE user_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    violation_type VARCHAR(100) NOT NULL,
    description TEXT,
    content_type VARCHAR(50),
    content_id UUID,
    
    strike_count INTEGER DEFAULT 1,
    action_taken VARCHAR(50), -- warning, temporary_ban, permanent_ban
    ban_duration_hours INTEGER,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP
);

CREATE INDEX idx_user_violations_user ON user_violations(user_id);
```

---

## 3. API Endpoint Design

### 3.1 Authentication Endpoints

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/verify-email
POST   /api/v1/auth/resend-verification
GET    /api/v1/auth/oauth/:provider
GET    /api/v1/auth/oauth/:provider/callback
```

### 3.2 User Management Endpoints

```
GET    /api/v1/users/me
PUT    /api/v1/users/me
DELETE /api/v1/users/me
GET    /api/v1/users/me/stats
PUT    /api/v1/users/me/preferences
PUT    /api/v1/users/me/privacy

GET    /api/v1/users/:id/profile
GET    /api/v1/users/:id/activity
GET    /api/v1/users/:id/badges

POST   /api/v1/users/:id/friend-request
PUT    /api/v1/friend-requests/:id/accept
PUT    /api/v1/friend-requests/:id/reject
DELETE /api/v1/friends/:id
GET    /api/v1/friends
GET    /api/v1/friends/suggestions
```

### 3.3 Recovery Stories Endpoints

```
GET    /api/v1/stories
POST   /api/v1/stories
GET    /api/v1/stories/:id
PUT    /api/v1/stories/:id
DELETE /api/v1/stories/:id

GET    /api/v1/stories/featured
GET    /api/v1/stories/trending
GET    /api/v1/stories/tags
GET    /api/v1/stories/filter

POST   /api/v1/stories/:id/upvote
DELETE /api/v1/stories/:id/upvote
POST   /api/v1/stories/:id/reactions
GET    /api/v1/stories/:id/comments
POST   /api/v1/stories/:id/comments
DELETE /api/v1/stories/comments/:id
```

### 3.4 Tips & Strategies Endpoints

```
GET    /api/v1/tips
GET    /api/v1/tips/daily
GET    /api/v1/tips/:id
GET    /api/v1/tips/categories

GET    /api/v1/challenges
GET    /api/v1/challenges/:id
POST   /api/v1/challenges/:id/join
PUT    /api/v1/challenges/:id/progress
GET    /api/v1/challenges/:id/leaderboard
```

### 3.5 Book Recommendations Endpoints

```
GET    /api/v1/books
GET    /api/v1/books/:id
GET    /api/v1/books/search
GET    /api/v1/books/categories
GET    /api/v1/books/featured

GET    /api/v1/books/:id/reviews
POST   /api/v1/books/:id/reviews
PUT    /api/v1/books/reviews/:id
DELETE /api/v1/books/reviews/:id

GET    /api/v1/books/:id/discussions
POST   /api/v1/books/:id/discussions
```

### 3.6 Book Marketplace Endpoints

```
GET    /api/v1/marketplace/listings
POST   /api/v1/marketplace/listings
GET    /api/v1/marketplace/listings/:id
PUT    /api/v1/marketplace/listings/:id
DELETE /api/v1/marketplace/listings/:id

GET    /api/v1/marketplace/nearby
GET    /api/v1/marketplace/search
GET    /api/v1/marketplace/filters

POST   /api/v1/marketplace/listings/:id/inquire
POST   /api/v1/marketplace/transactions
GET    /api/v1/marketplace/transactions/:id
PUT    /api/v1/marketplace/transactions/:id/confirm
PUT    /api/v1/marketplace/transactions/:id/complete

GET    /api/v1/marketplace/wishlist
POST   /api/v1/marketplace/wishlist
DELETE /api/v1/marketplace/wishlist/:id

GET    /api/v1/marketplace/meetup-locations
```

### 3.7 Art Showcase Endpoints

```
GET    /api/v1/art
POST   /api/v1/art
GET    /api/v1/art/:id
PUT    /api/v1/art/:id
DELETE /api/v1/art/:id

GET    /api/v1/art/featured
GET    /api/v1/art/categories
GET    /api/v1/art/types

POST   /api/v1/art/:id/like
DELETE /api/v1/art/:id/like
GET    /api/v1/art/:id/comments
POST   /api/v1/art/:id/comments

GET    /api/v1/art/featured-artists
POST   /api/v1/art/collaborations
```

### 3.8 Goal Tracking Endpoints

```
GET    /api/v1/goals
POST   /api/v1/goals
GET    /api/v1/goals/:id
PUT    /api/v1/goals/:id
DELETE /api/v1/goals/:id

GET    /api/v1/progress/daily
POST   /api/v1/progress/daily
GET    /api/v1/progress/weekly
GET    /api/v1/progress/monthly
GET    /api/v1/progress/streaks

GET    /api/v1/badges
GET    /api/v1/badges/available
POST   /api/v1/badges/:id/showcase

GET    /api/v1/dashboard
GET    /api/v1/dashboard/stats
GET    /api/v1/dashboard/activity-feed
```

### 3.9 Messaging Endpoints

```
GET    /api/v1/conversations
POST   /api/v1/conversations
GET    /api/v1/conversations/:id
DELETE /api/v1/conversations/:id

GET    /api/v1/conversations/:id/messages
POST   /api/v1/conversations/:id/messages
PUT    /api/v1/messages/:id
DELETE /api/v1/messages/:id

PUT    /api/v1/conversations/:id/read
```

### 3.10 Notification Endpoints

```
GET    /api/v1/notifications
PUT    /api/v1/notifications/:id/read
PUT    /api/v1/notifications/read-all
DELETE /api/v1/notifications/:id

GET    /api/v1/notifications/preferences
PUT    /api/v1/notifications/preferences
```

### 3.11 Admin/Moderation Endpoints

```
GET    /api/v1/admin/moderation-queue
PUT    /api/v1/admin/moderation-queue/:id
GET    /api/v1/admin/reports
GET    /api/v1/admin/users
PUT    /api/v1/admin/users/:id/status
GET    /api/v1/admin/stats
```

---

## 4. Wireframe Descriptions

### 4.1 Landing Page

**Layout Structure:**

```
┌─────────────────────────────────────────────────────────────────┐
│  NAVBAR: Logo | Stories | Tips | Books | Art | [Login] [Join]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  HERO SECTION (Full viewport height)                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Rotating world-class artwork background                │   │
│  │  with subtle parallax effect                            │   │
│  │                                                         │   │
│  │  "Reclaim Your Mind"                                    │   │
│  │  "Break free from digital addiction and rediscover      │   │
│  │   meaningful connections"                               │   │
│  │                                                         │   │
│  │  [Join the Movement] [Read Recovery Stories]            │   │
│  │                                                         │   │
│  │  "1,247 people reclaiming their minds today"            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│  FEATURED ARTWORK STRIP                                        │
│  [Art 1] [Art 2] [Art 3] [Art 4] [Art 5]  → Scrollable         │
├─────────────────────────────────────────────────────────────────┤
│  HOW IT WORKS (3-column grid)                                  │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │   Share     │ │  Connect    │ │   Create    │              │
│  │   Icon      │ │   Icon      │ │   Icon      │              │
│  │             │ │             │ │             │              │
│  │ Read stories│ │ Exchange    │ │ Showcase    │              │
│  │ of recovery │ │ books with  │ │ your art    │              │
│  │             │ │ neighbors   │ │             │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
├─────────────────────────────────────────────────────────────────┤
│  STATS BAR                                                     │
│  [12,456 Books Exchanged] [3,892 Stories] [2.4M Hours Reclaimed]│
├─────────────────────────────────────────────────────────────────┤
│  FEATURED STORY OF THE WEEK                                    │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  [Author Avatar] "How I overcame my social media        │   │
│  │   addiction in 90 days" - Featured Story                │   │
│  │  [Read Full Story →]                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│  TESTIMONIAL CAROUSEL                                          │
│  "RealMind helped me reconnect with books I loved..."          │
│  ← [Avatar] Name, City →                                       │
├─────────────────────────────────────────────────────────────────┤
│  UPCOMING CHALLENGES                                           │
│  [30-Day Digital Detox] [Weekend Unplug] [Diwali Disconnect]   │
├─────────────────────────────────────────────────────────────────┤
│  NEWSLETTER SIGNUP                                             │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Get weekly tips for digital wellness                   │   │
│  │  [Email Input] [Subscribe]                              │   │
│  └─────────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────────┤
│  FOOTER                                                        │
│  About | Privacy | Terms | Contact | Social Links              │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 User Dashboard

```
┌─────────────────────────────────────────────────────────────────┐
│  NAVBAR (Logged in): Logo | ... | [Notifications] [Avatar ▼]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────┐ ┌───────────────────────────────┐ │
│  │  WELCOME BACK, NAME!    │ │  TODAY'S GOALS                │ │
│  │                         │ │  ☐ Screen time: 2/3 hrs ✓     │ │
│  │  [Streak: 12 days 🔥]   │ │  ☐ Read 30 pages              │ │
│  │  [5 Badges] [Level 3]   │ │  ☐ Journal entry              │ │
│  │                         │ │                               │ │
│  │  [View Full Profile]    │ │  [Update Progress]            │ │
│  └─────────────────────────┘ └───────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  WEEKLY PROGRESS CHART                                    │ │
│  │  [Bar/Line chart showing screen time, reading, connections]│ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌─────────────────────────┐ ┌───────────────────────────────┐ │
│  │  ACTIVITY FEED          │ │  QUICK ACTIONS                │ │
│  │  ─────────────────────  │ │  ─────────────────────────    │ │
│  │  • Friend posted story  │ │  [+ Share Your Story]         │ │
│  │  • New book in your area│ │  [+ List a Book]              │ │
│  │  • Challenge reminder   │ │  [+ Submit Art]               │ │
│  │  • Art comment reply    │ │  [+ Set New Goal]             │ │
│  │  • Goal milestone!      │ │                               │ │
│  │                         │ │  UPCOMING MEETUPS             │ │
│  │  [View All Activity]    │ │  • Book exchange - Sat 3pm    │ │
│  └─────────────────────────┘ │  • Reading club - Sun 11am    │ │
│                              │                               │ │
│                              │  RECOMMENDED FOR YOU          │ │
│                              │  • Book: "Digital Minimalism" │ │
│                              │  • Tip: "The 20-20-20 Rule"   │ │
│                              │  • Challenge: Weekend Unplug  │ │
│                              └───────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  YOUR ACHIEVEMENTS                                        │ │
│  │  [Badge 1] [Badge 2] [Badge 3] [Badge 4] [+ View All]     │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### 4.3 Recovery Stories Page

```
┌─────────────────────────────────────────────────────────────────┐
│  NAVBAR                                                        │
├─────────────────────────────────────────────────────────────────┤
│  PAGE HEADER: Recovery Stories                                 │
│  "Real people, real journeys, real change"                     │
│  [Share Your Story]                                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐ ┌──────────────────────────────────────────┐ │
│  │              │ │                                          │ │
│  │  FILTERS     │ │  FEATURED STORY (Full-width card)        │ │
│  │  ─────────   │ │  ┌────────────────────────────────────┐  │ │
│  │  Addiction:  │ │  │ [Large Image]                      │  │ │
│  │  ☑ Social    │ │  │                                    │  │ │
│  │  ☐ Gaming    │ │  │ "Featured: Finding Peace Beyond    │  │ │
│  │  ☐ Streaming │ │  │  the Scroll"                       │  │ │
│  │  ☐ General   │ │  │ By Anonymous • 2.4k upvotes        │  │ │
│  │              │ │  │                                    │  │ │
│  │  Tags:       │ │  │ [Read Full Story]                  │  │ │
│  │  ☑ Anxiety   │ │  └────────────────────────────────────┘  │ │
│  │  ☐ Sleep     │ │                                          │ │
│  │  ☐ Product.  │ │  STORY GRID                              │ │
│  │              │ │  ┌──────────┐ ┌──────────┐ ┌──────────┐  │ │
│  │  Sort by:    │ │  │ Story 1  │ │ Story 2  │ │ Story 3  │  │ │
│  │  [Newest ▼]  │ │  │ [Image]  │ │ [Image]  │ │ [Image]  │  │ │
│  │              │ │  │ Title    │ │ Title    │ │ Title    │  │ │
│  │  ─────────   │ │  │ Author   │ │ Author   │ │ Author   │  │ │
│  │  [Clear All] │ │  │ ♥ 234    │ │ ♥ 189    │ │ ♥ 156    │  │ │
│  │              │ │  └──────────┘ └──────────┘ └──────────┘  │ │
│  │              │ │                                          │ │
│  │              │ │  ┌──────────┐ ┌──────────┐ ┌──────────┐  │ │
│  │              │ │  │ Story 4  │ │ Story 5  │ │ Story 6  │  │ │
│  │              │ │  │ [Image]  │ │ [Image]  │ │ [Image]  │  │ │
│  │              │ │  │ Title    │ │ Title    │ │ Title    │  │ │
│  │              │ │  │ Author   │ │ Author   │ │ Author   │  │ │
│  │              │ │  │ ♥ 142    │ │ ♥ 98     │ │ ♥ 87     │  │ │
│  │              │ │  └──────────┘ └──────────┘ └──────────┘  │ │
│  │              │ │                                          │ │
│  │              │ │  [Load More Stories]                     │ │
│  │              │ │                                          │ │
│  └──────────────┘ └──────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### 4.4 Book Marketplace Page

```
┌─────────────────────────────────────────────────────────────────┐
│  NAVBAR                                                        │
├─────────────────────────────────────────────────────────────────┤
│  PAGE HEADER: Book Exchange                                    │
│  "Find books near you, connect with readers"                   │
│  [List Your Book]                                              │
├─────────────────────────────────────────────────────────────────┤
│  SEARCH BAR: [Search books, authors, ISBN...    ] [🔍] [Map ▼] │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────┐ ┌──────────────────────────────────────────┐ │
│  │              │ │                                          │ │
│  │  FILTERS     │ │  VIEW TOGGLE: [Grid ■] [List ☰] [Map 🗺]│ │
│  │  ─────────   │ │                                          │ │
│  │  Location:   │ │  ┌──────────┐ ┌──────────┐ ┌──────────┐  │ │
│  │  [Mumbai ▼]  │ │  │ [Cover]  │ │ [Cover]  │ │ [Cover]  │  │ │
│  │              │ │  │          │ │          │ │          │  │ │
│  │  Distance:   │ │  │ Book     │ │ Book     │ │ Book     │  │ │
│  │  ○ 2km       │ │  │ Title    │ │ Title    │ │ Title    │  │ │
│  │  ● 5km       │ │  │          │ │          │ │          │  │ │
│  │  ○ 10km      │ │  │ ₹299     │ │ Exchange │ │ Free     │  │ │
│  │  ○ 25km      │ │  │ Andheri  │ │ Bandra   │ │ Dadar    │  │ │
│  │              │ │  │ [Inquire]│ │ [Inquire]│ │ [Inquire]│  │ │
│  │  Type:       │ │  └──────────┘ └──────────┘ └──────────┘  │ │
│  │  ☑ For Sale  │ │                                          │ │
│  │  ☑ Exchange  │ │  ┌──────────┐ ┌──────────┐ ┌──────────┐  │ │
│  │  ☑ Donate    │ │  │ [Cover]  │ │ [Cover]  │ │ [Cover]  │  │ │
│  │              │ │  │          │ │          │ │          │  │ │
│  │  Condition:  │ │  │ Book     │ │ Book     │ │ Book     │  │ │
│  │  ☑ New       │ │  │ Title    │ │ Title    │ │ Title    │  │ │
│  │  ☑ Like New  │ │  │          │ │          │ │          │  │ │
│  │  ☑ Good      │ │  │ ₹150     │ │ ₹450     │ │ Exchange │  │ │
│  │  ☑ Acceptable│ │  │ [Inquire]│ │ [Inquire]│ │ [Inquire]│  │ │
│  │              │ │  └──────────┘ └──────────┘ └──────────┘  │ │
│  │  Category:   │ │                                          │ │
│  │  [All ▼]     │ │  [Load More]                             │ │
│  │              │ │                                          │ │
│  │  ─────────   │ │                                          │ │
│  │  [Clear All] │ │                                          │ │
│  │              │ │                                          │ │
│  └──────────────┘ └──────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### 4.5 Art Showcase Page

```
┌─────────────────────────────────────────────────────────────────┐
│  NAVBAR                                                        │
├─────────────────────────────────────────────────────────────────┤
│  PAGE HEADER: Real Creativity                                  │
│  "Art that inspires, heals, and connects"                      │
│  [Submit Your Art]                                             │
├─────────────────────────────────────────────────────────────────┤
│  CATEGORY TABS: [All] [Music] [Dance] [Writing] [Visual] [Photo]│
├─────────────────────────────────────────────────────────────────┤
│  MOOD FILTERS: [All] [Inspiring] [Thought-Provoking] [Joyful] [Healing]
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  FEATURED ARTIST OF THE MONTH                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  [Artist Portrait]                                      │   │
│  │  "Priya Sharma - Finding Voice Through Poetry"          │   │
│  │  Read her journey from digital overwhelm to creative    │   │
│  │  expression through spoken word poetry...               │   │
│  │  [Read Interview] [View Her Work]                       │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  GALLERY GRID (Masonry layout)                                 │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                  │
│  │        │ │        │ │        │ │        │                  │
│  │ Art 1  │ │ Art 2  │ │ Art 3  │ │ Art 4  │                  │
│  │ [Tall] │ │ [Short]│ │ [Tall] │ │ [Short]│                  │
│  │        │ │        │ │        │ │        │                  │
│  │ ♥ 45   │ │ ♥ 32   │ │ ♥ 67   │ │ ♥ 28   │                  │
│  └────────┘ └────────┘ └────────┘ └────────┘                  │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                  │
│  │        │ │        │ │        │ │        │                  │
│  │ Art 5  │ │ Art 6  │ │ Art 7  │ │ Art 8  │                  │
│  │ [Short]│ │ [Tall] │ │ [Short]│ │ [Tall] │                  │
│  │        │ │        │ │        │ │        │                  │
│  │ ♥ 51   │ │ ♥ 89   │ │ ♥ 23   │ │ ♥ 76   │                  │
│  └────────┘ └────────┘ └────────┘ └────────┘                  │
│                                                                 │
│  [Load More]                                                   │
│                                                                 │
│  MONTHLY THEME BANNER                                          │
│  "This Month's Theme: Reconnection"                            │
│  Submit your art exploring themes of reconnecting with         │
│  yourself, others, and the world around you.                   │
│  [Submit for Theme]                                            │
└─────────────────────────────────────────────────────────────────┘
```

### 4.6 User Profile Page

```
┌─────────────────────────────────────────────────────────────────┐
│  NAVBAR                                                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  [Large Cover Image / Gradient]                         │   │
│  │                                                         │   │
│  │  [Avatar]  User Name                    [Edit Profile]  │   │
│  │  @username | Mumbai, India                              │   │
│  │                                                         │   │
│  │  "Bio text about their journey with digital wellness..."│   │
│  │                                                         │   │
│  │  [12 Friends] [45 Stories] [23 Books] [8 Art]          │   │
│  │                                                         │   │
│  │  [Connect] [Message]                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  TABS: [Overview] [Stories] [Books] [Art] [Activity] [Goals]   │
│                                                                 │
│  OVERVIEW TAB:                                                 │
│  ┌─────────────────────────┐ ┌───────────────────────────────┐ │
│  │  ACHIEVEMENTS           │ │  CURRENT GOALS                │ │
│  │  ─────────────────      │ │  ─────────────────────────    │ │
│  │  [Badge 1] [Badge 2]    │ │  • Reduce screen time to 2hrs │ │
│  │  [Badge 3] [Badge 4]    │ │  • Read 5 books this month    │ │
│  │  [+ 8 more]             │ │  • Attend 2 meetups           │ │
│  │                         │ │                               │ │
│  │  READING STREAK         │ │  RECENT ACTIVITY              │ │
│  │  🔥 15 days             │ │  • Shared a story (2 days ago)│ │
│  │  12 books this year     │ │  • Listed a book (5 days ago) │ │
│  │                         │ │  • Joined Weekend Challenge   │ │
│  └─────────────────────────┘ └───────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  RECENT CONTRIBUTIONS                                     │ │
│  │  [Latest Story Card] [Latest Book Listing] [Latest Art]   │ │
│  └───────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## 5. Feature Priority Roadmap

### 5.1 MVP Features (Launch Version - 3 Months)

**Month 1: Foundation**
- [ ] Project setup and CI/CD pipeline
- [ ] Database schema implementation
- [ ] User authentication system (email + Google OAuth)
- [ ] Basic user profiles with location
- [ ] Landing page with hero section and featured artwork
- [ ] Static artwork gallery (curated, not user-submitted)

**Month 2: Core Content**
- [ ] Recovery stories CRUD with moderation workflow
- [ ] Story filtering by addiction type
- [ ] Basic upvote/reaction system
- [ ] Story comments
- [ ] Tips & Strategies hub (admin-curated only)
- [ ] Book database and recommendations
- [ ] Basic book marketplace (list and search, no payments)

**Month 3: Polish & Launch**
- [ ] Goal tracking dashboard (manual input)
- [ ] Reading streak tracking
- [ ] Basic badge system
- [ ] Email notifications
- [ ] Performance optimization
- [ ] Security audit
- [ ] Beta testing with 100 users
- [ ] Public launch

### 5.2 Phase 2 Features (3-6 Months Post-Launch)

**Months 4-5: Community Features**
- [ ] Friend connections and requests
- [ ] Direct messaging system (Socket.io)
- [ ] Real-time notifications
- [ ] User-submitted art showcase
- [ ] Art moderation workflow
- [ ] Featured artist program
- [ ] Community challenges with participation tracking

**Month 6: Enhanced Marketplace**
- [ ] Razorpay integration for book purchases
- [ ] Transaction management
- [ ] User ratings and reviews
- [ ] Book wishlist with notifications
- [ ] Meetup location suggestions
- [ ] Public meetup events

### 5.3 Phase 3 Features (6-12 Months)

**Months 7-9: Expansion**
- [ ] Mobile app development (React Native)
- [ ] Screen time tracker API integrations (Android/iOS)
- [ ] Book clubs and discussion forums
- [ ] Advanced analytics and insights (premium)
- [ ] Hindi language support
- [ ] Regional content recommendations

**Months 10-12: Scale & Partnerships**
- [ ] Additional regional languages (Tamil, Telugu, Bengali, Marathi)
- [ ] Library partnerships for meetup spaces
- [ ] Therapist/counselor directory
- [ ] Corporate wellness program portal
- [ ] Advanced AI content recommendations
- [ ] Festival-based challenge automation

---

## 6. Security & Moderation Strategy

### 6.1 Content Moderation System

**Automated Filtering (AWS Comprehend + Custom ML):**
- Toxicity detection for comments and submissions
- Spam detection for marketplace listings
- Inappropriate image detection (AWS Rekognition)
- Plagiarism checking for written content

**Human Review Queue:**
- All user submissions go to pending state
- AI-flagged content gets priority review
- Community reports create review tickets
- Admin dashboard for moderation actions

**Three-Strike Policy:**
1. **First Violation:** Warning + content removal
2. **Second Violation:** 7-day suspension + mandatory guideline review
3. **Third Violation:** Permanent ban + appeal process

### 6.2 User Data Protection

**Compliance:**
- GDPR compliance for international users
- India's DPDP Act 2023 compliance
- Clear privacy policy and terms of service
- Cookie consent management

**Security Measures:**
- Password hashing with Argon2id
- HTTPS everywhere with HSTS
- Rate limiting on all endpoints
- SQL injection prevention (parameterized queries)
- XSS protection (input sanitization)
- CSRF tokens for state-changing operations

**User Rights:**
- Data export functionality (JSON download)
- Account deletion with 30-day grace period
- Privacy settings by default
- Activity log access

### 6.3 Book Exchange Safety

**Verification System:**
- Email verification required for marketplace access
- Phone verification badge
- ID verification for high-value transactions (optional)

**Safety Features:**
- Public meetup locations only (cafes, libraries)
- In-app safety guidelines
- Emergency contact sharing option
- User blocking and reporting
- Transaction dispute resolution workflow

---

## 7. Monetization Strategy

### 7.1 Freemium Model

**Free Tier (All Core Features):**
- User profile and friend connections
- Recovery stories (read and submit)
- Tips and strategies access
- Book marketplace (list, search, exchange)
- Art showcase viewing
- Basic goal tracking
- Community challenges

**Premium Tier (₹199/month or ₹1999/year):**
- Advanced analytics and insights
  - Detailed screen time trends
  - Reading habit analysis
  - Connection growth metrics
- Priority book marketplace listings
- Ad-free experience
- Exclusive expert content (weekly articles/videos)
- Personal digital wellness coaching (1 session/month)
- Custom badge designs
- Early access to new features

### 7.2 Optional Revenue Streams

**Transaction Fees:**
- 5% platform fee on book sales only
- No fee on exchanges or donations
- Fee waived for premium members

**Affiliate Partnerships:**
- Amazon/Flipkart affiliate links for new books
- Audible subscription referrals
- Meditation app partnerships (Headspace, Calm)

**Ethical Sponsorships:**
- Wellness brand partnerships (vetted for alignment)
- Sponsored community events
- Workshop hosting fees

**B2B Offerings:**
- Corporate wellness program licenses
- Custom analytics dashboards for organizations
- Employee challenge management

**Grants & Donations:**
- Digital wellness foundation grants
- Community crowdfunding for features
- Transparent donation usage reporting

---

## 8. Technical Implementation Notes

### 8.1 Scalability Considerations

**Database:**
- Read replicas for story/art feed queries
- Connection pooling (PgBouncer)
- Query result caching with Redis
- Database partitioning for large tables (messages, notifications)

**File Storage:**
- Multi-region S3 buckets
- CloudFront with India edge locations
- Image optimization pipeline
- Video compression for art submissions

**API Performance:**
- GraphQL consideration for complex queries
- Request/response compression
- CDN for static assets
- Lazy loading for feeds

### 8.2 Development Workflow

**Git Strategy:**
- Main branch for production
- Develop branch for integration
- Feature branches with PR reviews
- Automated testing on PRs

**Environments:**
- Local (Docker Compose)
- Staging (Vercel + AWS staging)
- Production (Vercel + AWS production)

**CI/CD Pipeline:**
- GitHub Actions for automated testing
- Automated deployment to staging
- Manual approval for production
- Database migration automation

### 8.3 Testing Strategy

**Unit Tests:**
- Jest for backend API tests
- React Testing Library for frontend
- 80% code coverage target

**Integration Tests:**
- API endpoint testing
- Database transaction testing
- Payment flow testing (Razorpay sandbox)

**E2E Tests:**
- Playwright for critical user flows
- Cross-browser testing
- Mobile responsiveness testing

---

## 9. Success Metrics

### 9.1 User Engagement
- Daily/Monthly Active Users (DAU/MAU)
- Average session duration
- Stories read per user per week
- Books exchanged per month
- Art submissions per month

### 9.2 Community Health
- Story submission approval rate
- Comment sentiment analysis
- Friend connection acceptance rate
- Meetup completion rate
- User retention (7-day, 30-day, 90-day)

### 9.3 Impact Metrics
- Self-reported screen time reduction
- Books read per user
- Goals completed
- User testimonials and NPS score
- Premium conversion rate

### 9.4 Business Metrics
- Monthly Recurring Revenue (MRR)
- Customer Acquisition Cost (CAC)
- Lifetime Value (LTV)
- Transaction volume in marketplace
- Affiliate revenue

---

## 10. Risk Mitigation

### 10.1 Technical Risks
- **Scaling challenges:** Design for horizontal scaling from day one
- **Data breaches:** Regular security audits, encryption at rest and in transit
- **Downtime:** Multi-AZ deployment, automated backups, disaster recovery plan

### 10.2 Business Risks
- **Low user adoption:** Strong community outreach, influencer partnerships
- **Content quality issues:** Robust moderation, community guidelines
- **Competition:** Focus on Indian market nuances, local partnerships

### 10.3 Legal Risks
- **Compliance violations:** Legal review of terms, privacy policy
- **Copyright issues:** Clear content ownership terms, DMCA process
- **Liability for meetups:** Safety guidelines, terms of service limitations

---

## Appendix A: API Response Examples

### User Profile Response
```json
{
  "id": "uuid",
  "username": "mindful_reader",
  "fullName": "Rahul Sharma",
  "bio": "On a journey to reclaim my attention...",
  "avatarUrl": "https://cdn.realmind.in/avatars/...",
  "location": {
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India"
  },
  "stats": {
    "storiesCount": 12,
    "booksExchanged": 8,
    "artSubmissions": 3,
    "friendsCount": 45,
    "readingStreak": 15
  },
  "badges": [
    {
      "id": "uuid",
      "name": "Book Worm",
      "iconUrl": "...",
      "earnedAt": "2024-01-15T10:30:00Z"
    }
  ],
  "isPremium": false,
  "createdAt": "2023-06-01T00:00:00Z"
}
```

### Story Detail Response
```json
{
  "id": "uuid",
  "title": "Breaking Free from Infinite Scroll",
  "content": "Full story content...",
  "excerpt": "It started with just 5 minutes...",
  "author": {
    "id": "uuid",
    "username": "anonymous_user",
    "isAnonymous": true
  },
  "addictionType": "scrolling",
  "tags": ["anxiety", "productivity"],
  "upvoteCount": 234,
  "commentCount": 45,
  "viewCount": 1205,
  "isFeatured": true,
  "featuredAt": "2024-01-20T00:00:00Z",
  "createdAt": "2024-01-15T10:30:00Z",
  "userReaction": "upvote"
}
```

---

*Document Version: 1.0*
*Last Updated: February 2026*
*Prepared for: RealMind.in Development Team*
