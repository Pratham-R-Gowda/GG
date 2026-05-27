import bcrypt from 'bcrypt';
import pool from './connection';

interface SeedUser {
  name: string;
  email: string;
  password: string;
  role: 'player' | 'creator' | 'organization' | 'viewer';
}

interface SeedPlayerProfile {
  userId: number;
  gamerTag: string;
  region: string;
  primaryGame: string;
  otherGames?: string;
  roles?: string;
  rank?: string;
  languages?: string;
  tournamentHistory?: string;
  aboutMe?: string;
  lookingForTeam: boolean;
  avatarUrl?: string;
}

interface SeedCreatorProfile {
  userId: number;
  creatorName: string;
  primaryGame: string;
  contentTypes: string;
  youtubeUrl?: string;
  twitchUrl?: string;
  tiktokUrl?: string;
  followerCounts?: any;
  aboutMe?: string;
  avatarUrl?: string;
}

interface SeedOrganizationProfile {
  userId: number;
  orgName: string;
  logoUrl?: string;
  region: string;
  games: string;
  description?: string;
  websiteUrl?: string;
  contactEmail?: string;
}

const seedUsers: SeedUser[] = [
  // Players
  {
    name: 'Alex "ProGamer" Johnson',
    email: 'alex.johnson@example.com',
    password: 'password123',
    role: 'player'
  },
  {
    name: 'Sarah "Sniper" Chen',
    email: 'sarah.chen@example.com',
    password: 'password123',
    role: 'player'
  },
  {
    name: 'Marcus "Tank" Williams',
    email: 'marcus.williams@example.com',
    password: 'password123',
    role: 'player'
  },
  {
    name: 'Emma "Flash" Rodriguez',
    email: 'emma.rodriguez@example.com',
    password: 'password123',
    role: 'player'
  },
  
  // Creators
  {
    name: 'Jake "StreamKing" Miller',
    email: 'jake.miller@example.com',
    password: 'password123',
    role: 'creator'
  },
  {
    name: 'Luna "GameQueen" Davis',
    email: 'luna.davis@example.com',
    password: 'password123',
    role: 'creator'
  },
  {
    name: 'Tyler "ContentMaster" Brown',
    email: 'tyler.brown@example.com',
    password: 'password123',
    role: 'creator'
  },
  
  // Organizations
  {
    name: 'Team Velocity Esports',
    email: 'contact@teamvelocity.com',
    password: 'password123',
    role: 'organization'
  },
  {
    name: 'Phoenix Gaming',
    email: 'info@phoenixgaming.com',
    password: 'password123',
    role: 'organization'
  },
  {
    name: 'Apex Legends Academy',
    email: 'recruitment@apexacademy.com',
    password: 'password123',
    role: 'organization'
  },
  
  // Viewers
  {
    name: 'John Doe',
    email: 'john.doe@example.com',
    password: 'password123',
    role: 'viewer'
  },
  {
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    password: 'password123',
    role: 'viewer'
  }
];

const seedPlayerProfiles: Omit<SeedPlayerProfile, 'userId'>[] = [
  {
    gamerTag: 'ProGamer',
    region: 'NA',
    primaryGame: 'Valorant',
    otherGames: 'CS2, Overwatch 2',
    roles: 'IGL, Entry Fragger',
    rank: 'Immortal 3',
    languages: 'English, Spanish',
    tournamentHistory: 'VCT Challengers 2023 - Top 8, Multiple regional tournaments winner',
    aboutMe: 'Competitive FPS player with 5+ years of experience. Looking to join a professional team.',
    lookingForTeam: true,
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'
  },
  {
    gamerTag: 'Sniper',
    region: 'EU',
    primaryGame: 'CS2',
    otherGames: 'Valorant, Apex Legends',
    roles: 'AWPer, Support',
    rank: 'Global Elite',
    languages: 'English, Mandarin',
    tournamentHistory: 'ESL Pro League participant, FACEIT Level 10',
    aboutMe: 'Precision shooter specializing in long-range eliminations. Team player with strong communication.',
    lookingForTeam: true,
    avatarUrl: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150'
  },
  {
    gamerTag: 'Tank',
    region: 'NA',
    primaryGame: 'Overwatch 2',
    otherGames: 'Valorant, Apex Legends',
    roles: 'Main Tank, Shot Caller',
    rank: 'Grandmaster',
    languages: 'English',
    tournamentHistory: 'Overwatch Contenders Season 3 - Semi-finalist',
    aboutMe: 'Experienced tank player with leadership skills. Great at coordinating team strategies.',
    lookingForTeam: false,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
  },
  {
    gamerTag: 'Flash',
    region: 'SA',
    primaryGame: 'Apex Legends',
    otherGames: 'Valorant, Fortnite',
    roles: 'Entry, Fragger',
    rank: 'Predator',
    languages: 'English, Portuguese, Spanish',
    tournamentHistory: 'ALGS Championship participant, Multiple regional wins',
    aboutMe: 'Fast-paced aggressive player with excellent movement mechanics. Trilingual communication.',
    lookingForTeam: true,
    avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150'
  }
];

