'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { OrganizationProfileFormData } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import ProtectedRoute from '@/components/ProtectedRoute';

import { useAuth } from '@/lib/authContext';

const organizationProfileSchema = z.object({
  orgName: z.string().min(1, 'Organization name is required').max(255, 'Organization name is too long'),
  logoUrl: z.string().url().optional().or(z.literal('')),
  region: z.string().optional(),
  games: z.string().optional(),
  description: z.string().optional(),
  websiteUrl: z.string().url().optional().or(z.literal('')),
  contactEmail: z.string().email().optional().or(z.literal('')),
});

const regionOptions = [
  { value: 'NA', label: 'North America' },
  { value: 'EU', label: 'Europe' },
  { value: 'Asia', label: 'Asia' },
  { value: 'OCE', label: 'Oceania' },
  { value: 'SA', label: 'South America' },
  { value: 'Global', label: 'Global' },
];

export default function OrganizationOnboardingPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrganizationProfileFormData>({
    resolver: zodResolver(organizationProfileSchema),
  });

  const onSubmit = async (data: OrganizationProfileFormData) => {
    setIsLoading(true);
    try {
      const response = await api.post('/api/profiles/organization', data);

      if (response.data?.profile) {
        await refreshUser();
        toast.success('Organization profile created successfully!');
        router.push(`/profile/organization/${response.data.profile.userId}`);
      }
    } catch (error: any) {
      console.error('Profile creation error:', error);
      const message = error.response?.data?.error || 'Failed to create profile';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['organization']}>
      <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-white">Complete Your Organization Profile</h1>
            <p className="mt-2 text-gray-400">
              Tell us about your esports organization and what you're looking for
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-gray-800 p-8 rounded-lg">
            {/* Organization Name */}
            <Input
              {...register('orgName')}
              label="Organization Name *"
              placeholder="Enter your organization name"
              error={errors.orgName?.message}
            />

            {/* Logo URL */}
            <Input
              {...register('logoUrl')}
              label="Logo URL"
              placeholder="https://example.com/logo.png"
              error={errors.logoUrl?.message}
              helperText="Optional: Link to your organization's logo"
            />

            {/* Region */}
            <Select
              {...register('region')}
              label="Primary Region"
              placeholder="Select your primary region"
              options={regionOptions}
              error={errors.region?.message}
            />

            {/* Games */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Games & Esports Titles
              </label>
              <input
                {...register('games')}
                className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="e.g., Valorant, League of Legends, CS2"
              />
              {errors.games && (
                <p className="mt-1 text-sm text-red-400">{errors.games.message}</p>
              )}
              <p className="mt-1 text-sm text-gray-400">
                List the games your organization competes in (comma separated)
              </p>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Organization Description
              </label>
              <textarea
                {...register('description')}
                rows={4}
                className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Describe your organization, its mission, achievements, and what makes it unique..."
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-400">{errors.description.message}</p>
              )}
            </div>

            {/* Website URL */}
            <Input
              {...register('websiteUrl')}
              label="Website URL"
              placeholder="https://yourorganization.com"
              error={errors.websiteUrl?.message}
              helperText="Optional: Your organization's website"
            />

            {/* Contact Email */}
            <Input
              {...register('contactEmail')}
              type="email"
              label="Contact Email"
              placeholder="contact@yourorganization.com"
              error={errors.contactEmail?.message}
              helperText="Optional: Public contact email for recruitment inquiries"
            />

            {/* Information Box */}
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-blue-400">
                    What's Next?
                  </h3>
                  <div className="mt-2 text-sm text-blue-300">
                    <p>
                      After creating your profile, you'll be able to:
                    </p>
                    <ul className="list-disc list-inside mt-1 space-y-1">
                      <li>Search and discover gaming talent</li>
                      <li>Create and manage shortlists</li>
                      <li>Post recruitment opportunities</li>
                      <li>Connect with players and creators</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-6">
              <Button
                type="submit"
                isLoading={isLoading}
                className="w-full"
                size="lg"
              >
                {isLoading ? 'Creating Profile...' : 'Create Organization Profile'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}