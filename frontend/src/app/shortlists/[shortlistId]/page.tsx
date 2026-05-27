'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { ShortlistWithMembers } from '@/types';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import ProfileCard from '@/components/ProfileCard';

export default function ShortlistDetailPage() {
  const params = useParams();
  const router = useRouter();
  const shortlistId = params.shortlistId as string;

  const [shortlistData, setShortlistData] = useState<ShortlistWithMembers | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchShortlistData = async () => {
    try {
      setIsLoading(true);
      const response = await api.get(`/api/shortlists/${shortlistId}/members`);
      setShortlistData(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load shortlist');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (shortlistId) fetchShortlistData();
  }, [shortlistId]);

  const handleRemoveMember = async (userId: string, userName: string) => {
    if (!window.confirm(`Remove ${userName} from this shortlist?`)) return;
    try {
      await api.delete(`/api/shortlists/${shortlistId}/members/${userId}`);
      toast.success('Member removed');
      fetchShortlistData();
    } catch {
      toast.error('Failed to remove member');
    }
  };

  const handleDeleteShortlist = async () => {
    if (!shortlistData) return;
    if (!window.confirm(`Delete "${shortlistData.shortlist.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/shortlists/${shortlistId}`);
      toast.success('Shortlist deleted');
      router.push('/shortlists');
    } catch {
      toast.error('Failed to delete shortlist');
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
          <LoadingSpinner size="lg" className="text-blue-500" />
        </div>
      </Layout>
    );
  }

  if (error || !shortlistData) {
    return (
      <Layout>
        <div className="min-h-screen bg-gray-900 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-4">Shortlist Not Found</h1>
            <p className="text-gray-400 mb-6">{error}</p>
            <Link href="/shortlists"><Button>Back to Shortlists</Button></Link>
          </div>
        </div>
      </Layout>
    );
  }

  const { shortlist, members } = shortlistData;

  return (
    <ProtectedRoute allowedRoles={['organization']}>
      <Layout>
        <div className="min-h-screen bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <Link href="/shortlists" className="text-gray-400 hover:text-white text-sm mb-2 block">
                  ← Back to Shortlists
                </Link>
                <h1 className="text-3xl font-bold text-white">{shortlist.name}</h1>
                <p className="text-gray-400 mt-1">
                  {members.length} {members.length === 1 ? 'member' : 'members'}
                </p>
              </div>

              <div className="flex space-x-3">
                <Link href="/talent-search">
                  <Button variant="outline">Add More Talent</Button>
                </Link>
                <Button variant="danger" onClick={handleDeleteShortlist}>
                  Delete Shortlist
                </Button>
              </div>
            </div>

            {members.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {members.map((member) => (
                  <div key={member.id} className="relative">
                    <ProfileCard
                      user={member.user}
                      profile={member.profile}
                    />
                    <button
                      onClick={() => handleRemoveMember(member.userId, member.user.name)}
                      className="absolute top-3 right-3 text-xs text-red-400 hover:text-red-300 bg-gray-900/80 px-2 py-1 rounded"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="text-6xl mb-6">👥</div>
                <h2 className="text-xl font-semibold text-white mb-4">No Members Yet</h2>
                <p className="text-gray-400 mb-8">Add talented players and creators to build your team.</p>
                <Link href="/talent-search">
                  <Button>Search for Talent</Button>
                </Link>
              </div>
            )}

            {members.length > 0 && (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gray-800 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-white mb-2">Total Members</h3>
                  <p className="text-3xl font-bold text-blue-400">{members.length}</p>
                </div>
                <div className="bg-gray-800 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-white mb-2">Players</h3>
                  <p className="text-3xl font-bold text-green-400">
                    {members.filter(m => m.user.role === 'player').length}
                  </p>
                </div>
                <div className="bg-gray-800 rounded-lg p-6">
                  <h3 className="text-lg font-medium text-white mb-2">Creators</h3>
                  <p className="text-3xl font-bold text-purple-400">
                    {members.filter(m => m.user.role === 'creator').length}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Layout>
    </ProtectedRoute>
  );
}
