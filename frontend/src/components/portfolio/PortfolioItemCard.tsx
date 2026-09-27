import { PortfolioItem } from '@/types';
import Button from '@/components/ui/Button';

interface PortfolioItemCardProps {
  item: PortfolioItem;
  isOwner?: boolean;
  onEdit?: (item: PortfolioItem) => void;
  onDelete?: (itemId: string) => void;
}

export default function PortfolioItemCard({
  item,
  isOwner = false,
  onEdit,
  onDelete,
}: PortfolioItemCardProps) {
  const handleEdit = () => {
    if (onEdit) {
      onEdit(item);
    }
  };

  const handleDelete = () => {
    if (onDelete && window.confirm('Are you sure you want to delete this portfolio item?')) {
      onDelete(item.id);
    }
  };

  const getMediaPreview = () => {
    if (item.type === 'video') {
      return (
        <div className="aspect-video bg-gray-600 flex items-center justify-center">
          <div className="text-center text-gray-400">
            <div className="text-4xl mb-2">🎥</div>
            <p className="text-sm">Video Content</p>
          </div>
        </div>
      );
    } else {
      // For images, try to show the actual image
      return (
        <div className="aspect-video bg-gray-600 flex items-center justify-center overflow-hidden">
          <img
            src={item.mediaUrl}
            alt={item.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              // Fallback to icon if image fails to load
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              target.parentElement!.innerHTML = `
                <div class="text-center text-gray-400">
                  <div class="text-4xl mb-2">🖼️</div>
                  <p class="text-sm">Image Content</p>
                </div>
              `;
            }}
          />
        </div>
      );
    }
  };

  return (
    <div className="bg-gray-700 rounded-lg overflow-hidden hover:bg-gray-650 transition-colors">
      {/* Media Preview */}
      {getMediaPreview()}

      {/* Item Info */}
      <div className="p-4">
        <h3 className="font-semibold text-white mb-1 line-clamp-1">{item.title}</h3>
        
        {item.game && (
          <p className="text-sm text-gray-400 mb-2">🎮 {item.game}</p>
        )}
        
        {item.description && (
          <p className="text-sm text-gray-300 line-clamp-2 mb-3">{item.description}</p>
        )}

        <div className="flex justify-between items-center">
          <a
            href={item.mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300 text-sm font-medium"
          >
            View {item.type === 'video' ? 'Video' : 'Image'} →
          </a>
          
          {isOwner && (
            <div className="flex space-x-2">
              <button
                onClick={handleEdit}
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
      </div>
    </div>
  );
}