'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { CreatorProfileFormData } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';

const creatorProfileSchema = z.object({
  creatorName: z.string().min(1, 'Creator name is required').max(100, 'Creator name is too long'),
  primaryGame: z.string().optional(),
  contentTypes: z.string().optional(),
  youtubeUrl: z.string().url().optional().or(z.literal('')),
  twitchUrl: z.string().url().optional().or(z.literal('')),
  tiktokUrl: z.string().url().optional().or(z.literal('')),
  followerCounts: z.object({
    youtube: z.number().optional(),
    twitch: z.number().optional(),
    tiktok: z.number().optional(),
  }).optional(),
  aboutMe: z.string().optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
});

const gameOptions = [
  { value: 'Valorant', label: 'Valorant' },
  { value: 'League of Legends', label: 'League of Legends' },
  { value: 'CS2', label: 'Counter-Strike 2' },
  { value: 'Overwatch 2', label: 'Overwatch 2' },
  { value: 'Apex Legends', label: 'Apex Legends' },
  { value: 'Rocket League', label: 'Rocket League' },
  { value: 'Fortnite', label: 'Fortnite' },
  { value: 'Call of Duty', label: 'Call of Duty' },
  { value: 'Variety', label: 'Variety Gaming' },
  { value: 'Other', label: 'Other' },
];

export default function EditCreatorProfilePage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.userId as string;
  
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreatorProfileFormData>({
    resolver: zodResolver(creatorProfileSchema),
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoadingProfile(true);
        const response = await api.get(`/api/profiles/creator/${userId}`);
        
        if (response.data?.profile) {
          const profile = response.data.profile;
          reset({
            creatorName: profile.creatorName || '',
            primaryGame: profile.primaryGame || '',
            contentTypes: profile.contentTypes || '',
            youtubeUrl: profile.youtubeUrl || '',
            twitchUrl: profile.twitchUrl || '',
            tiktokUrl: profile.tiktokUrl || '',
            followerCounts: {
              youtube: profile.followerCounts?.youtube || undefined,
              twitch: profile.followerCounts?.twitch || undefined,
              tiktok: profile.followerCounts?.tiktok || undefined,
            },
            aboutMe: profile.aboutMe || '',
            avatarUrl: profile.avatarUrl || '',
          });
        }
      } catch (error: any) {
        console.error('Error fetching profile:', error);
        toast.error('Failed to load profile data');
        router.push(`/profile/creator/${userId}`);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    if (userId) {
      fetchProfile();
    }
  }, [userId, reset, router]);

  const onSubmit = async (data: CreatorProfileFormData) => {
    setIsLoading(true);
    try {
      // Process follower counts
      const followerCounts = {
        youtube: data.followerCounts?.youtube || undefined,
        twitch: data.followerCounts?.twitch || undefined,
        tiktok: data.followerCounts?.tiktok || undefined,
      };

      const profileData = {
        ...data,
        followerCounts: Object.values(followerCounts).some(count => count !== undefined) 
          ? followerCounts 
          : undefined,
      };

      const response = await api.put(`/api/profiles/creator/${userId}`, profileData);

      if (response.data?.profile) {
        toast.success('Profile updated successfully!');
        router.push(`/profile/creator/${userId}`);
      }
    } catch (error: any) {
      console.error('Profile update error:', error);
      const message = error.response?.data?.error || 'Failed to update profile';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push(`/profile/creator/${userId}`);
  };

  if (isLoadingProfile) {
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

  return (
    <ProtectedRoute>
      <Layout>
        <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-extrabold text-white">Edit Creator Profile</h1>
              <p className="mt-2 text-gray-400">
                Update your content creation information
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-gray-800 p-8 rounded-lg">
              {/* Creator Name */}
              <Input
                {...register('creatorName')}
                label="Creator Name *"
                placeholder="Enter your creator/channel name"
                error={errors.creatorName?.message}
              />

              {/* Primary Game */}
              <Select
                {...register('primaryGame')}
                label="Primary Game"
                placeholder="Select your main game focus"
                options={gameOptions}
                error={errors.primaryGame?.message}
              />

              {/* Content Types */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Content Types
                </label>
                <input
                  {...register('contentTypes')}
                  className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Tutorials, Streaming, Montages"
                />
                {errors.contentTypes && (
                  <p className="mt-1 text-sm text-red-400">{errors.contentTypes.message}</p>
                )}
                <p className="mt-1 text-sm text-gray-400">
                  Describe the types of content you create (comma separated)
                </p>
              </div>

              {/* Social Media Links */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white">Social Media Links</h3>
                
                <Input
                  {...register('youtubeUrl')}
                  label="YouTube Channel"
                  placeholder="https://youtube.com/@yourchannel"
                  error={errors.youtubeUrl?.message}
                />

                <Input
                  {...register('twitchUrl')}
                  label="Twitch Channel"
                  placeholder="https://twitch.tv/yourchannel"
                  error={errors.twitchUrl?.message}
                />

                <Input
                  {...register('tiktokUrl')}
                  label="TikTok Profile"
                  placeholder="https://tiktok.com/@yourusername"
                  error={errors.tiktokUrl?.message}
                />
              </div>

              {/* Follower Counts */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white">Follower Counts (Optional)</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    {...register('followerCounts.youtube', { valueAsNumber: true })}
                    type="number"
                    label="YouTube Subscribers"
                    placeholder="0"
                    error={errors.followerCounts?.youtube?.message}
                  />

                  <Input
                    {...register('followerCounts.twitch', { valueAsNumber: true })}
                    type="number"
                    label="Twitch Followers"
                    placeholder="0"
                    error={errors.followerCounts?.twitch?.message}
                  />

                  <Input
                    {...register('followerCounts.tiktok', { valueAsNumber: true })}
                    type="number"
                    label="TikTok Followers"
                    placeholder="0"
                    error={errors.followerCounts?.tiktok?.message}
                  />
                </div>
              </div>

              {/* About Me */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  About Me
                </label>
                <textarea
                  {...register('aboutMe')}
                  rows={4}
                  className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Tell us about your content creation journey, style, and what makes you unique..."
                />
                {errors.aboutMe && (
                  <p className="mt-1 text-sm text-red-400">{errors.aboutMe.message}</p>
                )}
              </div>

              {/* Avatar URL */}
              <Input
                {...register('avatarUrl')}
                label="Avatar URL"
                placeholder="https://example.com/avatar.jpg"
                error={errors.avatarUrl?.message}
                helperText="Optional: Link to your profile picture"
              />

              {/* Action Buttons */}
              <div className="flex space-x-4 pt-6">
                <Button
                  type="submit"
                  isLoading={isLoading}
                  className="flex-1"
                  size="lg"
                >
                  {isLoading ? 'Updating...' : 'Update Profile'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  className="flex-1"
                  size="lg"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}