const seedCreatorProfiles: Omit<SeedCreatorProfile, 'userId'>[] = [
  {
    creatorName: 'StreamKing',
    primaryGame: 'Valorant',
    contentTypes: 'Live Streams, Tutorials, Highlights',
    youtubeUrl: 'https://youtube.com/@streamking',
    twitchUrl: 'https://twitch.tv/streamking',
    tiktokUrl: 'https://tiktok.com/@streamking',
    followerCounts: {
      youtube: 125000,
      twitch: 45000,
      tiktok: 89000
    },
    aboutMe: 'Professional Valorant content creator focusing on educational gameplay and entertainment.',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150'
  },
  {
    creatorName: 'GameQueen',
    primaryGame: 'League of Legends',
    contentTypes: 'Gameplay Videos, Reviews, Tutorials',
    youtubeUrl: 'https://youtube.com/@gamequeen',
    twitchUrl: 'https://twitch.tv/gamequeen',
    followerCounts: {
      youtube: 89000,
      twitch: 32000,
      tiktok: 156000
    },
    aboutMe: 'Gaming content creator specializing in MOBA games and game reviews.',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150'
  },
  {
    creatorName: 'ContentMaster',
    primaryGame: 'Fortnite',
    contentTypes: 'Highlights, Tutorials, Live Streams',
    youtubeUrl: 'https://youtube.com/@contentmaster',
    twitchUrl: 'https://twitch.tv/contentmaster',
    tiktokUrl: 'https://tiktok.com/@contentmaster',
    followerCounts: {
      youtube: 67000,
      twitch: 28000,
      tiktok: 234000
    },
    aboutMe: 'Multi-platform content creator with focus on battle royale games and creative content.',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150'
  }
];

const seedOrganizationProfiles: Omit<SeedOrganizationProfile, 'userId'>[] = [
  {
    orgName: 'Team Velocity Esports',
    logoUrl: 'https://images.unsplash.com/photo-1614680376573-df3480f0c6ff?w=150',
    region: 'NA',
    games: 'Valorant, CS2, Overwatch 2',
    description: 'Professional esports organization competing in multiple FPS titles. We focus on developing talent and achieving excellence in competitive gaming.',
    websiteUrl: 'https://teamvelocity.com',
    contactEmail: 'recruitment@teamvelocity.com'
  },
  {
    orgName: 'Phoenix Gaming',
    logoUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=150',
    region: 'EU',
    games: 'League of Legends, Valorant, Rocket League',
    description: 'Rising esports organization with teams across multiple competitive titles. We believe in nurturing upcoming talent.',
    websiteUrl: 'https://phoenixgaming.gg',
    contactEmail: 'info@phoenixgaming.gg'
  },
  {
    orgName: 'Apex Legends Academy',
    logoUrl: 'https://images.unsplash.com/photo-1551698618-1dfe5d97d256?w=150',
    region: 'Global',
    games: 'Apex Legends, Valorant',
    description: 'Specialized academy focusing on battle royale esports. We provide coaching and competitive opportunities.',
    websiteUrl: 'https://apexacademy.pro',
    contactEmail: 'academy@apexacademy.pro'
  }
];

async function checkExistingData(): Promise<boolean> {
  try {
    const result = await pool.query('SELECT COUNT(*) FROM users');
    const userCount = parseInt(result.rows[0].count);
    return userCount > 0;
  } catch (error) {
    console.error('Error checking existing data:', error);
    return false;
  }
}

