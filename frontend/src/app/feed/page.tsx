'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Post, PortfolioItem } from '@/types';
import { useAuth } from '@/lib/authContext';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Layout from '@/components/Layout';
import PostCard from '@/components/feed/PostCard';

interface FeedPost extends Post {
  author: { name: string; role: string };
}

interface FeedPortfolioItem extends PortfolioItem {
  author: { name: string; role: string };
}

type Tab = 'posts' | 'portfolio';

export default function FeedPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('posts');

  // Posts state
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsPage, setPostsPage] = useState(1);
  const [postsHasMore, setPostsHasMore] = useState(true);
  const [postsFetched, setPostsFetched] = useState(false);

  // Portfolio state
  const [portfolioItems, setPortfolioItems] = useState<FeedPortfolioItem[]>([]);
  const [portfolioLoading, setPortfolioLoading] = useState(false);
  const [portfolioPage, setPortfolioPage] = useState(1);
  const [portfolioHasMore, setPortfolioHasMore] = useState(true);
  const [portfolioFetched, setPortfolioFetched] = useState(false);

  const fetchPosts = async (pageNum: number, append = false) => {
    setPostsLoading(true);
    try {
      const response = await api.get(`/api/posts/feed?page=${pageNum}&limit=10`);
      const newPosts = response.data.posts || [];
      if (append) {
        setPosts(prev => [...prev, ...newPosts]);
      } else {
        setPosts(newPosts);
      }
      setPostsHasMore(newPosts.length === 10);
      setPostsFetched(true);
    } catch {
      toast.error('Failed to load posts');
    } finally {
      setPostsLoading(false);
    }
  };

  const fetchPortfolio = async (pageNum: number, append = false) => {
    setPortfolioLoading(true);
    try {
      const response = await api.get(`/api/portfolio/feed?page=${pageNum}&limit=20`);
      const newItems = response.data.items || [];
      if (append) {
        setPortfolioItems(prev => [...prev, ...newItems]);
      } else {
        setPortfolioItems(newItems);
      }
      setPortfolioHasMore(response.data.pagination?.hasNext ?? false);
      setPortfolioFetched(true);
    } catch {
      toast.error('Failed to load portfolio items');
    } finally {
      setPortfolioLoading(false);
    }
  };

  // Lazy-load each tab only when first activated
  useEffect(() => {
    if (activeTab === 'posts' && !postsFetched) {
      fetchPosts(1);
    }
  }, [activeTab, postsFetched]);

  useEffect(() => {
    if (activeTab === 'portfolio' && !portfolioFetched) {
      fetchPortfolio(1);
    }
  }, [activeTab, portfolioFetched]);

  const handleDeletePost = async (postId: string) => {
    try {
      await api.delete(`/api/posts/${postId}`);
      toast.success('Post deleted');
      setPosts(prev => prev.filter(p => p.id !== postId));
    } catch {
      toast.error('Failed to delete post');
    }
  };

  const canCreatePost = user && ['player', 'creator', 'organization'].includes(user.role);

  return (
    <Layout>
      <div className="min-h-screen bg-gray-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white">Community Feed</h1>
              <p className="text-gray-400 mt-1">Stay updated with the latest from the gaming community</p>
            </div>

            {canCreatePost && (
              <div className="flex space-x-3">
                {(user.role === 'player' || user.role === 'creator') && (
                  <Link href="/posts/create">
                    <Button>Create Post</Button>
                  </Link>
                )}
                {user.role === 'organization' && (
                  <Link href="/posts/create-recruitment">
                    <Button>Post Job</Button>
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="flex space-x-1 mb-6 bg-gray-800 rounded-lg p-1">
            <button
              onClick={() => setActiveTab('posts')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'posts'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Posts
            </button>
            <button
              onClick={() => setActiveTab('portfolio')}
              className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                activeTab === 'portfolio'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Portfolio
            </button>
          </div>

          {/* Posts Tab */}
          {activeTab === 'posts' && (
            <div>
              {postsLoading && posts.length === 0 ? (
                <div className="flex justify-center py-16">
                  <LoadingSpinner size="lg" className="text-blue-500" />
                </div>
              ) : posts.length > 0 ? (
                <div className="space-y-6">
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      author={post.author as any}
                      isOwner={user?.id === post.authorId}
                      onDelete={() => handleDeletePost(post.id)}
                    />
                  ))}
                  {postsHasMore && (
                    <div className="text-center py-8">
                      <Button
                        variant="outline"
                        onClick={() => {
                          const next = postsPage + 1;
                          setPostsPage(next);
                          fetchPosts(next, true);
                        }}
                        isLoading={postsLoading}
                      >
                        Load More Posts
                      </Button>
                    </div>
                  )}
                </div>
              ) : postsFetched ? (
                <div className="text-center py-16">
                  <div className="text-6xl mb-6">📱</div>
                  <h2 className="text-2xl font-semibold text-white mb-4">No posts yet</h2>
                  {canCreatePost && (
                    <Link href={user?.role === 'organization' ? '/posts/create-recruitment' : '/posts/create'}>
                      <Button>Create the first post</Button>
                    </Link>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Portfolio Tab */}
          {activeTab === 'portfolio' && (
            <div>
              {portfolioLoading && portfolioItems.length === 0 ? (
                <div className="flex justify-center py-16">
                  <LoadingSpinner size="lg" className="text-blue-500" />
                </div>
              ) : portfolioItems.length > 0 ? (
                <div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {portfolioItems.map((item) => (
                      <div key={item.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                        <div className="flex items-center space-x-2 mb-2">
                          <span className="text-xs text-gray-400 capitalize">{item.type}</span>
                          {item.game && (
                            <span className="text-xs text-blue-400">• {item.game}</span>
                          )}
                        </div>
                        <h3 className="text-white font-medium mb-1">{item.title}</h3>
                        {item.description && (
                          <p className="text-gray-400 text-sm line-clamp-2 mb-2">{item.description}</p>
                        )}
                        <p className="text-xs text-gray-500">by {item.author.name}</p>
                        <a
                          href={item.mediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-block text-sm text-blue-400 hover:text-blue-300"
                        >
                          View →
                        </a>
                      </div>
                    ))}
                  </div>
                  {portfolioHasMore && (
                    <div className="text-center py-8">
                      <Button
                        variant="outline"
                        onClick={() => {
                          const next = portfolioPage + 1;
                          setPortfolioPage(next);
                          fetchPortfolio(next, true);
                        }}
                        isLoading={portfolioLoading}
                      >
                        Load More
                      </Button>
                    </div>
                  )}
                </div>
              ) : portfolioFetched ? (
                <div className="text-center py-16">
                  <div className="text-6xl mb-6">🎨</div>
                  <h2 className="text-2xl font-semibold text-white mb-4">No portfolio items yet</h2>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
