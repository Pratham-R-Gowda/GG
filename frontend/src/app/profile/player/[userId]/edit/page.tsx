'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { PlayerProfileFormData } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import TagInput from '@/components/ui/TagInput';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import { Controller } from 'react-hook-form';

const playerProfileSchema = z.object({
  gamerTag: z.string().min(1, 'Gamer tag is required').max(100, 'Gamer tag is too long'),
  region: z.string().optional(),
  primaryGame: z.string().optional(),
  games: z.array(z.string()).optional(),
  roles: z.array(z.string()).optional(),
  rank: z.string().optional(),
  languages: z.array(z.string()).optional(),
  tournamentHistory: z.string().optional(),
  aboutMe: z.string().optional(),
  lookingForTeam: z.boolean().default(false),
  avatarUrl: z.string().url().optional().or(z.literal('')),
});

const regionOptions = [
  { value: 'NA', label: 'North America' },
  { value: 'EU', label: 'Europe' },
  { value: 'Asia', label: 'Asia' },
  { value: 'OCE', label: 'Oceania' },
  { value: 'SA', label: 'South America' },
  { value: 'Global', label: 'Global' },
];

const gameOptions = [
  { value: 'Valorant', label: 'Valorant' },
  { value: 'League of Legends', label: 'League of Legends' },
  { value: 'CS2', label: 'Counter-Strike 2' },
  { value: 'Overwatch 2', label: 'Overwatch 2' },
  { value: 'Apex Legends', label: 'Apex Legends' },
  { value: 'Rocket League', label: 'Rocket League' },
  { value: 'Fortnite', label: 'Fortnite' },
  { value: 'Call of Duty', label: 'Call of Duty' },
  { value: 'Other', label: 'Other' },
];

export default function EditPlayerProfilePage() {
  const router = useRouter();
  const params = useParams();
  const userId = params.userId as string;
  
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PlayerProfileFormData>({
    resolver: zodResolver(playerProfileSchema),
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoadingProfile(true);
        const response = await api.get(`/api/profiles/player/${userId}`);
        
        if (response.data?.profile) {
          const profile = response.data.profile;
          reset({
            gamerTag: profile.gamerTag || '',
            region: profile.region || '',
            primaryGame: profile.primaryGame || '',
            games: profile.games || [],
            roles: profile.roles || [],
            rank: profile.rank || '',
            languages: profile.languages || [],
            tournamentHistory: profile.tournamentHistory || '',
            aboutMe: profile.aboutMe || '',
            lookingForTeam: profile.lookingForTeam || false,
            avatarUrl: profile.avatarUrl || '',
          });
        }
      } catch (error: any) {
        console.error('Error fetching profile:', error);
        toast.error('Failed to load profile data');
        router.push(`/profile/player/${userId}`);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    if (userId) {
      fetchProfile();
    }
  }, [userId, reset, router]);

  const onSubmit = async (data: PlayerProfileFormData) => {
    setIsLoading(true);
    try {
      const response = await api.put(`/api/profiles/player/${userId}`, data);

      if (response.data?.profile) {
        toast.success('Profile updated successfully!');
        router.push(`/profile/player/${userId}`);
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
    router.push(`/profile/player/${userId}`);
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
              <h1 className="text-3xl font-extrabold text-white">Edit Player Profile</h1>
              <p className="mt-2 text-gray-400">
                Update your gaming information and achievements
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-gray-800 p-8 rounded-lg">
              {/* Gamer Tag */}
              <Input
                {...register('gamerTag')}
                label="Gamer Tag *"
                placeholder="Enter your gamer tag"
                error={errors.gamerTag?.message}
              />

              {/* Region */}
              <Select
                {...register('region')}
                label="Region"
                placeholder="Select your region"
                options={regionOptions}
                error={errors.region?.message}
              />

              {/* Primary Game */}
              <Select
                {...register('primaryGame')}
                label="Primary Game"
                placeholder="Select your main game"
                options={gameOptions}
                error={errors.primaryGame?.message}
              />

              {/* Other Games */}
              <Controller
                control={control}
                name="games"
                render={({ field }) => (
                  <TagInput
                    value={field.value || []}
                    onChange={field.onChange}
                    label="Other Games"
                    placeholder="Press enter to add games"
                    error={errors.games?.message}
                  />
                )}
              />

              {/* Roles */}
              <Controller
                control={control}
                name="roles"
                render={({ field }) => (
                  <TagInput
                    value={field.value || []}
                    onChange={field.onChange}
                    label="Roles/Positions"
                    placeholder="e.g. IGL, Entry Fragger, Support"
                    error={errors.roles?.message}
                  />
                )}
              />

              {/* Rank */}
              <Input
                {...register('rank')}
                label="Current Rank"
                placeholder="e.g., Immortal 3, Diamond 2"
                error={errors.rank?.message}
              />

              {/* Languages */}
              <Controller
                control={control}
                name="languages"
                render={({ field }) => (
                  <TagInput
                    value={field.value || []}
                    onChange={field.onChange}
                    label="Languages"
                    placeholder="Press enter to add languages"
                    error={errors.languages?.message}
                  />
                )}
              />

              {/* Tournament History */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Tournament History
                </label>
                <textarea
                  {...register('tournamentHistory')}
                  rows={4}
                  className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Describe your tournament experience and achievements..."
                />
                {errors.tournamentHistory && (
                  <p className="mt-1 text-sm text-red-400">{errors.tournamentHistory.message}</p>
                )}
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
                  placeholder="Tell us about yourself, your gaming journey, and goals..."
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

              {/* Looking for Team */}
              <div className="flex items-center">
                <input
                  {...register('lookingForTeam')}
                  type="checkbox"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 rounded bg-gray-800"
                />
                <label className="ml-2 block text-sm text-gray-300">
                  I'm currently looking for a team
                </label>
              </div>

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