// My profile page: Habiba Karim (F3, ACC-09, ACC-11, ACC-12)
import type { Metadata } from 'next';
import Link from 'next/link';
import { DeleteAccount } from '@/components/profile/DeleteAccount';
import { ProfileForm } from '@/components/profile/ProfileForm';
import { formatDate } from '@/lib/format-date';
import { getCurrencies } from '@/lib/reference';
import { serverApi } from '@/lib/server-api';
import { ROLE_LABELS, type Profile } from '@/types/profile';

export const metadata: Metadata = {
  title: 'My profile',
  // A private page: it should not appear in search results.
  robots: { index: false },
};

const buttonClasses =
  'inline-flex h-10 items-center justify-center rounded-card border border-gray-300 bg-white px-4 font-medium text-gray-700 hover:bg-gray-100 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// Dynamic rendering: this page shows the logged-in user's own data, so it is read on every request.
// A guest (401) is sent to the login page and back here afterwards (see serverApi).
export default async function ProfilePage() {
  const profile = await serverApi<Profile>('/users/me', '/profile');
  // The list only fills the currency dropdown: if it fails, the saved currency is still selectable.
  const currencies = await getCurrencies().catch((): string[] => []);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8 px-4 py-10">
      <h1 className="text-3xl font-bold">My profile</h1>

      <section aria-labelledby="account-heading" className="flex flex-col gap-3">
        <h2 id="account-heading" className="text-xl font-semibold">
          Account
        </h2>
        <dl className="grid grid-cols-1 gap-3 rounded-card border border-gray-200 p-5 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted-500">Email</dt>
            <dd className="font-medium wrap-break-word">{profile.email}</dd>
          </div>
          <div>
            <dt className="text-muted-500">Account type</dt>
            <dd className="font-medium">{ROLE_LABELS[profile.role]}</dd>
          </div>
          <div>
            <dt className="text-muted-500">Member since</dt>
            <dd className="font-medium">{formatDate(profile.createdAt)}</dd>
          </div>
        </dl>
        <p className="text-sm text-muted-500">Your email address cannot be changed.</p>
      </section>

      <section aria-labelledby="details-heading" className="flex flex-col gap-3">
        <h2 id="details-heading" className="text-xl font-semibold">
          Your details
        </h2>
        <ProfileForm profile={profile} currencies={currencies} />
      </section>

      <section aria-labelledby="password-heading" className="flex flex-col gap-3">
        <h2 id="password-heading" className="text-xl font-semibold">
          Password
        </h2>
        <div>
          <Link href="/change-password" className={buttonClasses}>
            Change password
          </Link>
        </div>
      </section>

      {/* Only travellers can deactivate themselves here: admin and moderator accounts are managed by an administrator. */}
      {profile.role === 'user' && <DeleteAccount />}
    </div>
  );
}
