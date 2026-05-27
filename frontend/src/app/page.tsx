import Link from 'next/link';
import Button from '@/components/ui/Button';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-900">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="relative z-10 pb-8 bg-gray-900 sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32">
            <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 lg:px-8 xl:mt-28">
              <div className="sm:text-center lg:text-left">
                <h1 className="text-4xl tracking-tight font-extrabold text-white sm:text-5xl md:text-6xl">
                  <span className="block xl:inline">Connect with the</span>{' '}
                  <span className="block text-blue-400 xl:inline">Gaming Community</span>
                </h1>
                <p className="mt-3 text-base text-gray-300 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                  GGConnect is the professional talent discovery platform for the gaming and esports industry. 
                  Showcase your skills, discover opportunities, and connect with teams and creators.
                </p>
                <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start">
                  <div className="rounded-md shadow">
                    <Link href="/signup">
                      <Button size="lg" className="w-full sm:w-auto">
                        Get Started
                      </Button>
                    </Link>
                  </div>
                  <div className="mt-3 sm:mt-0 sm:ml-3">
                    <Link href="/feed">
                      <Button variant="outline" size="lg" className="w-full sm:w-auto">
                        Browse Feed
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </main>
          </div>
        </div>
        <div className="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2">
          <div className="h-56 w-full bg-gradient-to-br from-blue-600 to-purple-700 sm:h-72 md:h-96 lg:w-full lg:h-full flex items-center justify-center">
            <div className="text-center text-white">
              <div className="text-6xl mb-4">🎮</div>
              <p className="text-xl font-semibold">Join the Community</p>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-12 bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="lg:text-center">
            <h2 className="text-base text-blue-400 font-semibold tracking-wide uppercase">Features</h2>
            <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-white sm:text-4xl">
              Everything you need to succeed
            </p>
          </div>

          <div className="mt-10">
            <div className="space-y-10 md:space-y-0 md:grid md:grid-cols-3 md:gap-x-8 md:gap-y-10">
              {/* Feature 1 - Players */}
              <div className="relative">
                <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-blue-500 text-white">
                  <span className="text-xl">🏆</span>
                </div>
                <p className="ml-16 text-lg leading-6 font-medium text-white">For Players</p>
                <dd className="mt-2 ml-16 text-base text-gray-300">
                  Showcase your competitive achievements, tournament history, and skills. 
                  Get discovered by esports organizations looking for talent.
                </dd>
                <div className="mt-4 ml-16">
                  <Link href="/signup?role=player">
                    <Button variant="outline" size="sm">Join as Player</Button>
                  </Link>
                </div>
              </div>

              {/* Feature 2 - Creators */}
              <div className="relative">
                <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-purple-500 text-white">
                  <span className="text-xl">🎬</span>
                </div>
                <p className="ml-16 text-lg leading-6 font-medium text-white">For Creators</p>
                <dd className="mt-2 ml-16 text-base text-gray-300">
                  Display your content portfolio, social media presence, and creative work. 
                  Connect with brands and organizations for collaborations.
                </dd>
                <div className="mt-4 ml-16">
                  <Link href="/signup?role=creator">
                    <Button variant="outline" size="sm">Join as Creator</Button>
                  </Link>
                </div>
              </div>

              {/* Feature 3 - Organizations */}
              <div className="relative">
                <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-green-500 text-white">
                  <span className="text-xl">🏢</span>
                </div>
                <p className="ml-16 text-lg leading-6 font-medium text-white">For Organizations</p>
                <dd className="mt-2 ml-16 text-base text-gray-300">
                  Discover and recruit top gaming talent. Search by game, region, rank, and more. 
                  Manage shortlists and post recruitment opportunities.
                </dd>
                <div className="mt-4 ml-16">
                  <Link href="/signup?role=organization">
                    <Button variant="outline" size="sm">Join as Organization</Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gray-900">
        <div className="max-w-2xl mx-auto text-center py-16 px-4 sm:py-20 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            <span className="block">Ready to level up?</span>
            <span className="block text-blue-400">Start your journey today.</span>
          </h2>
          <p className="mt-4 text-lg leading-6 text-gray-300">
            Join thousands of gamers, creators, and organizations already using GGConnect 
            to build their careers and find opportunities in esports.
          </p>
          <Link href="/signup">
            <Button size="lg" className="mt-8">
              Create Your Profile
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
