import Link from 'next/link';
import Button from '@/components/ui/Button';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <h1 className="text-6xl font-bold text-red-500 mb-4">403</h1>
          <h2 className="text-2xl font-semibold text-white mb-2">Access Denied</h2>
          <p className="text-gray-400">
            You don't have permission to access this page.
          </p>
        </div>
        
        <div className="space-y-4">
          <Link href="/feed">
            <Button className="w-full">Go to Feed</Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" className="w-full">Go Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}