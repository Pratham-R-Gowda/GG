'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Shortlist } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';

const createShortlistSchema = z.object({
  name: z.string().min(1, 'Shortlist name is required').max(255, 'Name is too long'),
});

interface CreateShortlistFormData {
  name: string;
}

interface ShortlistWithCount extends Shortlist {
  memberCount: number;
}

export default function ShortlistsPage() {
  const [shortlists, setShortlists] = useState<ShortlistWithCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateShortlistFormData>({
    resolver: zodResolver(createShortlistSchema),
  });

  const fetchShortlists = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/api/shortlists');
      setShortlists(response.data.shortlists || []);
    } catch (error: any) {
      console.error('Error fetching shortlists:', error);
      toast.error('Failed to load shortlists');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShortlists();
  }, []);

  const handleCreateShortlist = async (data: CreateShortlistFormData) => {
    setIsCreating(true);
    try {
      const response = await api.post('/api/shortlists', data);
      if (response.data?.shortlist) {
        toast.success('Shortlist created successfully!');
        setIsCreateModalOpen(false);
        reset();
        fetchShortlists(); // Refresh the list
      }
    } catch (error: any) {
      console.error('Create shortlist error:', error);
      const message = error.response?.data?.error || 'Failed to create shortlist';
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteShortlist = async (shortlistId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"? This will remove all members from the shortlist.`)) {
      return;
    }

    try {
      await api.delete(`/api/shortlists/${shortlistId}`);
      toast.success('Shortlist deleted successfully');
      fetchShortlists(); // Refresh the list
    } catch (error: any) {
      console.error('Delete error:', error);
      toast.error('Failed to delete shortlist');
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <LoadingSpinner size="lg" className="text-blue-500 mx-auto mb-4" />
            <p className="text-gray-400">Loading shortlists...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['organization']}>
      <Layout>
        <div className="min-h-screen bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="text-3xl font-bold text-white">Shortlists</h1>
                <p className="text-gray-400 mt-1">
                  Organize and manage your talent shortlists
                </p>
              </div>
              
              <Button onClick={() => setIsCreateModalOpen(true)}>
                Create New Shortlist
              </Button>
            </div>

            {/* Shortlists Grid */}
            {shortlists.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {shortlists.map((shortlist) => (
                  <div key={shortlist.id} className="bg-gray-800 rounded-lg p-6 hover:bg-gray-750 transition-colors">
                    {/* Shortlist Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-white mb-1">
                          {shortlist.name}
                        </h3>
                        <p className="text-sm text-gray-400">
                          Created {formatDate(shortlist.createdAt)}
                        </p>
                      </div>
                      
                      <button
                        onClick={() => handleDeleteShortlist(shortlist.id, shortlist.name)}
                        className="text-gray-400 hover:text-red-400 transition-colors"
                        title="Delete shortlist"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>

                    {/* Member Count */}
                    <div className="flex items-center space-x-2 mb-4">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                      </svg>
                      <span className="text-gray-300">
                        {shortlist.memberCount} {shortlist.memberCount === 1 ? 'member' : 'members'}
                      </span>
                    </div>

                    {/* Actions */}
                    <div className="flex space-x-3">
                      <Link 
                        href={`/shortlists/${shortlist.id}`}
                        className="flex-1"
                      >
                        <Button variant="outline" className="w-full">
                          View Details
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Empty State */
              <div className="text-center py-16">
                <div className="text-6xl mb-6">📋</div>
                <h2 className="text-2xl font-semibold text-white mb-4">No Shortlists Yet</h2>
                <p className="text-gray-400 mb-8 max-w-md mx-auto">
                  Shortlists help you organize and track potential candidates for your team. 
                  Create your first shortlist to get started.
                </p>
                
                <div className="space-y-4">
                  <Button onClick={() => setIsCreateModalOpen(true)}>
                    Create Your First Shortlist
                  </Button>
                  
                  <div className="text-sm text-gray-400">
                    or{' '}
                    <Link href="/talent-search" className="text-blue-400 hover:text-blue-300">
                      search for talent
                    </Link>
                    {' '}to add to shortlists
                  </div>
                </div>
              </div>
            )}

            {/* Quick Actions */}
            {shortlists.length > 0 && (
              <div className="mt-12 bg-gray-800 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Link href="/talent-search">
                    <Button variant="outline" className="w-full">
                      🔍 Search for Talent
                    </Button>
                  </Link>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => setIsCreateModalOpen(true)}
                  >
                    ➕ Create New Shortlist
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Create Shortlist Modal */}
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => {
            setIsCreateModalOpen(false);
            reset();
          }}
          title="Create New Shortlist"
        >
          <form onSubmit={handleSubmit(handleCreateShortlist)} className="space-y-4">
            <Input
              {...register('name')}
              label="Shortlist Name *"
              placeholder="e.g., Valorant IGL Candidates, Content Creators"
              error={errors.name?.message}
              helperText="Choose a descriptive name for your shortlist"
            />

            <div className="flex space-x-3 pt-4">
              <Button
                type="submit"
                isLoading={isCreating}
                className="flex-1"
              >
                {isCreating ? 'Creating...' : 'Create Shortlist'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsCreateModalOpen(false);
                  reset();
                }}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Modal>
      </Layout>
    </ProtectedRoute>
  );
}