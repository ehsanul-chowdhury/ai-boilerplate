'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';

export function OAuthButtons() {
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handleOAuth = async (provider: 'google' | 'github') => {
    setIsLoading(provider);

    try {
      const supabase = createClient();
      await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
    } catch (error) {
      console.error('OAuth error:', error);
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-white px-2 text-gray-500">Or continue with</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => handleOAuth('google')}
          disabled={isLoading === 'google'}
        >
          {isLoading === 'google' ? 'Loading...' : 'Google'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => handleOAuth('github')}
          disabled={isLoading === 'github'}
        >
          {isLoading === 'github' ? 'Loading...' : 'GitHub'}
        </Button>
      </div>
    </div>
  );
}
