'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { OrganizationProfileFormData } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';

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

export default function EditOrganizationProfilePage() {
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
  } = useForm<OrganizationProfileFormData>({
    resolver: zodResolver(organizationProfileSchema),
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoadingProfile(true);
        const response = await api.get(`/api/profiles/organization/${userId}`);
        
        if (response.data?.profile) {
          const profile = response.data.profile;
          reset({
            orgName: profile.orgName || '',
            logoUrl: profile.logoUrl || '',
            region: profile.region || '',
            games: profile.games || '',
            description: profile.description || '',
            websiteUrl: profile.websiteUrl || '',
            contactEmail: profile.contactEmail || '',
          });
        }
      } catch (error: any) {
        console.error('Error fetching profile:', error);
        toast.error('Failed to load profile data');
        router.push(`/profile/organization/${userId}`);
      } finally {
        setIsLoadingProfile(false);
      }
    };

    if (userId) {
      fetchProfile();
    }
  }, [userId, reset, router]);

  const onSubmit = async (data: OrganizationProfileFormData) => {
    setIsLoading(true);
    try {
      const response = await api.put(`/api/profiles/organization/${userId}`, data);

      if (response.data?.profile) {
        toast.success('Organization profile updated successfully!');
        router.push(`/profile/organization/${userId}`);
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
    router.push(`/profile/organization/${userId}`);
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
              <h1 className="text-3xl font-extrabold text-white">Edit Organization Profile</h1>
              <p className="mt-2 text-gray-400">
                Update your organization information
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