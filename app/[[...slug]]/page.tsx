import { PageHeader } from "@/components/PageHeader";
import { PAGES } from "@/lib/pages";

export const dynamicParams = false;
export function generateStaticParams() {
  return PAGES.filter(([, href]) => href !== "/projects").map(([, href]) => ({ slug: href.split("/").filter(Boolean) }));
}

export default async function NotMoved({ params }: { params: Promise<{ slug?: string[] }> }) {
  const href = "/" + ((await params).slug ?? []).join("/");
  const name = PAGES.find(([, h]) => h === href)?.[0] ?? "EngView";
  return (
    <>
      <PageHeader eyebrow="Engineering Division" title={name} icon="EV" />
      <p className="note">This page has not been moved yet. Use the current app for it.</p>
    </>
  );
}
