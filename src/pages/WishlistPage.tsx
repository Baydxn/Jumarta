import React from 'react';
import { Heart } from 'lucide-react';
import { useStore } from '../store/useStore';
import { ProductCard } from '../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const { wishlist, setActiveTab, getItem } = useStore();
  const savedItems = wishlist.map((id) => getItem(id)).filter((i): i is NonNullable<typeof i> => Boolean(i));

  if (savedItems.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 pt-16 pb-16 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FFF2EC] text-[#F05206]">
          <Heart className="h-9 w-9" />
        </div>
        <h1 className="mt-5 text-xl font-extrabold text-neutral-950">Nothing saved yet</h1>
        <p className="mt-1.5 text-sm text-neutral-500">
          Tap the heart icon on any product or service to keep it handy here.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('categories', { category: 'All' })}
          className="mt-6 rounded-full bg-[#F05206] px-7 py-3 text-sm font-extrabold text-white shadow-lg shadow-orange-200 transition hover:bg-[#D94600]"
        >
          Explore Marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-3 pt-4 pb-8 sm:px-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-neutral-950">Wishlist</h1>
        <p className="text-xs text-neutral-500">
          {savedItems.length} saved item{savedItems.length === 1 ? '' : 's'}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
        {savedItems.map((item) => (
          <ProductCard key={item.id} item={item} variant="grid" />
        ))}
      </div>
    </div>
  );
};
