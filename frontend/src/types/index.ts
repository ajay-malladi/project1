export interface User {
  id: string;
  email: string;
  username: string;
  fullName: string;
  bio?: string;
  avatarUrl?: string;
  city: string;
  state?: string;
  isPremium: boolean;
  createdAt: string;
}

export interface Story {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  author: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl?: string;
    isAnonymous: boolean;
  };
  addictionType: string;
  tags: string[];
  upvoteCount: number;
  commentCount: number;
  viewCount: number;
  isFeatured: boolean;
  createdAt: string;
  userReaction?: string;
}

export interface BookListing {
  id: string;
  title: string;
  author: string;
  coverImageUrl?: string;
  condition: 'new' | 'like_new' | 'good' | 'acceptable';
  listingType: 'sell' | 'exchange' | 'donate';
  price?: number;
  city: string;
  locality?: string;
  seller: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl?: string;
  };
  createdAt: string;
}

export interface ArtSubmission {
  id: string;
  title: string;
  description?: string;
  artType: 'music' | 'dance' | 'writing' | 'visual_art' | 'photography';
  category: 'inspiring' | 'thought_provoking' | 'joyful' | 'healing';
  mediaUrl: string;
  thumbnailUrl?: string;
  mediaType: 'image' | 'video' | 'audio';
  artist: {
    id: string;
    username: string;
    fullName: string;
    avatarUrl?: string;
  };
  likeCount: number;
  commentCount: number;
  isFeatured: boolean;
  createdAt: string;
}

export interface Goal {
  id: string;
  title: string;
  description?: string;
  goalType: 'screen_time' | 'reading' | 'connections' | 'creativity';
  targetValue: number;
  currentValue: number;
  unit: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  isActive: boolean;
  isCompleted: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  actionUrl?: string;
  isRead: boolean;
  createdAt: string;
}
