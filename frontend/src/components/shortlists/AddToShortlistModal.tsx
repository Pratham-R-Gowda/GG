'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { User, Shortlist } from '@/types';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

const addToShortlistSchema = z.object({
  shortlistId: z.string().min(1, 'Please select a shortlist'),
});

const createShortlistSchema = z.object({
  name: z.string().min(1, 'Shortlist name is required').max(255, 'Name is too long'),
});

interface AddToShortlistFormData {
  shortlistId: string;
}

interface CreateShortlistFormData {
  name: string;
}

interface AddToShortlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
}

export default function AddToShortlistModal({
  isOpen,
  onClose,
  user,
}: AddToShortlistModalProps) {
  const [shortlists, setShortlists] = useState<Shortlist[]>([]);
  const [isLoadingShortlists, setIsLoadingShortlists] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const {
    register: registerAdd,
    handleSubmit: handleSubmitAdd,
    formState: { errors: errorsAdd },
    reset: resetAdd,
  } = useForm<AddToShortlistFormData>({
    resolver: zodResolver(addToShortlistSchema),
  });

  const {
    register: registerCreate,
    handleSubmit: handleSubmitCreate,
    formState: { errors: errorsCreate },
    reset: resetCreate,
  } = useForm<CreateShortlistFormData>({
    resolver: zodResolver(createShortlistSchema),
  });

  const fetchShortlists = async () => {
    try {
      setIsLoadingShortlists(true);
      const response = await api.get('/api/shortlists');
      setShortlists(response.data.shortlists || []);
    } catch (error: any) {
      console.error('Error fetching shortlists:', error);
      toast.error('Failed to load shortlists');
    } finally {
      setIsLoadingShortlists(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchShortlists();
    }
  }, [isOpen]);

  const onSubmitAdd = async (data: AddToShortlistFormData) => {
    if (!user) return;

    setIsAdding(true);
    try {
      await api.post(`/api/shortlists/${data.shortlistId}/members`, {
        userId: user.id,
      });
      
      toast.success(`${user.name} added to shortlist successfully!`);
      onClose();
      resetAdd();
    } catch (error: any) {
      console.error('Add to shortlist error:', error);
      const message = error.response?.data?.error || 'Failed to add to shortlist';
      toast.error(message);
    } finally {
      setIsAdding(false);
    }
  };

  const onSubmitCreate = async (data: CreateShortlistFormData) => {
    setIsCreating(true);
    try {
      const response = await api.post('/api/shortlists', data);
      if (response.data?.shortlist) {
        toast.success('Shortlist created successfully!');
        setShowCreateForm(false);
        resetCreate();
        fetchShortlists(); // Refresh the shortlists
      }
    } catch (error: any) {
      console.error('Create shortlist error:', error);
      const message = error.response?.data?.error || 'Failed to create shortlist';
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    setShowCreateForm(false);
    resetAdd();
    resetCreate();
    onClose();
  };

  const shortlistOptions = shortlists.map(shortlist => ({
    value: shortlist.id.toString(),
    label: shortlist.name,
  }));

  if (!user) return null;

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleClose} 
      title={showCreateForm ? 'Create New Shortlist' : 'Add to Shortlist'}
    >
      {showCreateForm ? (
        /* Create Shortlist Form */
        <form onSubmit={handleSubmitCreate(onSubmitCreate)} className="space-y-4">
          <Input
            {...registerCreate('name')}
            label="Shortlist Name *"
            placeholder="e.g., Valorant IGL Candidates"
            error={errorsCreate.name?.message}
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
              onClick={() => setShowCreateForm(false)}
              className="flex-1"
            >
              Back
            </Button>
          </div>
        </form>
      ) : (
        /* Add to Existing Shortlist Form */
        <div className="space-y-4">
          {/* User Info */}
          <div className="bg-gray-700 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <div className="font-medium text-white">{user.name}</div>
                <div className="text-sm text-gray-400 capitalize">{user.role}</div>
              </div>
            </div>
          </div>

          {isLoadingShortlists ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner className="text-blue-500" />
            </div>
          ) : (
            <form onSubmit={handleSubmitAdd(onSubmitAdd)} className="space-y-4">
              {shortlists.length > 0 ? (
                <Select
                  {...registerAdd('shortlistId')}
                  label="Select Shortlist *"
                  placeholder="Choose a shortlist"
                  options={shortlistOptions}
                  error={errorsAdd.shortlistId?.message}
                />
              ) : (
                <div className="text-center py-4">
                  <p className="text-gray-400 mb-4">You don't have any shortlists yet.</p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateForm(true)}
                  >
                    Create Your First Shortlist
                  </Button>
                </div>
              )}

              {shortlists.length > 0 && (
                <>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(true)}
                      className="text-blue-400 hover:text-blue-300 text-sm"
                    >
                      + Create New Shortlist
                    </button>
                  </div>

                  <div className="flex space-x-3 pt-4">
                    <Button
                      type="submit"
                      isLoading={isAdding}
                      className="flex-1"
                    >
                      {isAdding ? 'Adding...' : 'Add to Shortlist'}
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
                </>
              )}
            </form>
          )}
        </div>
      )}
    </Modal>
  );
}