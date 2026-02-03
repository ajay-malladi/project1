-- Initial Schema Migration for RealMind
-- Created: February 2026

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For text search

-- ============================================
-- USERS & AUTHENTICATION
-- ============================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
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
    privacy_level VARCHAR(20) DEFAULT 'public',
    notification_preferences JSONB DEFAULT '{}',
    onboarding_completed BOOLEAN DEFAULT FALSE,
    last_active_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE INDEX idx_users_city ON users(city);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);

CREATE TABLE user_social_auth (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR(50) NOT NULL,
    provider_user_id VARCHAR(255) NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(provider, provider_user_id)
);

-- ============================================
-- FRIENDSHIPS
-- ============================================

CREATE TABLE friendships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID REFERENCES users(id) ON DELETE CASCADE,
    addressee_id UUID REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(requester_id, addressee_id)
);

CREATE INDEX idx_friendships_requester ON friendships(requester_id);
CREATE INDEX idx_friendships_addressee ON friendships(addressee_id);
CREATE INDEX idx_friendships_status ON friendships(status);

-- ============================================
-- RECOVERY STORIES
-- ============================================

CREATE TABLE stories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    excerpt VARCHAR(500),
    addiction_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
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

CREATE TABLE story_reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    story_id UUID REFERENCES stories(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    reaction_type VARCHAR(20) NOT NULL DEFAULT 'upvote',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(story_id, user_id, reaction_type)
);

CREATE INDEX idx_story_reactions_story ON story_reactions(story_id);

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

-- ============================================
-- TIPS & STRATEGIES
-- ============================================

CREATE TABLE tips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    difficulty_level VARCHAR(20),
    estimated_duration INTEGER,
    author_type VARCHAR(20) DEFAULT 'community',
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

CREATE TABLE challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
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

-- ============================================
-- BOOKS & MARKETPLACE
-- ============================================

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
    category VARCHAR(100),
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

CREATE TABLE book_listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID REFERENCES users(id) ON DELETE CASCADE,
    book_id UUID REFERENCES books(id),
    custom_title VARCHAR(300),
    custom_author VARCHAR(200),
    custom_description TEXT,
    custom_cover_url VARCHAR(500),
    listing_type VARCHAR(20) NOT NULL,
    condition VARCHAR(20) NOT NULL,
    condition_notes TEXT,
    price DECIMAL(10, 2),
    currency VARCHAR(3) DEFAULT 'INR',
    city VARCHAR(100) NOT NULL,
    locality VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    status VARCHAR(20) DEFAULT 'available',
    view_count INTEGER DEFAULT 0,
    inquiry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP
);

CREATE INDEX idx_book_listings_seller ON book_listings(seller_id);
CREATE INDEX idx_book_listings_book ON book_listings(book_id);
CREATE INDEX idx_book_listings_city ON book_listings(city);
CREATE INDEX idx_book_listings_status ON book_listings(status);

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

CREATE TABLE book_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id UUID REFERENCES book_listings(id),
    buyer_id UUID REFERENCES users(id),
    seller_id UUID REFERENCES users(id),
    transaction_type VARCHAR(20) NOT NULL,
    amount DECIMAL(10, 2),
    platform_fee DECIMAL(10, 2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending',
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

-- ============================================
-- ART SHOWCASE
-- ============================================

CREATE TABLE art_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    artist_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    art_type VARCHAR(50) NOT NULL,
    category VARCHAR(50) NOT NULL,
    media_url VARCHAR(500) NOT NULL,
    thumbnail_url VARCHAR(500),
    media_type VARCHAR(20) NOT NULL,
    written_content TEXT,
    word_count INTEGER,
    duration INTEGER,
    status VARCHAR(20) DEFAULT 'pending_review',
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

CREATE TABLE art_likes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    art_id UUID REFERENCES art_submissions(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(art_id, user_id)
);

CREATE TABLE art_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    art_id UUID REFERENCES art_submissions(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_constructive BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE INDEX idx_art_comments_art ON art_comments(art_id);

CREATE TABLE artist_collaborations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id UUID REFERENCES users(id) ON DELETE CASCADE,
    collaborator_id UUID REFERENCES users(id) ON DELETE CASCADE,
    project_idea TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- GOAL TRACKING
-- ============================================

CREATE TABLE user_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    goal_type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    target_value DECIMAL(10, 2),
    current_value DECIMAL(10, 2) DEFAULT 0,
    unit VARCHAR(20),
    frequency VARCHAR(20),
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

CREATE TABLE daily_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    screen_time_minutes INTEGER,
    screen_time_goal INTEGER,
    books_read_today INTEGER DEFAULT 0,
    pages_read INTEGER DEFAULT 0,
    reading_minutes INTEGER DEFAULT 0,
    new_connections INTEGER DEFAULT 0,
    meetups_attended INTEGER DEFAULT 0,
    art_submissions INTEGER DEFAULT 0,
    daily_score INTEGER,
    journal_entry TEXT,
    mood VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, date)
);

CREATE INDEX idx_daily_progress_user ON daily_progress(user_id);
CREATE INDEX idx_daily_progress_date ON daily_progress(date);

CREATE TABLE badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT NOT NULL,
    icon_url VARCHAR(500),
    category VARCHAR(50),
    requirement_type VARCHAR(50),
    requirement_value INTEGER,
    rarity VARCHAR(20) DEFAULT 'common'
);

