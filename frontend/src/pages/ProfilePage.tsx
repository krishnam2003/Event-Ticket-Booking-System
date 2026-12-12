import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Shield, User as UserIcon, Calendar, LogOut } from 'lucide-react';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import { authService } from '../services/authService';
import { User } from '../types';
import { formatShortDate } from '../utils/formatters';

export function ProfilePage() {
  const { user: contextUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<User | null>(contextUser);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const fresh = await authService.getMe();
      setProfile(fresh);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load profile details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  if (loading) return <LoadingSpinner fullPage label="Loading profile..." />;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Account Profile</h1>
      <p className="mt-1 text-sm text-slate-600">Your verified identity and account privileges.</p>

      {error && (
        <div className="mt-6">
          <ErrorAlert message={error} onRetry={() => void loadProfile()} />
        </div>
      )}

      {profile && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <UserIcon className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">{profile.name}</h2>
              <span
                className={`mt-1 inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${
                  profile.role === 'ADMIN'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {profile.role}
              </span>
            </div>
          </div>

          <dl className="mt-6 space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <Mail className="h-4 w-4" />
                Email Address
              </dt>
              <dd className="font-semibold text-slate-900">{profile.email}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <Shield className="h-4 w-4" />
                Account Role
              </dt>
              <dd className="font-semibold text-slate-900">{profile.role}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-slate-500">
                <Calendar className="h-4 w-4" />
                Member Since
              </dt>
              <dd className="font-semibold text-slate-900">{formatShortDate(profile.createdAt)}</dd>
            </div>
          </dl>

          <div className="mt-8 border-t border-slate-100 pt-6">
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
