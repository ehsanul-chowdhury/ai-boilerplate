'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, CheckCircle, XCircle, Building2 } from 'lucide-react';
import api from '@/lib/api/client';
import { useAuth } from '@/providers/auth-provider';
import { getErrorMessage } from '@/lib/api/errors'

interface InvitationDetails {
  id: string;
  email: string;
  role: string;
  organizationId: string;
  organizationName?: string;
  expiresAt: string;
}

export default function AcceptInvitePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const token = params.token as string;

  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const loadInvitation = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/invitations/${token}`);
      setInvitation(response.data);
    } catch (err) {
      console.error('Error loading invitation:', err);
      setError(
        getErrorMessage(err, 'Failed to load invitation. It may have expired or been revoked.')
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvitation();
  }, [token]);

  const handleAccept = async () => {
    if (!user) {
      // Redirect to register with return URL for new users
      router.push(`/register?returnUrl=/accept-invite/${token}`);
      return;
    }

    try {
      setAccepting(true);
      setError(null);

      await api.post(`/invitations/${token}/accept`);
      setSuccess(true);

      // Redirect to dashboard after 2 seconds with full page reload
      // to ensure OrganizationProvider reloads the new organization
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 2000);
    } catch (err) {
      console.error('Error accepting invitation:', err);
      setError(getErrorMessage(err, 'Failed to accept invitation'));
      setAccepting(false);
    }
  };

  const handleLogin = () => {
    router.push(`/login?returnUrl=/accept-invite/${token}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error && !invitation) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-red-100 p-3">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
            </div>
            <CardTitle className="text-center">Invalid Invitation</CardTitle>
            <CardDescription className="text-center">
              {error}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => router.push('/dashboard')}
              className="w-full"
              variant="outline"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="rounded-full bg-green-100 p-3">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-center">Invitation Accepted!</CardTitle>
            <CardDescription className="text-center">
              You&apos;ve successfully joined the organization.
              <br />
              Redirecting to dashboard...
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-center mb-4">
            <div className="rounded-full bg-primary/10 p-3">
              <Building2 className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-center">You&apos;ve Been Invited!</CardTitle>
          <CardDescription className="text-center">
            You&apos;ve been invited to join as a <strong>{invitation?.role}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!user && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
              To accept this invitation, you need to create an account or sign in.
            </div>
          )}

          {user && invitation?.email !== user.email && (
            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
              This invitation was sent to <strong>{invitation?.email}</strong>.
              <br />
              You are signed in as <strong>{user.email}</strong>.
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {error}
            </div>
          )}

          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong>Invited to:</strong> {invitation?.organizationName || 'Organization'}
            </p>
            <p>
              <strong>Role:</strong> {invitation?.role}
            </p>
            <p>
              <strong>Expires:</strong>{' '}
              {invitation?.expiresAt
                ? new Date(invitation.expiresAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                : 'N/A'}
            </p>
          </div>

          {!user ? (
            <div className="space-y-2">
              <Button
                onClick={handleAccept}
                className="w-full"
                disabled={accepting}
              >
                Create Account & Accept
              </Button>
              <Button
                onClick={handleLogin}
                variant="outline"
                className="w-full"
                disabled={accepting}
              >
                Sign In to Accept
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button
                onClick={() => router.push('/dashboard')}
                variant="outline"
                className="flex-1"
                disabled={accepting}
              >
                Decline
              </Button>
              <Button
                onClick={handleAccept}
                className="flex-1"
                disabled={accepting}
              >
                {accepting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Accepting...
                  </>
                ) : (
                  'Accept Invitation'
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
