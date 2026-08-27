import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { SearchPanel } from "@/components/search/search-panel";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage() {
  // Results come from an authenticated endpoint, so the page requires a session
  // too — otherwise the input would render only to fail on first keystroke.
  await requireUser();

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:px-8 md:py-14">
      <PageHeader title="Search" />
      <SearchPanel autoFocus />
    </div>
  );
}
