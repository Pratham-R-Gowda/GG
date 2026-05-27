# 🔌 GGConnect API Documentation

Complete API reference for the GGConnect gaming talent marketplace platform.

## 📋 Table of Contents

- [Overview](#overview)
- [Authentication](#authentication)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Endpoints](#endpoints)
  - [Authentication](#authentication-endpoints)
  - [Profiles](#profile-endpoints)
  - [Portfolio](#portfolio-endpoints)
  - [Posts & Feed](#posts--feed-endpoints)
  - [Talent Search](#talent-search-endpoints)
  - [Shortlists](#shortlist-endpoints)
  - [Health Checks](#health-check-endpoints)

## Overview

**Base URL:** `http://localhost:3001/api` (Development)  
**Production URL:** `https://api.ggconnect.com/api`

**Content Type:** `application/json`  
**Authentication:** JWT Bearer tokens

## Authentication

### JWT Token Usage

Include the JWT token in the Authorization header for protected endpoints:

```http
Authorization: Bearer <your-jwt-token>
```

### Token Lifecycle

- **Expiration:** 15 minutes (configurable)
- **Refresh:** Re-authenticate when token expires
- **Storage:** Store securely (localStorage for web apps)

## Error Handling

### Standard Error Response

```json
{
  "success": false,
  "error": "Error message",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### HTTP Status Codes

| Code | Description                          |
| ---- | ------------------------------------ |
| 200  | Success                              |
| 201  | Created                              |
| 400  | Bad Request (validation errors)      |
| 401  | Unauthorized (invalid/missing token) |
| 403  | Forbidden (insufficient permissions) |
| 404  | Not Found                            |
| 409  | Conflict (duplicate data)            |
| 422  | Unprocessable Entity                 |
| 429  | Too Many Requests                    |
| 500  | Internal Server Error                |

## Rate Limiting

- **General:** 100 requests per minute per IP
- **Authentication:** 5 requests per minute per IP
- **Search:** 20 requests per minute per user

## Endpoints

## Authentication Endpoints

### Register User

Create a new user account.

```http
POST /api/auth/signup
```

**Request Body:**

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "role": "player"
}
```

**Parameters:**

- `name` (string, required): Full name (1-255 characters)
- `email` (string, required): Valid email address
- `password` (string, required): Password (minimum 8 characters)
- `role` (enum, required): User role - `player`, `creator`, `organization`, `viewer`

**Response (201):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "player",
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "User created successfully"
}
```

### Login User

Authenticate existing user.

```http
POST /api/auth/login
```

**Request Body:**

```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "player"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Get Current User

Get authenticated user information.

```http
GET /api/auth/me
```

**Headers:**

```http
Authorization: Bearer <token>
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@example.com",
      "role": "player",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

## Profile Endpoints

### Create Player Profile

Create a player profile (requires player role).

```http
POST /api/profiles/player
```

**Headers:**

```http
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**

```json
{
  "gamerTag": "ProGamer",
  "region": "NA",
  "primaryGame": "Valorant",
  "otherGames": "CS2, Overwatch 2",
  "roles": "IGL, Entry Fragger",
  "rank": "Immortal 3",
  "languages": "English, Spanish",
  "tournamentHistory": "VCT Challengers 2023 - Top 8",
  "aboutMe": "Competitive FPS player with 5+ years experience",
  "lookingForTeam": true,
  "avatarUrl": "https://example.com/avatar.jpg"
}
```

**Parameters:**

- `gamerTag` (string, required): Gaming username (1-100 characters)
- `region` (string, optional): Geographic region
- `primaryGame` (string, optional): Main game played
- `otherGames` (string, optional): Additional games
- `roles` (string, optional): In-game roles/positions
- `rank` (string, optional): Current competitive rank
- `languages` (string, optional): Spoken languages
- `tournamentHistory` (text, optional): Tournament achievements
- `aboutMe` (text, optional): Personal description
- `lookingForTeam` (boolean, default: false): Team availability
- `avatarUrl` (string, optional): Profile picture URL

**Response (201):**

```json
{
  "success": true,
  "data": {
    "profile": {
      "id": 1,
      "userId": 1,
      "gamerTag": "ProGamer",
      "region": "NA",
      "primaryGame": "Valorant",
      "rank": "Immortal 3",
      "lookingForTeam": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Get Player Profile

Get public player profile.

```http
GET /api/profiles/player/:userId
```

**Parameters:**

- `userId` (integer, required): User ID

**Response (200):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "name": "John Doe",
      "role": "player"
    },
    "profile": {
      "id": 1,
      "userId": 1,
      "gamerTag": "ProGamer",
      "region": "NA",
      "primaryGame": "Valorant",
      "rank": "Immortal 3",
      "lookingForTeam": true,
      "aboutMe": "Competitive FPS player...",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Update Player Profile

Update player profile (owner only).

```http
PUT /api/profiles/player/:userId
```

**Headers:**

```http
Authorization: Bearer <token>
```

**Request Body:** Same as create profile
**Response:** Same as get profile

### Create Creator Profile

Create a creator profile (requires creator role).

```http
POST /api/profiles/creator
```

**Request Body:**

```json
{
  "creatorName": "StreamKing",
  "primaryGame": "Valorant",
  "contentTypes": "Live Streams, Tutorials, Highlights",
  "youtubeUrl": "https://youtube.com/@streamking",
  "twitchUrl": "https://twitch.tv/streamking",
  "tiktokUrl": "https://tiktok.com/@streamking",
  "followerCounts": {
    "youtube": 125000,
    "twitch": 45000,
    "tiktok": 89000
  },
  "aboutMe": "Professional Valorant content creator",
  "avatarUrl": "https://example.com/avatar.jpg"
}
```

### Create Organization Profile

Create an organization profile (requires organization role).

```http
POST /api/profiles/organization
```

**Request Body:**

```json
{
  "orgName": "Team Velocity Esports",
  "logoUrl": "https://example.com/logo.jpg",
  "region": "NA",
  "games": "Valorant, CS2, Overwatch 2",
  "description": "Professional esports organization...",
  "websiteUrl": "https://teamvelocity.com",
  "contactEmail": "recruitment@teamvelocity.com"
}
```

## Portfolio Endpoints

### Create Portfolio Item

Add item to user's portfolio.

```http
POST /api/portfolio
```

**Headers:**

```http
Authorization: Bearer <token>
```

**Request Body:**

```json
{
  "type": "video",
  "title": "Valorant Ace Clutch - Immortal Ranked",
  "description": "Amazing 1v5 clutch in Immortal ranked match",
  "mediaUrl": "https://youtube.com/watch?v=example",
  "game": "Valorant"
}
```

**Parameters:**

- `type` (enum, required): `video` or `image`
- `title` (string, required): Item title (1-255 characters)
- `description` (text, optional): Item description
- `mediaUrl` (string, required): URL to media content
- `game` (string, optional): Associated game

**Response (201):**

```json
{
  "success": true,
  "data": {
    "portfolioItem": {
      "id": 1,
      "userId": 1,
      "type": "video",
      "title": "Valorant Ace Clutch - Immortal Ranked",
      "description": "Amazing 1v5 clutch...",
      "mediaUrl": "https://youtube.com/watch?v=example",
      "game": "Valorant",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Get User Portfolio

Get all portfolio items for a user.

```http
GET /api/portfolio/user/:userId
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "portfolioItems": [
      {
        "id": 1,
        "userId": 1,
        "type": "video",
        "title": "Valorant Ace Clutch",
        "mediaUrl": "https://youtube.com/watch?v=example",
        "game": "Valorant",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Update Portfolio Item

Update portfolio item (owner only).

```http
PUT /api/portfolio/:itemId
```

### Delete Portfolio Item

Delete portfolio item (owner only).

```http
DELETE /api/portfolio/:itemId
```

**Response (200):**

```json
{
  "success": true,
  "message": "Portfolio item deleted successfully"
}
```

## Posts & Feed Endpoints

### Create Post

Create a community post or recruitment listing.

```http
POST /api/posts
```

**Headers:**

```http
Authorization: Bearer <token>
```

**Request Body (Community Post):**

```json
{
  "type": "update",
  "title": "Just hit Immortal 3!",
  "body": "Finally reached Immortal 3 after grinding for months!",
  "mediaUrl": "https://example.com/screenshot.jpg",
  "game": "Valorant"
}
```

**Request Body (Recruitment Post):**

```json
{
  "type": "recruitment",
  "title": "Looking for Valorant IGL - Team Velocity",
  "body": "Team Velocity is seeking an experienced In-Game Leader...",
  "targetRole": "IGL",
  "game": "Valorant",
  "region": "NA"
}
```

**Parameters:**

- `type` (enum, required): `update` or `recruitment`
- `title` (string, required): Post title (1-255 characters)
- `body` (text, required): Post content
- `mediaUrl` (string, optional): Media attachment URL
- `game` (string, optional): Associated game
- `targetRole` (string, optional): Target role for recruitment posts
- `region` (string, optional): Target region for recruitment posts

### Get Community Feed

Get paginated community feed.

```http
GET /api/posts/feed?page=1&limit=10
```

**Query Parameters:**

- `page` (integer, optional, default: 1): Page number
- `limit` (integer, optional, default: 10): Items per page (max: 50)

**Response (200):**

```json
{
  "success": true,
  "data": {
    "posts": [
      {
        "id": 1,
        "authorId": 1,
        "type": "update",
        "title": "Just hit Immortal 3!",
        "body": "Finally reached Immortal 3...",
        "game": "Valorant",
        "createdAt": "2024-01-01T00:00:00.000Z",
        "author": {
          "id": 1,
          "name": "John Doe",
          "role": "player"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```

### Get User Posts

Get posts by specific user.

```http
GET /api/posts/user/:userId
```

### Update Post

Update post (owner only).

```http
PUT /api/posts/:postId
```

### Delete Post

Delete post (owner only).

```http
DELETE /api/posts/:postId
```

## Talent Search Endpoints

### Search Talent

Search for players and creators (organizations only).

```http
GET /api/search/talent?roleType=player&game=Valorant&region=NA&rank=Immortal&lookingForTeam=true
```

**Headers:**

```http
Authorization: Bearer <token>
```

**Query Parameters:**

- `roleType` (enum, optional): `player` or `creator`
- `game` (string, optional): Game name filter
- `region` (string, optional): Region filter
- `rank` (string, optional): Rank filter (players only)
- `lookingForTeam` (boolean, optional): Team availability (players only)

**Response (200):**

```json
{
  "success": true,
  "data": {
    "results": [
      {
        "user": {
          "id": 1,
          "name": "John Doe",
          "role": "player"
        },
        "profile": {
          "id": 1,
          "gamerTag": "ProGamer",
          "region": "NA",
          "primaryGame": "Valorant",
          "rank": "Immortal 3",
          "lookingForTeam": true
        }
      }
    ],
    "count": 1
  }
}
```

## Shortlist Endpoints

### Create Shortlist

Create a new talent shortlist (organizations only).

```http
POST /api/shortlists
```

**Headers:**

```http
Authorization: Bearer <token>
```

**Request Body:**

```json
{
  "name": "Valorant Prospects 2024"
}
```

**Response (201):**

```json
{
  "success": true,
  "data": {
    "shortlist": {
      "id": 1,
      "orgUserId": 1,
      "name": "Valorant Prospects 2024",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### Get Organization Shortlists

Get all shortlists for the authenticated organization.

```http
GET /api/shortlists
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "shortlists": [
      {
        "id": 1,
        "name": "Valorant Prospects 2024",
        "memberCount": 5,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

### Delete Shortlist

Delete a shortlist (owner only).

```http
DELETE /api/shortlists/:shortlistId
```

### Add Member to Shortlist

Add a user to a shortlist.

```http
POST /api/shortlists/:shortlistId/members
```

**Request Body:**

```json
{
  "userId": 2
}
```

### Get Shortlist Members

Get all members of a shortlist.

```http
GET /api/shortlists/:shortlistId/members
```

**Response (200):**

```json
{
  "success": true,
  "data": {
    "shortlist": {
      "id": 1,
      "name": "Valorant Prospects 2024"
    },
    "members": [
      {
        "id": 2,
        "name": "Jane Smith",
        "role": "player",
        "addedAt": "2024-01-01T00:00:00.000Z",
        "profile": {
          "gamerTag": "ProSniper",
          "primaryGame": "Valorant",
          "rank": "Immortal 2"
        }
      }
    ]
  }
}
```

### Remove Member from Shortlist

Remove a user from a shortlist.

```http
DELETE /api/shortlists/:shortlistId/members/:userId
```

## Health Check Endpoints

### Server Health

Check server status.

```http
GET /health
```

**Response (200):**

```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "uptime": 3600,
  "environment": "development"
}
```

### Database Health

Check database connection.

```http
GET /health/db
```

**Response (200):**

```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## SDK Examples

### JavaScript/TypeScript

```typescript
// Initialize API client
const api = axios.create({
  baseURL: "http://localhost:3001/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("auth_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Login user
const login = async (email: string, password: string) => {
  const response = await api.post("/auth/login", { email, password });
  localStorage.setItem("auth_token", response.data.data.token);
  return response.data.data.user;
};

// Search talent
const searchTalent = async (filters: TalentSearchFilters) => {
  const params = new URLSearchParams(filters);
  const response = await api.get(`/search/talent?${params}`);
  return response.data.data.results;
};
```

### Python

```python
import requests

class GGConnectAPI:
    def __init__(self, base_url="http://localhost:3001/api"):
        self.base_url = base_url
        self.token = None

    def login(self, email, password):
        response = requests.post(f"{self.base_url}/auth/login",
                               json={"email": email, "password": password})
        data = response.json()
        self.token = data["data"]["token"]
        return data["data"]["user"]

    def search_talent(self, **filters):
        headers = {"Authorization": f"Bearer {self.token}"}
        response = requests.get(f"{self.base_url}/search/talent",
                              params=filters, headers=headers)
        return response.json()["data"]["results"]
```

## Webhooks

_Coming Soon: Real-time event notifications for integrations_

## Changelog

### v1.0.0 (Current)

- Initial API release
- Authentication system
- Profile management
- Portfolio system
- Community feed
- Talent search
- Shortlist management

---

**Need Help?**

- 📖 [Backend Documentation](backend/README.md)
- 🐛 [Report Issues](https://github.com/your-org/ggconnect/issues)
- 💬 [Community Support](https://discord.gg/ggconnect)
