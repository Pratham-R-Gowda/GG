import Link from 'next/link';
import { User, PlayerProfile, CreatorProfile, OrganizationProfile } from '@/types';

interface ProfileCardProps {
  user: User;
  profile: PlayerProfile | CreatorProfile | OrganizationProfile | null;
  showAddToShortlist?: boolean;
  onAddToShortlist?: () => void;
}

export default function ProfileCard({
  user,
  profile,
  showAddToShortlist = false,
  onAddToShortlist,
}: ProfileCardProps) {
  const getProfileLink = () => {
    return `/profile/${user.role}/${user.id}`;
  };

  const getDisplayName = () => {
    if (user.role === 'player' && profile) {
      return (profile as PlayerProfile).gamerTag || user.name;
    }
    if (user.role === 'creator' && profile) {
      return (profile as CreatorProfile).creatorName || user.name;
    }
    if (user.role === 'organization' && profile) {
      return (profile as OrganizationProfile).orgName || user.name;
    }
    return user.name;
  };

  const getSubtitle = () => {
    if (user.role === 'player' && profile) {
      const playerProfile = profile as PlayerProfile;
      return `${playerProfile.primaryGame || 'Gaming'} • ${playerProfile.region || 'Global'}`;
    }
    if (user.role === 'creator' && profile) {
      const creatorProfile = profile as CreatorProfile;
      const contentTypesDisplay = Array.isArray(creatorProfile.contentTypes)
        ? creatorProfile.contentTypes.slice(0, 2).join(', ')
        : 'Various';
      return `${creatorProfile.primaryGame || 'Content Creator'} • ${contentTypesDisplay}`;
    }
    if (user.role === 'organization' && profile) {
      const orgProfile = profile as OrganizationProfile;
      return `${orgProfile.games || 'Esports'} • ${orgProfile.region || 'Global'}`;
    }
    return user.role.charAt(0).toUpperCase() + user.role.slice(1);
  };

  const getAdditionalInfo = () => {
    if (user.role === 'player' && profile) {
      const playerProfile = profile as PlayerProfile;
      return playerProfile.rank ? `Rank: ${playerProfile.rank}` : null;
    }
    return null;
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-colors">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {/* Avatar */}
          <div className="w-12 h-12 bg-gray-700 rounded-full flex items-center justify-center mb-3">
            <span className="text-lg font-semibold text-white">
              {getDisplayName().charAt(0).toUpperCase()}
            </span>
          </div>

          {/* Name and Role */}
          <h3 className="text-lg font-semibold text-white mb-1">
            {getDisplayName()}
          </h3>
          
          <p className="text-sm text-gray-400 mb-2">
            {getSubtitle()}
          </p>

          {/* Additional Info */}
          {getAdditionalInfo() && (
            <p className="text-sm text-gray-300 mb-3">
              {getAdditionalInfo()}
            </p>
          )}

          {/* Looking for Team Badge (Players only) */}
          {user.role === 'player' && profile && (profile as PlayerProfile).lookingForTeam && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 mb-3">
              Looking for Team
            </span>
          )}

          {/* About Me Preview */}
          {profile && (profile as any).aboutMe && (
            <p className="text-sm text-gray-300 line-clamp-2 mb-3">
              {(profile as any).aboutMe}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 ml-4">
          <Link
            href={getProfileLink()}
            className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-center"
          >
            View Profile
          </Link>
          
          {showAddToShortlist && onAddToShortlist && (
            <button
              onClick={onAddToShortlist}
              className="px-3 py-1.5 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
            >
              Add to Shortlist
            </button>
          )}
        </div>
      </div>
    </div>
  );
}