'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { TalentSearchFilters, User, PlayerProfile, CreatorProfile } from '@/types';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import ProfileCard from '@/components/ProfileCard';
import AddToShortlistModal from '@/components/shortlists/AddToShortlistModal';

import { useAuth } from '@/lib/authContext';

interface SearchResult {
  user: User;
  profile: PlayerProfile | CreatorProfile;
}

const roleTypeOptions = [
  { value: 'player', label: 'Player' },
  { value: 'creator', label: 'Creator' },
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
];

const regionOptions = [
  { value: 'NA', label: 'North America' },
  { value: 'EU', label: 'Europe' },
  { value: 'Asia', label: 'Asia' },
  { value: 'OCE', label: 'Oceania' },
  { value: 'SA', label: 'South America' },
  { value: 'Global', label: 'Global' },
];

const rankOptions = [
  { value: 'Iron', label: 'Iron' },
  { value: 'Bronze', label: 'Bronze' },
  { value: 'Silver', label: 'Silver' },
  { value: 'Gold', label: 'Gold' },
  { value: 'Platinum', label: 'Platinum' },
  { value: 'Diamond', label: 'Diamond' },
  { value: 'Immortal', label: 'Immortal' },
  { value: 'Radiant', label: 'Radiant' },
];

const lookingForTeamOptions = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
];

export default function TalentSearchPage() {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isAddToShortlistModalOpen, setIsAddToShortlistModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
  } = useForm<TalentSearchFilters>();

  const watchedRoleType = watch('roleType');

  const onSubmit = async (data: TalentSearchFilters) => {
    setIsLoading(true);
    setHasSearched(true);
    
    try {
      // Filter out empty values
      const filters = Object.entries(data).reduce((acc, [key, value]) => {
        if (value && value !== '') {
          acc[key] = value;
        }
        return acc;
      }, {} as any);

      const queryParams = new URLSearchParams(filters).toString();
      const response = await api.get(`/api/search/talent?${queryParams}`);
      
      setResults(response.data.results || []);
    } catch (error: any) {
      console.error('Search error:', error);
      toast.error('Failed to search talent');
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearFilters = () => {
    reset();
    setResults([]);
    setHasSearched(false);
  };

  const handleAddToShortlist = (user: User) => {
    setSelectedUser(user);
    setIsAddToShortlistModalOpen(true);
  };

  return (
    <ProtectedRoute allowedRoles={['organization']}>
      <Layout>
        <div className="min-h-screen bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white">Talent Search</h1>
              <p className="text-gray-400 mt-1">
                Discover and recruit top gaming talent for your organization
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Search Filters */}
              <div className="lg:col-span-1">
                <div className="bg-gray-800 rounded-lg p-6 sticky top-8">
                  <h2 className="text-lg font-semibold text-white mb-4">Search Filters</h2>
                  
                  <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Role Type */}
                    <Select
                      {...register('roleType')}
                      label="Role Type"
                      placeholder="Select role type"
                      options={roleTypeOptions}
                    />

                    {/* Game */}
                    <Select
                      {...register('game')}
                      label="Game"
                      placeholder="Select game"
                      options={gameOptions}
                    />

                    {/* Region */}
                    <Select
                      {...register('region')}
                      label="Region"
                      placeholder="Select region"
                      options={regionOptions}
                    />

                    {/* Rank (only for players) */}
                    {watchedRoleType === 'player' && (
                      <Select
                        {...register('rank')}
                        label="Rank"
                        placeholder="Select rank"
                        options={rankOptions}
                      />
                    )}

                    {/* Looking for Team (only for players) */}
                    {watchedRoleType === 'player' && (
                      <Select
                        {...register('lookingForTeam')}
                        label="Looking for Team"
                        placeholder="Select availability"
                        options={lookingForTeamOptions}
                      />
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-3 pt-4">
                      <Button
                        type="submit"
                        isLoading={isLoading}
                        className="w-full"
                      >
                        {isLoading ? 'Searching...' : 'Search Talent'}
                      </Button>
                      
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleClearFilters}
                        className="w-full"
                      >
                        Clear Filters
                      </Button>
                    </div>
                  </form>

                  {/* Search Tips */}
                  <div className="mt-6 p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                    <h3 className="text-sm font-medium text-blue-400 mb-2">
                      Search Tips
                    </h3>
                    <ul className="text-xs text-blue-300 space-y-1">
                      <li>• Use multiple filters to narrow results</li>
                      <li>• Start broad, then add specific criteria</li>
                      <li>• Check "Looking for Team" for available players</li>
                      <li>• View profiles for detailed information</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Search Results */}
              <div className="lg:col-span-3">
                {isLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <LoadingSpinner size="lg" className="text-blue-500 mx-auto mb-4" />
                      <p className="text-gray-400">Searching for talent...</p>
                    </div>
                  </div>
                ) : hasSearched ? (
                  results.length > 0 ? (
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-semibold text-white">
                          Search Results ({results.length})
                        </h2>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {results.map((result) => (
                          <ProfileCard
                            key={result.user.id}
                            user={result.user}
                            profile={result.profile}
                            showAddToShortlist={true}
                            onAddToShortlist={() => handleAddToShortlist(result.user)}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-16">
                      <div className="text-6xl mb-6">🔍</div>
                      <h2 className="text-xl font-semibold text-white mb-4">No Results Found</h2>
                      <p className="text-gray-400 mb-6">
                        No talent matches your current search criteria. Try adjusting your filters or broadening your search.
                      </p>
                      <Button variant="outline" onClick={handleClearFilters}>
                        Clear All Filters
                      </Button>
                    </div>
                  )
                ) : (
                  /* Initial State */
                  <div className="text-center py-16">
                    <div className="text-6xl mb-6">🎯</div>
                    <h2 className="text-xl font-semibold text-white mb-4">Find Your Next Team Member</h2>
                    <p className="text-gray-400 mb-6 max-w-md mx-auto">
                      Use the search filters on the left to discover talented players and creators. 
                      Filter by game, region, rank, and availability to find the perfect fit for your organization.
                    </p>
                    <div className="bg-gray-800 rounded-lg p-6 max-w-md mx-auto">
                      <h3 className="text-lg font-medium text-white mb-3">Quick Start</h3>
                      <ol className="text-sm text-gray-300 space-y-2 text-left">
                        <li>1. Select a role type (Player or Creator)</li>
                        <li>2. Choose your game and region</li>
                        <li>3. Add specific criteria like rank</li>
                        <li>4. Click "Search Talent" to see results</li>
                      </ol>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Add to Shortlist Modal */}
        <AddToShortlistModal
          isOpen={isAddToShortlistModalOpen}
          onClose={() => {
            setIsAddToShortlistModalOpen(false);
            setSelectedUser(null);
          }}
          user={selectedUser}
        />
      </Layout>
    </ProtectedRoute>
  );
}