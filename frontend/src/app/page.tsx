import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export default function Home() {
  return (
    <main className="flex max-w-sm flex-col gap-4 p-10">
      <Input label="Email" type="email" hint="We never share it" />
      <Input label="Password" type="password" error="Password is too short" />
      <Button>Book now</Button>
    </main>
  );
}
