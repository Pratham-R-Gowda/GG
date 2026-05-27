// User types
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'player' | 'creator' | 'organization';
  emailVerified?: boolean;
  onboardingComplete?: boolean;
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface PortfolioItem {
  id: string;
  userId: string;
  type: 'video' | 'image';
  title: string;
  description?: string;
  mediaUrl: string;
  game?: string;
  createdAt: string;
  updatedAt: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface Shortlist {
  id: string;
  orgUserId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShortlistMember {
  id: string;
  shortlistId: string;
  userId: string;
  addedAt: string;
}

// API Response types
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface FeedResponse {
  posts: Post[];
  totalPages?: number;
  currentPage?: number;
}

export interface SearchResponse {
  results: SearchResult[];
  totalCount?: number;
}

export interface SearchResult {
  userId: string;
  name: string;
  role: 'player' | 'creator';
  displayName: string;
  mainGame?: string;
  region?: string;
  rank?: string;
  summary?: string;
  lookingForTeam?: boolean;
  avatarUrl?: string;
}

export interface ShortlistWithMembers {
  shortlist: {
    id: string;
    name: string;
  };
  members: Array<{
    id: string;
    userId: string;
    addedAt: string;
    user: User;
    profile: PlayerProfile | CreatorProfile | null;
  }>;
}

// Form types
export interface SignupFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: 'player' | 'creator' | 'organization';
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface PlayerProfileFormData {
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
}

export interface CreatorProfileFormData {
  creatorName: string;
  primaryGame?: string;
  contentTypes?: string[];
  youtubeUrl?: string;
  twitchUrl?: string;
  tiktokUrl?: string;
  youtubeFollowers?: number;
  twitchFollowers?: number;
  tiktokFollowers?: number;
  aboutMe?: string;
  avatarUrl?: string;
}

export interface OrganizationProfileFormData {
  orgName: string;
  logoUrl?: string;
  region?: string;
  games?: string;
  description?: string;
  websiteUrl?: string;
  contactEmail?: string;
}

export interface PostFormData {
  type: 'update' | 'recruitment';
  title: string;
  body: string;
  mediaUrl?: string;
  targetRole?: string;
  game?: string;
  region?: string;
}

export interface PortfolioItemFormData {
  type: 'video' | 'image';
  title: string;
  description?: string;
  mediaUrl: string;
  game?: string;
}

export interface TalentSearchFilters {
  roleType?: 'player' | 'creator';
  game?: string;
  region?: string;
  rank?: string;
  lookingForTeam?: boolean;
  q?: string;
}

// Navigation types
export interface NavLink {
  href: string;
  label: string;
  roles?: User['role'][];
}
