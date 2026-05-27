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
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';

const postSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title is too long'),
  body: z.string().min(1, 'Content is required'),
  mediaUrl: z.string().url().optional().or(z.literal('')),
});

interface PostFormData {
  title: string;
  body: string;
  mediaUrl?: string;
}

export default function CreatePostPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PostFormData>({
    resolver: zodResolver(postSchema),
  });

  const onSubmit = async (data: PostFormData) => {
    setIsLoading(true);
    try {
      const postData = {
        ...data,
        type: 'update' as const,
      };

      const response = await api.post('/api/posts', postData);

      if (response.data?.post) {
        toast.success('Post created successfully!');
        router.push('/feed');
      }
    } catch (error: any) {
      console.error('Post creation error:', error);
      const message = error.response?.data?.error || 'Failed to create post';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push('/feed');
  };

  return (
    <ProtectedRoute allowedRoles={['player', 'creator']}>
      <Layout>
        <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-extrabold text-white">Create Post</h1>
              <p className="mt-2 text-gray-400">
                Share an update with the community
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-gray-800 p-8 rounded-lg">
              {/* Title */}
              <Input
                {...register('title')}
                label="Title *"
                placeholder="What's your post about?"
                error={errors.title?.message}
              />

              {/* Body */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Content *
                </label>
                <textarea
                  {...register('body')}
                  rows={6}
                  className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Share your thoughts, achievements, or updates with the community..."
                />
                {errors.body && (
                  <p className="mt-1 text-sm text-red-400">{errors.body.message}</p>
                )}
              </div>

              {/* Media URL */}
              <Input
                {...register('mediaUrl')}
                label="Media URL"
                placeholder="https://example.com/image-or-video"
                error={errors.mediaUrl?.message}
                helperText="Optional: Add an image or video to your post"
              />

              {/* Post Preview */}
              <div className="bg-gray-700 rounded-lg p-4 border-l-4 border-blue-500">
                <h3 className="text-sm font-medium text-blue-400 mb-2">Preview</h3>
                <div className="space-y-2">
                  <div className="text-white font-medium">
                    {register('title').name ? 'Your Title Here' : 'Post Title'}
                  </div>
                  <div className="text-gray-300 text-sm">
                    {register('body').name ? 'Your content will appear here...' : 'Post content'}
                  </div>
                  <div className="text-xs text-gray-400">
                    Posted by You • Just now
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
                  {isLoading ? 'Publishing...' : 'Publish Post'}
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
            <div className="mt-8 bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-blue-400">
                    Tips for Great Posts
                  </h3>
                  <div className="mt-2 text-sm text-blue-300">
                    <ul className="list-disc list-inside space-y-1">
                      <li>Share your gaming achievements and milestones</li>
                      <li>Post highlights from recent matches or content</li>
                      <li>Engage with the community by asking questions</li>
                      <li>Include relevant media to make your post stand out</li>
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