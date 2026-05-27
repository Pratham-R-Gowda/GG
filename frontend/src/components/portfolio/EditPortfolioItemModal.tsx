'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { PortfolioItem, PortfolioItemFormData } from '@/types';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';

const portfolioItemSchema = z.object({
  type: z.enum(['video', 'image'], { required_error: 'Please select a type' }),
  title: z.string().min(1, 'Title is required').max(255, 'Title is too long'),
  description: z.string().optional(),
  mediaUrl: z.string().url('Please enter a valid URL'),
  game: z.string().optional(),
});

const typeOptions = [
  { value: 'video', label: 'Video' },
  { value: 'image', label: 'Image' },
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

interface EditPortfolioItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  item: PortfolioItem | null;
}

export default function EditPortfolioItemModal({
  isOpen,
  onClose,
  onSuccess,
  item,
}: EditPortfolioItemModalProps) {
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<PortfolioItemFormData>({
    resolver: zodResolver(portfolioItemSchema),
  });

  useEffect(() => {
    if (item && isOpen) {
      reset({
        type: item.type,
        title: item.title,
        description: item.description || '',
        mediaUrl: item.mediaUrl,
        game: item.game || '',
      });
    }
  }, [item, isOpen, reset]);

  const onSubmit = async (data: PortfolioItemFormData) => {
    if (!item) return;

    setIsLoading(true);
    try {
      await api.put(`/api/portfolio/${item.id}`, data);
      toast.success('Portfolio item updated successfully!');
      onClose();
      onSuccess();
    } catch (error: any) {
      console.error('Portfolio item update error:', error);
      const message = error.response?.data?.error || 'Failed to update portfolio item';
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!item) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Edit Portfolio Item">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Type */}
        <Select
          {...register('type')}
          label="Type *"
          placeholder="Select content type"
          options={typeOptions}
          error={errors.type?.message}
        />

        {/* Title */}
        <Input
          {...register('title')}
          label="Title *"
          placeholder="Enter a title for your content"
          error={errors.title?.message}
        />

        {/* Media URL */}
        <Input
          {...register('mediaUrl')}
          label="Media URL *"
          placeholder="https://example.com/your-content"
          error={errors.mediaUrl?.message}
          helperText="Direct link to your video or image"
        />

        {/* Game */}
        <Select
          {...register('game')}
          label="Game"
          placeholder="Select the game (optional)"
          options={gameOptions}
          error={errors.game?.message}
        />

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">
            Description
          </label>
          <textarea
            {...register('description')}
            rows={3}
            className="block w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Describe your content (optional)..."
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-400">{errors.description.message}</p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 pt-4">
          <Button
            type="submit"
            isLoading={isLoading}
            className="flex-1"
          >
            {isLoading ? 'Updating...' : 'Update Item'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}