CREATE TABLE user_badges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    badge_id UUID REFERENCES badges(id) ON DELETE CASCADE,
    earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_showcased BOOLEAN DEFAULT FALSE,
    UNIQUE(user_id, badge_id)
);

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

-- ============================================
-- MESSAGING
-- ============================================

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

CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type VARCHAR(20) DEFAULT 'text',
    media_url VARCHAR(500),
    shared_listing_id UUID REFERENCES book_listings(id),
    is_edited BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP
);

CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_created ON messages(created_at);

-- ============================================
-- NOTIFICATIONS
-- ============================================

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    action_url VARCHAR(500),
    entity_type VARCHAR(50),
    entity_id UUID,
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- ============================================
-- MODERATION
-- ============================================

CREATE TABLE moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type VARCHAR(50) NOT NULL,
    content_id UUID NOT NULL,
    reporter_id UUID REFERENCES users(id),
    reason VARCHAR(100) NOT NULL,
    details TEXT,
    ai_flagged BOOLEAN DEFAULT FALSE,
    ai_confidence DECIMAL(3, 2),
    ai_reasons JSONB,
    status VARCHAR(20) DEFAULT 'pending',
    reviewed_by UUID REFERENCES users(id),
    review_notes TEXT,
    action_taken VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP
);

CREATE INDEX idx_moderation_status ON moderation_queue(status);

CREATE TABLE user_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    violation_type VARCHAR(100) NOT NULL,
    description TEXT,
    content_type VARCHAR(50),
    content_id UUID,
    strike_count INTEGER DEFAULT 1,
    action_taken VARCHAR(50),
    ban_duration_hours INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP
);

-- ============================================
-- SEED DATA
-- ============================================

-- Insert default badges
INSERT INTO badges (id, name, description, category, requirement_type, requirement_value, rarity) VALUES
(gen_random_uuid(), 'First Steps', 'Complete your profile', 'milestone', 'profile_complete', 1, 'common'),
(gen_random_uuid(), 'Storyteller', 'Share your first recovery story', 'milestone', 'stories_shared', 1, 'common'),
(gen_random_uuid(), 'Book Worm', 'Read 5 books', 'milestone', 'books_read', 5, 'rare'),
(gen_random_uuid(), 'Community Builder', 'Make 10 connections', 'community', 'connections', 10, 'rare'),
(gen_random_uuid(), 'Creative Soul', 'Submit 3 art pieces', 'creativity', 'art_submissions', 3, 'epic'),
(gen_random_uuid(), 'Digital Detox Champion', 'Complete a 30-day challenge', 'milestone', 'challenge_completed', 1, 'legendary');

-- Insert default story tags
INSERT INTO story_tags (id, name, description) VALUES
(gen_random_uuid(), 'anxiety', 'Stories about managing anxiety'),
(gen_random_uuid(), 'sleep', 'Stories about improving sleep'),
(gen_random_uuid(), 'productivity', 'Stories about regaining productivity'),
(gen_random_uuid(), 'relationships', 'Stories about improving relationships'),
(gen_random_uuid(), 'focus', 'Stories about improving focus and attention'),
(gen_random_uuid(), 'self-esteem', 'Stories about building self-esteem');

-- Insert sample books
INSERT INTO books (id, title, author, description, category, isbn, page_count, language) VALUES
(gen_random_uuid(), 'Digital Minimalism', 'Cal Newport', 'Choosing a focused life in a noisy world', 'self_improvement', '978-0525536512', 304, 'English'),
(gen_random_uuid(), 'Atomic Habits', 'James Clear', 'Tiny changes, remarkable results', 'self_improvement', '978-0735211292', 320, 'English'),
(gen_random_uuid(), 'The Attention Merchants', 'Tim Wu', 'The epic scramble to get inside our heads', 'self_improvement', '978-0804170048', 432, 'English'),
(gen_random_uuid(), 'Indistractable', 'Nir Eyal', 'How to control your attention and choose your life', 'self_improvement', '978-1948836531', 300, 'English');

-- Insert sample tips
INSERT INTO tips (id, title, content, category, difficulty_level, estimated_duration) VALUES
(gen_random_uuid(), 'The 20-20-20 Rule', 'Every 20 minutes, look at something 20 feet away for 20 seconds. This reduces eye strain and gives your brain a micro-break from screens.', 'daily_tip', 'beginner', 1),
(gen_random_uuid(), 'Phone-Free Bedroom', 'Keep your phone out of your bedroom. Use a traditional alarm clock and create a sanctuary for sleep.', 'daily_tip', 'intermediate', 1),
(gen_random_uuid(), 'The 30-Day Digital Declutter', 'Take a 30-day break from optional technologies. Reintroduce only what truly adds value to your life.', 'detox_guide', 'advanced', 30);

-- Insert sample challenges
INSERT INTO challenges (id, title, description, type, duration_days, is_active) VALUES
(gen_random_uuid(), 'Weekend Unplug', 'No screens from Friday 6 PM to Monday 8 AM', 'weekend_detox', 3, true),
(gen_random_uuid(), '30-Day Digital Detox', 'Minimal screen time for 30 days with daily check-ins', '30_day', 30, true),
(gen_random_uuid(), 'Reading Challenge', 'Read for 30 minutes every day for 21 days', 'reading', 21, true);
