import { WebsiteEnquiryForm } from "@/components/public/website-enquiry-form";

export default function EnquirePage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-16">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Enquire</h1>
        <p className="text-sm text-muted-foreground">Tell the gym how to reach you. You do not need an account.</p>
      </div>
      <WebsiteEnquiryForm />
    </main>
  );
}
