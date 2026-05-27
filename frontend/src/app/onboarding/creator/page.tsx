'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useAuth } from '@/lib/authContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import ProtectedRoute from '@/components/ProtectedRoute';

const creatorProfileSchema = z.object({
  creatorName: z.string().min(1, 'Creator name is required').max(100),
  primaryGame: z.string().optional(),
  youtubeUrl: z.string().url().optional().or(z.literal('')),
  twitchUrl: z.string().url().optional().or(z.literal('')),
  tiktokUrl: z.string().url().optional().or(z.literal('')),
  youtubeFollowers: z.number().min(0).optional(),
  twitchFollowers: z.number().min(0).optional(),
  tiktokFollowers: z.number().min(0).optional(),
  aboutMe: z.string().optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
});

type FormData = z.infer<typeof creatorProfileSchema>;

const gameOptions = [
  { value: 'Valorant', label: 'Valorant' },
  { value: 'League of Legends', label: 'League of Legends' },
  { value: 'CS2', label: 'Counter-Strike 2' },
  { value: 'Overwatch 2', label: 'Overwatch 2' },
  { value: 'Apex Legends', label: 'Apex Legends' },
  { value: 'Fortnite', label: 'Fortnite' },
  { value: 'Variety', label: 'Variety Gaming' },
];

const AVAILABLE_CONTENT_TYPES = [
  'Gameplay', 'Tutorials', 'Reviews', 'Live Streaming',
  'Montages', 'Commentary', 'Entertainment', 'Educational',
];

export default function CreatorOnboardingPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedContentTypes, setSelectedContentTypes] = useState<string[]>([]);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(creatorProfileSchema),
  });

  const toggleContentType = (ct: string) => {
    setSelectedContentTypes(prev =>
      prev.includes(ct) ? prev.filter(c => c !== ct) : [...prev, ct]
    );
  };

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      const response = await api.post('/api/profiles/creator', {
        ...data,
        contentTypes: selectedContentTypes,
      });

      await refreshUser();
      toast.success('Profile created successfully!');
      router.push(`/profile/creator/${response.data.user_id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['creator']}>
      <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-white">Complete Your Creator Profile</h1>
            <p className="mt-2 text-gray-400">Showcase your content and connect with your audience</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-gray-800 p-8 rounded-lg">
            <Input {...register('creatorName')} label="Creator Name *" placeholder="Your creator/channel name" error={errors.creatorName?.message} />

            <Select {...register('primaryGame')} label="Primary Game" placeholder="Select your main game" options={gameOptions} />

            {/* Content Types multi-select */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Content Types</label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_CONTENT_TYPES.map(ct => (
                  <button
                    key={ct}
                    type="button"
                    onClick={() => toggleContentType(ct)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      selectedContentTypes.includes(ct)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {ct}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Social Media Links</h3>
              <Input {...register('youtubeUrl')} label="YouTube Channel" placeholder="https://youtube.com/@yourchannel" error={errors.youtubeUrl?.message} />
              <Input {...register('twitchUrl')} label="Twitch Channel" placeholder="https://twitch.tv/yourchannel" error={errors.twitchUrl?.message} />
              <Input {...register('tiktokUrl')} label="TikTok Profile" placeholder="https://tiktok.com/@yourusername" error={errors.tiktokUrl?.message} />
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-medium text-white">Follower Counts</h3>
              <div className="grid grid-cols-3 gap-4">
                <Input
                  {...register('youtubeFollowers', { valueAsNumber: true })}
                  type="number"
                  label="YouTube"
                  placeholder="0"
                />
                <Input
                  {...register('twitchFollowers', { valueAsNumber: true })}
                  type="number"
                  label="Twitch"
                  placeholder="0"
                />
                <Input
                  {...register('tiktokFollowers', { valueAsNumber: true })}
                  type="number"
                  label="TikTok"
                  placeholder="0"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">About Me</label>
              <textarea
                {...register('aboutMe')}
                rows={4}
                className="block w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Tell us about your content creation journey..."
              />
            </div>

            <Input {...register('avatarUrl')} label="Avatar URL" placeholder="https://example.com/avatar.jpg" error={errors.avatarUrl?.message} />

            <Button type="submit" isLoading={isLoading} className="w-full" size="lg">
              {isLoading ? 'Creating Profile...' : 'Create Profile'}
            </Button>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
