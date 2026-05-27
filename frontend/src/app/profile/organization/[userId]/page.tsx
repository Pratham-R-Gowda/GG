'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import api from '@/lib/api';
import { User, OrganizationProfile, Post } from '@/types';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Layout from '@/components/Layout';

interface OrganizationProfileData {
  user: User;
  profile: OrganizationProfile;
  recruitmentPosts: Post[];
}

export default function OrganizationProfilePage() {
  const { data: session } = useSession();
  const params = useParams();
  const userId = params.userId as string;
  
  const [profileData, setProfileData] = useState<OrganizationProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentUser = session?.user as User | undefined;
  const isOwner = currentUser?.id === userId;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        const [profileResponse, postsResponse] = await Promise.all([
          api.get(`/api/profiles/organization/${userId}`),
          api.get(`/api/posts/user/${userId}`)
        ]);

        // Filter for recruitment posts only
        const recruitmentPosts = postsResponse.data.posts?.filter(
          (post: Post) => post.type === 'recruitment'
        ) || [];

        setProfileData({
          user: profileResponse.data.user,
          profile: profileResponse.data.profile,
          recruitmentPosts,
        });
      } catch (error: any) {
        console.error('Error fetching profile:', error);
        setError(error.response?.data?.error || 'Failed to load profile');
      } finally {
        setIsLoading(false);
      }
    };

    if (userId) {
      fetchProfile();
    }
  }, [userId]);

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

  const { user, profile, recruitmentPosts } = profileData;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Profile Header */}
          <div className="bg-gray-800 rounded-lg p-8 mb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
              <div className="flex items-center space-x-6 mb-6 md:mb-0">
                {/* Logo */}
                <div className="w-24 h-24 bg-gray-700 rounded-lg flex items-center justify-center">
                  {profile.logoUrl ? (
                    <img
                      src={profile.logoUrl}
                      alt={profile.orgName}
                      className="w-24 h-24 rounded-lg object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-bold text-white">
                      {profile.orgName.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Basic Info */}
                <div>
                  <h1 className="text-3xl font-bold text-white mb-2">{profile.orgName}</h1>
                  <div className="flex items-center space-x-4 text-sm text-gray-400 mb-2">
                    {profile.region && <span>📍 {profile.region}</span>}
                    {profile.games && <span>🎮 {profile.games}</span>}
                  </div>

                  {/* Contact Info */}
                  <div className="flex space-x-4">
                    {profile.websiteUrl && (
                      <a
                        href={profile.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1 text-blue-400 hover:text-blue-300"
                      >
                        <span>🌐</span>
                        <span className="text-sm">Website</span>
                      </a>
                    )}
                    {profile.contactEmail && (
                      <a
                        href={`mailto:${profile.contactEmail}`}
                        className="flex items-center space-x-1 text-green-400 hover:text-green-300"
                      >
                        <span>📧</span>
                        <span className="text-sm">Contact</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3">
                {isOwner && (
                  <>
                    <Link href={`/profile/organization/${userId}/edit`}>
                      <Button variant="outline">Edit Profile</Button>
                    </Link>
                    <Link href="/posts/create-recruitment">
                      <Button>Post Job</Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Organization Details */}
            <div className="lg:col-span-1 space-y-6">
              {/* About */}
              {profile.description && (
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-semibold text-white mb-4">About</h2>
                  <p className="text-gray-300 whitespace-pre-wrap">{profile.description}</p>
                </div>
              )}

              {/* Organization Info */}
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-xl font-semibold text-white mb-4">Organization Info</h2>
                <div className="space-y-3">
                  {profile.region && (
                    <div>
                      <span className="text-gray-400">Region:</span>
                      <span className="text-white ml-2">{profile.region}</span>
                    </div>
                  )}
                  {profile.games && (
                    <div>
                      <span className="text-gray-400">Games:</span>
                      <span className="text-white ml-2">{profile.games}</span>
                    </div>
                  )}
                  {profile.contactEmail && (
                    <div>
                      <span className="text-gray-400">Contact:</span>
                      <a 
                        href={`mailto:${profile.contactEmail}`}
                        className="text-blue-400 hover:text-blue-300 ml-2"
                      >
                        {profile.contactEmail}
                      </a>
                    </div>
                  )}
                  {profile.websiteUrl && (
                    <div>
                      <span className="text-gray-400">Website:</span>
                      <a 
                        href={profile.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-400 hover:text-blue-300 ml-2"
                      >
                        Visit Website
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Recruitment Posts */}
            <div className="lg:col-span-2">
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-semibold text-white">Open Positions</h2>
                  {isOwner && (
                    <Link href="/posts/create-recruitment">
                      <Button size="sm">Post New Position</Button>
                    </Link>
                  )}
                </div>

                {recruitmentPosts.length > 0 ? (
                  <div className="space-y-6">
                    {recruitmentPosts.map((post) => (
                      <div key={post.id} className="bg-gray-700 rounded-lg p-6 border-l-4 border-blue-500">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="text-lg font-semibold text-white">{post.title}</h3>
                          <span className="text-sm text-gray-400">{formatDate(post.createdAt)}</span>
                        </div>

                        <div className="flex items-center space-x-4 text-sm text-gray-400 mb-3">
                          {post.game && <span>🎮 {post.game}</span>}
                          {post.targetRole && <span>👤 {post.targetRole}</span>}
                          {post.region && <span>📍 {post.region}</span>}
                        </div>

                        <p className="text-gray-300 mb-4 line-clamp-3">{post.body}</p>

                        <div className="flex justify-between items-center">
                          <Link 
                            href={`/posts/${post.id}`}
                            className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                          >
                            View Details →
                          </Link>
                          {isOwner && (
                            <div className="flex space-x-3">
                              <button className="text-gray-400 hover:text-white text-sm">
                                Edit
                              </button>
                              <button className="text-red-400 hover:text-red-300 text-sm">
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">💼</div>
                    <h3 className="text-lg font-medium text-white mb-2">No Open Positions</h3>
                    <p className="text-gray-400 mb-4">
                      {isOwner 
                        ? "Start recruiting by posting your first job opening."
                        : "This organization doesn't have any open positions at the moment."
                      }
                    </p>
                    {isOwner && (
                      <Link href="/posts/create-recruitment">
                        <Button>Post Your First Position</Button>
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Actions for Organizations */}
              {isOwner && (
                <div className="bg-gray-800 rounded-lg p-6 mt-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Link href="/talent-search">
                      <Button variant="outline" className="w-full">
                        🔍 Search Talent
                      </Button>
                    </Link>
                    <Link href="/shortlists">
                      <Button variant="outline" className="w-full">
                        📋 Manage Shortlists
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}