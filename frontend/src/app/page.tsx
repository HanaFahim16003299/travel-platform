import { Button } from '@/components/ui/Button';

export default function Home() {
  return (
    <main className="flex flex-wrap items-center gap-4 p-10">
      <Button>Book now</Button>
      <Button variant="secondary">Details</Button>
      <Button variant="danger" size="small">Cancel</Button>
      <Button variant="ghost" size="large">Skip</Button>
      <Button isLoading>Paying</Button>
      <Button variant="secondary" isLoading>Saving</Button>
      <Button disabled>Disabled</Button>
    </main>
  );
}