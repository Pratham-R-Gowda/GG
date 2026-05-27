'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';

const recruitmentPostSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title is too long'),
  body: z.string().min(1, 'Job description is required'),
  game: z.string().min(1, 'Game is required'),
  targetRole: z.enum(['player', 'creator'], { required_error: 'Target role is required' }),
  region: z.string().min(1, 'Region is required'),
  mediaUrl: z.string().url().optional().or(z.literal('')),
});

interface RecruitmentPostFormData {
  title: string;
  body: string;
  game: string;
  targetRole: 'player' | 'creator';
  region: string;
  mediaUrl?: string;
}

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

const targetRoleOptions = [
  { value: 'player', label: 'Player' },
  { value: 'creator', label: 'Creator' },
];

const regionOptions = [
  { value: 'NA', label: 'North America' },
  { value: 'EU', label: 'Europe' },
  { value: 'Asia', label: 'Asia' },
  { value: 'OCE', label: 'Oceania' },
  { value: 'SA', label: 'South America' },
  { value: 'Global', label: 'Global' },
];

export default function CreateRecruitmentPostPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<RecruitmentPostFormData>({
    resolver: zodResolver(recruitmentPostSchema),
  });

  const watchedValues = watch();

  const onSubmit = async (data: RecruitmentPostFormData) => {
    setIsLoading(true);
    try {
      const postData = {
        ...data,
        type: 'recruitment' as const,
      };

      const response = await api.post('/api/posts', postData);

      if (response.data?.post) {
        toast.success('Recruitment post created successfully!');
        router.push('/feed');
      }
    } catch (error: any) {
      console.error('Post creation error:', error);
      const message = error.response?.data?.error || 'Failed to create recruitment post';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push('/feed');
  };

  return (
    <ProtectedRoute allowedRoles={['organization']}>
      <Layout>
        <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-extrabold text-white">Post Recruitment Opportunity</h1>
              <p className="mt-2 text-gray-400">
                Find the perfect talent for your organization
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-gray-800 p-8 rounded-lg">
              {/* Title */}
              <Input
                {...register('title')}
                label="Position Title *"
                placeholder="e.g., Looking for Valorant IGL, Content Creator Wanted"
                error={errors.title?.message}
              />

              {/* Game */}
              <Select
                {...register('game')}
                label="Game *"
                placeholder="Select the game"
                options={gameOptions}
                error={errors.game?.message}
              />

              {/* Target Role */}
              <Select
                {...register('targetRole')}
                label="Looking For *"
                placeholder="Select target role"
                options={targetRoleOptions}
                error={errors.targetRole?.message}
              />

              {/* Region */}
              <Select
                {...register('region')}
                label="Region *"
                placeholder="Select region"
                options={regionOptions}
                error={errors.region?.message}
              />

              {/* Job Description */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Job Description *
                </label>
                <textarea
                  {...register('body')}
                  rows={8}
                  className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Describe the position, requirements, what you're looking for, team culture, compensation (if applicable), and how to apply..."
                />
                {errors.body && (
                  <p className="mt-1 text-sm text-red-400">{errors.body.message}</p>
                )}
              </div>

              {/* Media URL */}
              <Input
                {...register('mediaUrl')}
                label="Team Logo/Image URL"
                placeholder="https://example.com/team-logo.png"
                error={errors.mediaUrl?.message}
                helperText="Optional: Add your team logo or promotional image"
              />

              {/* Post Preview */}
              <div className="bg-gray-700 rounded-lg p-4 border-l-4 border-green-500">
                <h3 className="text-sm font-medium text-green-400 mb-2">Preview</h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-xs text-green-400">
                    <span className="px-2 py-1 bg-green-500/20 rounded">RECRUITMENT</span>
                    {watchedValues.game && <span>🎮 {watchedValues.game}</span>}
                    {watchedValues.targetRole && <span>👤 {watchedValues.targetRole}</span>}
                    {watchedValues.region && <span>📍 {watchedValues.region}</span>}
                  </div>
                  <div className="text-white font-medium">
                    {watchedValues.title || 'Position Title'}
                  </div>
                  <div className="text-gray-300 text-sm">
                    {watchedValues.body ? 
                      (watchedValues.body.length > 150 ? 
                        watchedValues.body.substring(0, 150) + '...' : 
                        watchedValues.body
                      ) : 
                      'Job description will appear here...'
                    }
                  </div>
                  <div className="text-xs text-gray-400">
                    Posted by Your Organization • Just now
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4 pt-6">
                <Button
                  type="submit"
                  isLoading={isLoading}
                  className="flex-1"
                  size="lg"
                >
                  {isLoading ? 'Publishing...' : 'Publish Job Posting'}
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

            {/* Tips */}
            <div className="mt-8 bg-green-900/20 border border-green-500/30 rounded-lg p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-green-400">
                    Tips for Effective Recruitment Posts
                  </h3>
                  <div className="mt-2 text-sm text-green-300">
                    <ul className="list-disc list-inside space-y-1">
                      <li>Be specific about the role and requirements</li>
                      <li>Mention your team's achievements and goals</li>
                      <li>Include information about practice schedules</li>
                      <li>Specify how candidates should apply</li>
                      <li>Be clear about compensation if applicable</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}