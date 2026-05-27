'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useAuth } from '@/lib/authContext';
import { PlayerProfileFormData } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import ProtectedRoute from '@/components/ProtectedRoute';

const playerProfileSchema = z.object({
  gamerTag: z.string().min(1, 'Gamer tag is required').max(100),
  region: z.string().optional(),
  primaryGame: z.string().optional(),
  rank: z.string().optional(),
  tournamentHistory: z.string().optional(),
  aboutMe: z.string().optional(),
  lookingForTeam: z.boolean().default(false),
  avatarUrl: z.string().url().optional().or(z.literal('')),
});

type FormData = z.infer<typeof playerProfileSchema>;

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
];

const AVAILABLE_GAMES = ['Valorant', 'League of Legends', 'CS2', 'Overwatch 2', 'Apex Legends', 'Rocket League', 'Fortnite', 'Call of Duty'];
const AVAILABLE_ROLES = ['IGL', 'Entry Fragger', 'Support', 'AWPer', 'Tank', 'Healer', 'DPS', 'Flex', 'Shot Caller'];
const AVAILABLE_LANGUAGES = ['English', 'Spanish', 'Portuguese', 'French', 'German', 'Mandarin', 'Japanese', 'Korean'];

export default function PlayerOnboardingPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedGames, setSelectedGames] = useState<string[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(playerProfileSchema),
    defaultValues: { lookingForTeam: false },
  });

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item]);
  };

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      const response = await api.post('/api/profiles/player', {
        ...data,
        games: selectedGames,
        roles: selectedRoles,
        languages: selectedLanguages,
      });

      await refreshUser();
      toast.success('Profile created successfully!');
      router.push(`/profile/player/${response.data.user_id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create profile');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={['player']}>
      <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-extrabold text-white">Complete Your Player Profile</h1>
            <p className="mt-2 text-gray-400">Tell us about your gaming experience</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-gray-800 p-8 rounded-lg">
            <Input {...register('gamerTag')} label="Gamer Tag *" placeholder="Your gamer tag" error={errors.gamerTag?.message} />

            <Select {...register('region')} label="Region" placeholder="Select region" options={regionOptions} />

            <Select {...register('primaryGame')} label="Primary Game" placeholder="Select main game" options={gameOptions} />

            {/* Games multi-select */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Other Games</label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_GAMES.map(game => (
                  <button
                    key={game}
                    type="button"
                    onClick={() => toggleItem(selectedGames, setSelectedGames, game)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      selectedGames.includes(game)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {game}
                  </button>
                ))}
              </div>
            </div>

            {/* Roles multi-select */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Roles / Positions</label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_ROLES.map(role => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleItem(selectedRoles, setSelectedRoles, role)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      selectedRoles.includes(role)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* Languages multi-select */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Languages</label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_LANGUAGES.map(lang => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleItem(selectedLanguages, setSelectedLanguages, lang)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      selectedLanguages.includes(lang)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <Input {...register('rank')} label="Current Rank" placeholder="e.g., Immortal 3" />

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Tournament History</label>
              <textarea
                {...register('tournamentHistory')}
                rows={3}
                className="block w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe your tournament experience..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">About Me</label>
              <textarea
                {...register('aboutMe')}
                rows={4}
                className="block w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Tell us about yourself..."
              />
            </div>

            <Input {...register('avatarUrl')} label="Avatar URL" placeholder="https://example.com/avatar.jpg" error={errors.avatarUrl?.message} />

            <div className="flex items-center">
              <input
                {...register('lookingForTeam')}
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-600 rounded bg-gray-800"
              />
              <label className="ml-2 block text-sm text-gray-300">
                I&apos;m currently looking for a team
              </label>
            </div>

            <Button type="submit" isLoading={isLoading} className="w-full" size="lg">
              {isLoading ? 'Creating Profile...' : 'Create Profile'}
            </Button>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
