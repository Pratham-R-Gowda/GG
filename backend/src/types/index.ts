// User types
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'player' | 'creator' | 'organization';
  emailVerified: boolean;
  onboardingComplete: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlayerProfile {
  id: string;
  userId: string;
  gamerTag: string;
  region?: string;
  primaryGame?: string;
  games?: string[];
  roles?: string[];
  rank?: string;
  languages?: string[];
  tournamentHistory?: string;
  aboutMe?: string;
  lookingForTeam: boolean;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatorProfile {
  id: string;
  userId: string;
  creatorName: string;
  primaryGame?: string;
  contentTypes?: string[];
  youtubeUrl?: string;
  twitchUrl?: string;
  tiktokUrl?: string;
  youtubeFollowers: number;
  twitchFollowers: number;
  tiktokFollowers: number;
  aboutMe?: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationProfile {
  id: string;
  userId: string;
  orgName: string;
  logoUrl?: string;
  region?: string;
  games?: string;
  description?: string;
  websiteUrl?: string;
  contactEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PortfolioItem {
  id: string;
  userId: string;
  type: 'video' | 'image';
  title: string;
  description?: string;
  mediaUrl: string;
  game?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Post {
  id: string;
  authorId: string;
  type: 'update' | 'recruitment';
  title: string;
  body: string;
  mediaUrl?: string;
  targetRole?: string;
  game?: string;
  region?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Shortlist {
  id: string;
  orgUserId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ShortlistMember {
  id: string;
  shortlistId: string;
  userId: string;
  addedAt: Date;
}

// Request types
export interface AuthRequest extends Express.Request {
  user?: User;
}
