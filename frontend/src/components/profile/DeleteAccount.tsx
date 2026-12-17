'use client';
// Deactivate my account (ACC-12): Habiba Karim (F3)
//
// Not built on useAction on purpose: a WRONG PASSWORD is also a 401 here, and useAction
// treats every 401 as "the session ended" and sends the person to the login page.
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/components/auth/AuthProvider';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/itinerary-format';

export function DeleteAccount() {
  const { logout } = useAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [serverError, setServerError] = useState('');
  const [pending, setPending] = useState(false);

  function close() {
    setOpen(false);
    setPassword('');
    setPasswordError(undefined);
    setServerError('');
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError('');
    if (!password) {
      setPasswordError('Enter your password to confirm.');
      return;
    }
    setPasswordError(undefined);

    setPending(true);
    try {
      await api('/users/me', { method: 'DELETE', json: { password } });
      showToast('Your account was deactivated.', 'success');
      close();
      await logout();
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setPasswordError('That password is not correct.');
      } else {
        // 409: upcoming bookings or a booking waiting for payment. The message says which.
        setServerError(errorMessage(error));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="delete-heading" className="flex flex-col gap-3 rounded-card border border-danger-600/40 p-5">
      <h2 id="delete-heading" className="text-xl font-semibold text-danger-700">
        Deactivate account
      </h2>
      <p className="text-muted-500">
        You will be logged out and will not be able to log in again. You cannot do this while you have upcoming
        confirmed bookings or a booking waiting for payment.
      </p>
      <div>
        <Button variant="danger" onClick={() => setOpen(true)}>
          Deactivate my account
        </Button>
      </div>

      <Modal open={open} title="Deactivate your account?" onClose={close} hideCloseButton>
        <p className="mb-4 text-muted-500">Type your password to confirm. This cannot be undone from here.</p>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={passwordError}
          />
          {serverError && (
            <p role="alert" className="rounded-card bg-red-50 px-3 py-2 text-sm text-danger-700">
              {serverError}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" isLoading={pending}>
              Deactivate account
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