async function seedDatabase(): Promise<void> {
  const client = await pool.connect();
  
  try {
    console.log('🌱 Starting database seeding...');
    
    // Check if data already exists
    const hasData = await checkExistingData();
    if (hasData) {
      console.log('📊 Database already contains data. Skipping seed to prevent duplicates.');
      console.log('💡 To re-seed, please clear the database first.');
      return;
    }
    
    await client.query('BEGIN');
    
    // Seed users
    console.log('👥 Seeding users...');
    const userIds: number[] = [];
    
    for (const user of seedUsers) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      const result = await client.query(
        'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
        [user.name, user.email, hashedPassword, user.role]
      );
      userIds.push(result.rows[0].id);
      console.log(`  ✅ Created user: ${user.name} (${user.role})`);
    }
    
    // Seed player profiles
    console.log('🎮 Seeding player profiles...');
    let playerIndex = 0;
    for (let i = 0; i < userIds.length; i++) {
      if (seedUsers[i].role === 'player') {
        const profile = seedPlayerProfiles[playerIndex];
        await client.query(`
          INSERT INTO player_profiles (
            user_id, gamer_tag, region, primary_game, other_games, roles, rank,
            languages, tournament_history, about_me, looking_for_team, avatar_url
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        `, [
          userIds[i], profile.gamerTag, profile.region, profile.primaryGame,
          profile.otherGames, profile.roles, profile.rank, profile.languages,
          profile.tournamentHistory, profile.aboutMe, profile.lookingForTeam, profile.avatarUrl
        ]);
        console.log(`  ✅ Created player profile: ${profile.gamerTag}`);
        playerIndex++;
      }
    }
    
    // Seed creator profiles
    console.log('📹 Seeding creator profiles...');
    let creatorIndex = 0;
    for (let i = 0; i < userIds.length; i++) {
      if (seedUsers[i].role === 'creator') {
        const profile = seedCreatorProfiles[creatorIndex];
        await client.query(`
          INSERT INTO creator_profiles (
            user_id, creator_name, primary_game, content_types, youtube_url,
            twitch_url, tiktok_url, follower_counts, about_me, avatar_url
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `, [
          userIds[i], profile.creatorName, profile.primaryGame, profile.contentTypes,
          profile.youtubeUrl, profile.twitchUrl, profile.tiktokUrl,
          JSON.stringify(profile.followerCounts), profile.aboutMe, profile.avatarUrl
        ]);
        console.log(`  ✅ Created creator profile: ${profile.creatorName}`);
        creatorIndex++;
      }
    }
    
    // Seed organization profiles
    console.log('🏢 Seeding organization profiles...');
    let orgIndex = 0;
    for (let i = 0; i < userIds.length; i++) {
      if (seedUsers[i].role === 'organization') {
        const profile = seedOrganizationProfiles[orgIndex];
        await client.query(`
          INSERT INTO organization_profiles (
            user_id, org_name, logo_url, region, games, description, website_url, contact_email
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [
          userIds[i], profile.orgName, profile.logoUrl, profile.region,
          profile.games, profile.description, profile.websiteUrl, profile.contactEmail
        ]);
        console.log(`  ✅ Created organization profile: ${profile.orgName}`);
        orgIndex++;
      }
    }
    
    // Seed portfolio items
    console.log('📁 Seeding portfolio items...');
    const portfolioItems = [
      {
        userId: userIds[0], // ProGamer
        type: 'video',
        title: 'Valorant Ace Clutch - Immortal Ranked',
        description: 'Amazing 1v5 clutch in Immortal ranked match on Bind',
        mediaUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        game: 'Valorant'
      },
      {
        userId: userIds[0], // ProGamer
        type: 'image',
        title: 'Tournament Victory Screenshot',
        description: 'Victory screen from regional tournament finals',
        mediaUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800',
        game: 'Valorant'
      },
      {
        userId: userIds[1], // Sniper
        type: 'video',
        title: 'CS2 AWP Highlights Montage',
        description: 'Best AWP shots compilation from recent matches',
        mediaUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        game: 'CS2'
      },
      {
        userId: userIds[4], // StreamKing
        type: 'video',
        title: 'Valorant Guide: Crosshair Placement',
        description: 'Educational video on proper crosshair placement techniques',
        mediaUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        game: 'Valorant'
      },
      {
        userId: userIds[5], // GameQueen
        type: 'video',
        title: 'League of Legends Champion Review',
        description: 'In-depth review of the latest champion release',
        mediaUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        game: 'League of Legends'
      }
    ];
    
    for (const item of portfolioItems) {
      await client.query(`
        INSERT INTO portfolio_items (user_id, type, title, description, media_url, game)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [item.userId, item.type, item.title, item.description, item.mediaUrl, item.game]);
      console.log(`  ✅ Created portfolio item: ${item.title}`);
    }
    
    // Seed posts
    console.log('📝 Seeding posts...');
    const posts = [
      {
        authorId: userIds[0], // ProGamer
        type: 'update',
        title: 'Just hit Immortal 3!',
        body: 'Finally reached Immortal 3 after grinding for months! The key was improving my crosshair placement and game sense. Ready to push for Radiant next season! 🎯',
        mediaUrl: null,
        targetRole: null,
        game: 'Valorant',
        region: null
      },
      {
        authorId: userIds[4], // StreamKing
        type: 'update',
        title: 'New Valorant Guide Series Coming Soon',
        body: 'Working on a comprehensive guide series covering everything from basics to advanced strategies. First episode drops next week! What topics would you like me to cover?',
        mediaUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800',
        targetRole: null,
        game: 'Valorant',
        region: null
      },
      {
        authorId: userIds[7], // Team Velocity
        type: 'recruitment',
        title: 'Looking for Valorant IGL - Team Velocity',
        body: 'Team Velocity is seeking an experienced In-Game Leader for our Valorant roster. Must have Immortal+ rank and tournament experience. We offer competitive salary, coaching, and tournament opportunities.',
        mediaUrl: null,
        targetRole: 'IGL',
        game: 'Valorant',
        region: 'NA'
      },
      {
        authorId: userIds[8], // Phoenix Gaming
        type: 'recruitment',
        title: 'Phoenix Gaming Academy - Multiple Positions Open',
        body: 'We are expanding our academy program! Looking for talented players in League of Legends (Mid, ADC) and Valorant (Duelist, Controller). Great opportunity for upcoming talent to develop professionally.',
        mediaUrl: null,
        targetRole: 'Multiple',
        game: 'League of Legends',
        region: 'EU'
      },
      {
        authorId: userIds[5], // GameQueen
        type: 'update',
        title: 'Streaming Schedule Update',
        body: 'New streaming schedule! Will be live Monday-Friday 6-10 PM EST playing League of Legends ranked and reviewing viewer gameplay. Come hang out! 🎮',
        mediaUrl: null,
        targetRole: null,
        game: 'League of Legends',
        region: null
      }
    ];
    
    for (const post of posts) {
      await client.query(`
        INSERT INTO posts (author_id, type, title, body, media_url, target_role, game, region)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [post.authorId, post.type, post.title, post.body, post.mediaUrl, post.targetRole, post.game, post.region]);
      console.log(`  ✅ Created post: ${post.title}`);
    }
    
    // Seed shortlists
    console.log('📋 Seeding shortlists...');
    const orgUserIds = userIds.filter((_, index) => seedUsers[index].role === 'organization');
    const playerUserIds = userIds.filter((_, index) => seedUsers[index].role === 'player');
    const creatorUserIds = userIds.filter((_, index) => seedUsers[index].role === 'creator');
    
    const shortlists = [
      {
        orgUserId: orgUserIds[0], // Team Velocity
        name: 'Valorant Prospects 2024',
        members: [playerUserIds[0], playerUserIds[1]] // ProGamer, Sniper
      },
      {
        orgUserId: orgUserIds[1], // Phoenix Gaming
        name: 'Content Creator Partners',
        members: [creatorUserIds[0], creatorUserIds[1]] // StreamKing, GameQueen
      },
      {
        orgUserId: orgUserIds[2], // Apex Academy
        name: 'Battle Royale Talent',
        members: [playerUserIds[3]] // Flash
      }
    ];
    
    for (const shortlist of shortlists) {
      const result = await client.query(
        'INSERT INTO shortlists (org_user_id, name) VALUES ($1, $2) RETURNING id',
        [shortlist.orgUserId, shortlist.name]
      );
      const shortlistId = result.rows[0].id;
      console.log(`  ✅ Created shortlist: ${shortlist.name}`);
      
      // Add members to shortlist
      for (const memberId of shortlist.members) {
        await client.query(
          'INSERT INTO shortlist_members (shortlist_id, user_id) VALUES ($1, $2)',
          [shortlistId, memberId]
        );
        console.log(`    ➕ Added member to shortlist`);
      }
    }
    
    await client.query('COMMIT');
    console.log('✅ Database seeding completed successfully!');
    console.log(`
📊 Seeded Data Summary:
  - ${seedUsers.length} users (${seedUsers.filter(u => u.role === 'player').length} players, ${seedUsers.filter(u => u.role === 'creator').length} creators, ${seedUsers.filter(u => u.role === 'organization').length} organizations, ${seedUsers.filter(u => u.role === 'viewer').length} viewers)
  - ${seedPlayerProfiles.length} player profiles
  - ${seedCreatorProfiles.length} creator profiles  
  - ${seedOrganizationProfiles.length} organization profiles
  - ${portfolioItems.length} portfolio items
  - ${posts.length} posts
  - ${shortlists.length} shortlists with members
    `);
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Run the seed function if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Seeding process completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

export { seedDatabase };