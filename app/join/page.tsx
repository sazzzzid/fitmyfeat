import { JoinScreen } from "@/components/public/join-screen";

export default function JoinPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Join a gym</h1>
        <p className="text-sm text-muted-foreground">Scan the code at the gym, then send your name, contact, and one photo.</p>
      </div>
      <JoinScreen />
    </main>
  );
}
