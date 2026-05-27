import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import Navbar from './Navbar';
import * as fc from 'fast-check';

// Mock next-auth
jest.mock('@/lib/authContext', () => ({
  useAuth: jest.fn(),
}));

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock next/link
jest.mock('next/link', () => {
  return ({ children, href, ...props }: any) => {
    const handleClick = (e: any) => {
      e.preventDefault();
      const mockRouter = require('next/navigation').useRouter();
      mockRouter.push(href);
    };
    
    return (
      <a href={href} onClick={handleClick} {...props}>
        {children}
      </a>
    );
  };
});

import { useAuth } from '@/lib/authContext';
import { useRouter } from 'next/navigation';

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;

// Mock router
const mockPush = jest.fn();
const mockRouter = {
  push: mockPush,
  replace: jest.fn(),
  prefetch: jest.fn(),
  back: jest.fn(),
  forward: jest.fn(),
  refresh: jest.fn(),
};

describe('Navigation Property Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseRouter.mockReturnValue(mockRouter);
  });

  afterEach(() => {
    cleanup();
  });

  /**
   * Feature: ggconnect, Property 31: Navigation displays role-appropriate links
   * Validates: Requirements 13.1
   */
  test('Property 31: Navigation displays role-appropriate links', async () => {
    // Test each role individually to avoid conflicts
    const roles = ['player', 'creator', 'organization', 'viewer'] as const;
    
    for (const role of roles) {
      const userData = {
        userId: 123,
        name: `Test ${role}`,
        email: `test-${role}@example.com`,
        role,
      };

      // Mock session with user data
      mockUseAuth.mockReturnValue({
        user: {
          id: userData.userId.toString(),
          name: userData.name,
          email: userData.email,
          role: userData.role,
        } as any,
        token: 'mock-token',
        isLoading: false,
        login: jest.fn(),
        logout: jest.fn(),
        refreshUser: jest.fn(),
      });

      const { unmount } = render(<Navbar />);

      try {
        // All roles should see Feed link
        expect(screen.getByText('Feed')).toBeInTheDocument();
        expect(screen.getByText('Logout')).toBeInTheDocument();

        // Role-specific link visibility
        switch (role) {
          case 'player':
            expect(screen.getByText('My Profile')).toBeInTheDocument();
            expect(screen.getByText('Create Post')).toBeInTheDocument();
            expect(screen.queryByText('Talent Search')).not.toBeInTheDocument();
            expect(screen.queryByText('Shortlists')).not.toBeInTheDocument();
            expect(screen.queryByText('Post Job')).not.toBeInTheDocument();
            expect(screen.queryByText('My Organization')).not.toBeInTheDocument();
            break;

          case 'creator':
            expect(screen.getByText('My Profile')).toBeInTheDocument();
            expect(screen.getByText('Create Post')).toBeInTheDocument();
            expect(screen.queryByText('Talent Search')).not.toBeInTheDocument();
            expect(screen.queryByText('Shortlists')).not.toBeInTheDocument();
            expect(screen.queryByText('Post Job')).not.toBeInTheDocument();
            expect(screen.queryByText('My Organization')).not.toBeInTheDocument();
            break;

          case 'organization':
            expect(screen.getByText('My Organization')).toBeInTheDocument();
            expect(screen.getByText('Talent Search')).toBeInTheDocument();
            expect(screen.getByText('Shortlists')).toBeInTheDocument();
            expect(screen.getByText('Post Job')).toBeInTheDocument();
            expect(screen.queryByText('My Profile')).not.toBeInTheDocument();
            expect(screen.queryByText('Create Post')).not.toBeInTheDocument();
            break;

          case 'viewer':
            expect(screen.queryByText('My Profile')).not.toBeInTheDocument();
            expect(screen.queryByText('My Organization')).not.toBeInTheDocument();
            expect(screen.queryByText('Talent Search')).not.toBeInTheDocument();
            expect(screen.queryByText('Shortlists')).not.toBeInTheDocument();
            expect(screen.queryByText('Post Job')).not.toBeInTheDocument();
            expect(screen.queryByText('Create Post')).not.toBeInTheDocument();
            break;
        }

        // User name should be displayed
        expect(screen.getByText(userData.name)).toBeInTheDocument();
      } finally {
        unmount();
      }
    }
  });

  /**
   * Feature: ggconnect, Property 32: SPA navigation occurs without page reload
   * Validates: Requirements 13.5
   */
  test('Property 32: SPA navigation occurs without page reload', async () => {
    // Test organization role which has the most navigation options
    const userData = {
      userId: 456,
      name: 'Test Organization',
      email: 'test-org@example.com',
      role: 'organization' as const,
    };

    mockUseAuth.mockReturnValue({
      user: {
        id: userData.userId.toString(),
        name: userData.name,
        email: userData.email,
        role: userData.role,
      } as any,
      token: 'mock-token',
      isLoading: false,
      login: jest.fn(),
      logout: jest.fn(),
      refreshUser: jest.fn(),
    });

    const { unmount } = render(<Navbar />);

    try {
      // Test Feed navigation
      const feedLink = screen.getByText('Feed');
      fireEvent.click(feedLink);
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/feed');
      });
      mockPush.mockClear();

      // Test Organization profile navigation
      const organizationLink = screen.getByText('My Organization');
      fireEvent.click(organizationLink);
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith(`/profile/organization/${userData.userId}`);
      });
      mockPush.mockClear();

      // Test Talent Search navigation
      const talentSearchLink = screen.getByText('Talent Search');
      fireEvent.click(talentSearchLink);
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/talent-search');
      });
      mockPush.mockClear();

      // Test Shortlists navigation
      const shortlistsLink = screen.getByText('Shortlists');
      fireEvent.click(shortlistsLink);
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/shortlists');
      });
      mockPush.mockClear();

      // Test Post Job navigation
      const postJobLink = screen.getByText('Post Job');
      fireEvent.click(postJobLink);
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/posts/create-recruitment');
      });

      // Verify that router.push was called (SPA navigation)
      expect(mockPush).toHaveBeenCalled();
    } finally {
      unmount();
    }
  });

  /**
   * Test that navigation links have correct href attributes for accessibility
   */
  test('Property 32b: Navigation links have correct href attributes', () => {
    const userData = {
      userId: 123,
      name: 'Test User',
      email: 'test@example.com',
      role: 'organization' as const,
    };

    mockUseAuth.mockReturnValue({
      user: {
        id: userData.userId.toString(),
        name: userData.name,
        email: userData.email,
        role: userData.role,
      } as any,
      token: 'mock-token',
      isLoading: false,
      login: jest.fn(),
      logout: jest.fn(),
      refreshUser: jest.fn(),
    });

    const { unmount } = render(<Navbar />);

    try {
      // Check that links have proper href attributes for accessibility and SEO
      const feedLink = screen.getByRole('link', { name: /feed/i });
      expect(feedLink).toHaveAttribute('href', '/feed');

      const organizationLink = screen.getByRole('link', { name: /my organization/i });
      expect(organizationLink).toHaveAttribute('href', `/profile/${userData.role}/${userData.userId}`);

      const talentSearchLink = screen.getByRole('link', { name: /talent search/i });
      expect(talentSearchLink).toHaveAttribute('href', '/talent-search');

      const shortlistsLink = screen.getByRole('link', { name: /shortlists/i });
      expect(shortlistsLink).toHaveAttribute('href', '/shortlists');

      const postJobLink = screen.getByRole('link', { name: /post job/i });
      expect(postJobLink).toHaveAttribute('href', '/posts/create-recruitment');
    } finally {
      unmount();
    }
  });

  /**
   * Test unauthenticated state
   */
  test('Property 31b: Unauthenticated users see appropriate navigation', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      token: null,
      isLoading: false,
      login: jest.fn(),
      logout: jest.fn(),
      refreshUser: jest.fn(),
    });

    const { unmount } = render(<Navbar />);

    try {
      // Unauthenticated users should see login/signup links
      expect(screen.getByText('Login')).toBeInTheDocument();
      expect(screen.getByText('Sign Up')).toBeInTheDocument();

      // Should not see authenticated user links
      expect(screen.queryByText('Feed')).not.toBeInTheDocument();
      expect(screen.queryByText('My Profile')).not.toBeInTheDocument();
      expect(screen.queryByText('My Organization')).not.toBeInTheDocument();
      expect(screen.queryByText('Logout')).not.toBeInTheDocument();
    } finally {
      unmount();
    }
  });
});