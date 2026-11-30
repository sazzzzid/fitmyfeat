import { OwnerWebsite } from "@/components/owner/owner-website";
import { PageHeader } from "@/components/layout/page-header";

export default function OwnerWebsitePage() {
  return (
    <>
      <PageHeader
        title="Website Management"
        description="The words, photos, and domain for the public gym page."
      />
      <OwnerWebsite />
    </>
  );
}
