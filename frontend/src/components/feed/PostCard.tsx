import Link from 'next/link';
import { Post, User } from '@/types';

interface PostCardProps {
  post: Post;
  author?: User;
  onEdit?: () => void;
  onDelete?: () => void;
  isOwner?: boolean;
}

export default function PostCard({ 
  post, 
  author, 
  onEdit, 
  onDelete, 
  isOwner = false 
}: PostCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) {
        return `${diffInDays}d ago`;
      } else {
        return date.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
        });
      }
    }
  };

  const getAuthorProfileLink = () => {
    if (!author) return '#';
    return `/profile/${author.role}/${author.id}`;
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      onDelete?.();
    }
  };

  return (
    <div className={`bg-gray-800 rounded-lg p-6 ${
      post.type === 'recruitment' ? 'border-l-4 border-green-500' : 'border-l-4 border-blue-500'
    }`}>
      {/* Post Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          {/* Author Avatar */}
          <Link href={getAuthorProfileLink()}>
            <div className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-600 transition-colors">
              <span className="text-sm font-medium text-white">
                {author?.name?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
          </Link>

          {/* Author Info */}
          <div>
            <div className="flex items-center space-x-2">
              <Link 
                href={getAuthorProfileLink()}
                className="font-medium text-white hover:text-blue-400 transition-colors"
              >
                {author?.name || 'Unknown User'}
              </Link>
              <span className="text-xs text-gray-400 capitalize">
                {author?.role || 'user'}
              </span>
              {post.type === 'recruitment' && (
                <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded font-medium">
                  HIRING
                </span>
              )}
            </div>
            <div className="text-xs text-gray-400">
              {formatDate(post.createdAt)}
            </div>
          </div>
        </div>

        {/* Actions */}
        {isOwner && (
          <div className="flex space-x-2">
            <button
              onClick={onEdit}
              className="text-gray-400 hover:text-white text-sm"
            >
              Edit
            </button>
            <button
              onClick={handleDelete}
              className="text-red-400 hover:text-red-300 text-sm"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Post Metadata for Recruitment */}
      {post.type === 'recruitment' && (
        <div className="flex items-center space-x-4 text-sm text-gray-400 mb-3">
          {post.game && <span>🎮 {post.game}</span>}
          {post.targetRole && <span>👤 Looking for {post.targetRole}</span>}
          {post.region && <span>📍 {post.region}</span>}
        </div>
      )}

      {/* Post Content */}
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-white mb-2">{post.title}</h3>
        <div className="text-gray-300 whitespace-pre-wrap">
          {post.body.length > 300 ? (
            <>
              {post.body.substring(0, 300)}...
              <button className="text-blue-400 hover:text-blue-300 ml-1">
                Read more
              </button>
            </>
          ) : (
            post.body
          )}
        </div>
      </div>

      {/* Media */}
      {post.mediaUrl && (
        <div className="mb-4">
          <div className="bg-gray-700 rounded-lg overflow-hidden">
            <img
              src={post.mediaUrl}
              alt="Post media"
              className="w-full h-auto max-h-96 object-cover"
              onError={(e) => {
                // Hide image if it fails to load
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
              }}
            />
          </div>
        </div>
      )}

      {/* Post Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-700">
        <div className="flex items-center space-x-4">
          <button className="flex items-center space-x-1 text-gray-400 hover:text-blue-400 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            <span className="text-sm">Like</span>
          </button>
          
          <button className="flex items-center space-x-1 text-gray-400 hover:text-blue-400 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a8.955 8.955 0 01-2.697-.413l-2.725.725.725-2.725A8.955 8.955 0 013 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
            </svg>
            <span className="text-sm">Comment</span>
          </button>
        </div>

        <div className="flex items-center space-x-2">
          <button className="text-gray-400 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}