import { PortfolioItem } from '@/types';
import PortfolioItemCard from './PortfolioItemCard';

interface PortfolioGridProps {
  items: PortfolioItem[];
  isOwner?: boolean;
  onEdit?: (item: PortfolioItem) => void;
  onDelete?: (itemId: string) => void;
}

export default function PortfolioGrid({
  items,
  isOwner = false,
  onEdit,
  onDelete,
}: PortfolioGridProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-6xl mb-4">📁</div>
        <h3 className="text-lg font-medium text-white mb-2">No Portfolio Items</h3>
        <p className="text-gray-400">
          {isOwner 
            ? "Start building your portfolio by adding your best work."
            : "No portfolio items have been added yet."
          }
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((item) => (
        <PortfolioItemCard
          key={item.id}
          item={item}
          isOwner={isOwner}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}