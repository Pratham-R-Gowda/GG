'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/authContext';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { User, PlayerProfile, PortfolioItem } from '@/types';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Layout from '@/components/Layout';
import PortfolioGrid from '@/components/portfolio/PortfolioGrid';
import AddPortfolioItemModal from '@/components/portfolio/AddPortfolioItemModal';
import EditPortfolioItemModal from '@/components/portfolio/EditPortfolioItemModal';

interface PlayerProfileData {
  user: User;
  profile: PlayerProfile;
  portfolioItems: PortfolioItem[];
}

export default function PlayerProfilePage() {
  const { user: sessionUser } = useAuth();
  const params = useParams();
  const userId = params.userId as string;
  
  const [profileData, setProfileData] = useState<PlayerProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItem | null>(null);

  const currentUser = sessionUser as User | undefined;
  const isOwner = currentUser?.id === userId;

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const [profileResponse, portfolioResponse] = await Promise.all([
        api.get(`/api/profiles/player/${userId}`),
        api.get(`/api/portfolio/user/${userId}`)
      ]);

      setProfileData({
        user: profileResponse.data.user,
        profile: profileResponse.data.profile,
        portfolioItems: portfolioResponse.data.portfolioItems || [],
      });
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      setError(error.response?.data?.error || 'Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchProfile();
    }
  }, [userId]);

  const handleEditItem = (item: PortfolioItem) => {
    setEditingItem(item);
    setIsEditModalOpen(true);
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      await api.delete(`/api/portfolio/${itemId}`);
      toast.success('Portfolio item deleted successfully!');
      fetchProfile(); // Refresh the profile data
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error('Failed to delete portfolio item');
    }
  };

  const handlePortfolioSuccess = () => {
    fetchProfile(); // Refresh the profile data
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <LoadingSpinner size="lg" className="text-blue-500 mx-auto mb-4" />
            <p className="text-gray-400">Loading profile...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !profileData) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-4">Profile Not Found</h1>
            <p className="text-gray-400 mb-6">{error || 'This profile does not exist.'}</p>
            <Link href="/feed">
              <Button>Back to Feed</Button>
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const { user, profile, portfolioItems } = profileData;

  return (
    <Layout>
      <div className="min-h-screen bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Profile Header */}
          <div className="bg-gray-800 rounded-lg p-8 mb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
              <div className="flex items-center space-x-6 mb-6 md:mb-0">
                {/* Avatar */}
                <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.gamerTag}
                      className="w-24 h-24 rounded-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-bold text-white">
                      {profile.gamerTag.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Basic Info */}
                <div>
                  <h1 className="text-3xl font-bold text-white mb-2">{profile.gamerTag}</h1>
                  <p className="text-lg text-gray-300 mb-1">{user.name}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-400">
                    {profile.region && <span>📍 {profile.region}</span>}
                    {profile.primaryGame && <span>🎮 {profile.primaryGame}</span>}
                    {profile.rank && <span>🏆 {profile.rank}</span>}
                  </div>
                  {profile.lookingForTeam && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 mt-2">
                      🔍 Looking for Team
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                {isOwner && (
                  <Link href={`/profile/player/${userId}/edit`}>
                    <Button>Edit Profile</Button>
                  </Link>
                )}
                {!isOwner && currentUser?.role === 'organization' && (
                  <Button variant="outline">Add to Shortlist</Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Profile Details */}
            <div className="lg:col-span-1 space-y-6">
              {/* About */}
              {profile.aboutMe && (
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-white mb-4">About</h2>
                  <p className="text-gray-300 whitespace-pre-wrap">{profile.aboutMe}</p>
                </div>
              )}

              {/* Gaming Info */}
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Gaming Info</h2>
                <div className="space-y-3">
                  {profile.primaryGame && (
                    <div>
                      <span className="text-gray-400">Primary Game:</span>
                      <span className="text-white ml-2">{profile.primaryGame}</span>
                    </div>
                  )}
                  {profile.games && profile.games.length > 0 && (
                    <div>
                      <span className="text-gray-400">Other Games:</span>
                      <span className="text-white ml-2">{profile.games.join(', ')}</span>
                    </div>
                  )}
                  {profile.roles && profile.roles.length > 0 && (
                    <div>
                      <span className="text-gray-400">Roles:</span>
                      <span className="text-white ml-2">{profile.roles.join(', ')}</span>
                    </div>
                  )}
                  {profile.rank && (
                    <div>
                      <span className="text-gray-400">Current Rank:</span>
                      <span className="text-white ml-2">{profile.rank}</span>
                    </div>
                  )}
                  {profile.languages && profile.languages.length > 0 && (
                    <div>
                      <span className="text-gray-400">Languages:</span>
                      <span className="text-white ml-2">{profile.languages.join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Tournament History */}
              {profile.tournamentHistory && (
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-white mb-4">Tournament History</h2>
                  <p className="text-gray-300 whitespace-pre-wrap">{profile.tournamentHistory}</p>
                </div>
              )}
            </div>

            {/* Right Column - Portfolio */}
            <div className="lg:col-span-2">
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-white">Portfolio</h2>
                  {isOwner && (
                    <Button size="sm" onClick={() => setIsAddModalOpen(true)}>
                      Add Item
                    </Button>
                  )}
                </div>

                <PortfolioGrid
                  items={portfolioItems}
                  isOwner={isOwner}
                  onEdit={handleEditItem}
                  onDelete={handleDeleteItem}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Portfolio Modals */}
        <AddPortfolioItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={handlePortfolioSuccess}
        />

        <EditPortfolioItemModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingItem(null);
          }}
          onSuccess={handlePortfolioSuccess}
          item={editingItem}
        />
      </div>
    </Layout>
  );
}