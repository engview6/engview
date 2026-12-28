import { PageHeader } from "@/components/PageHeader";

// Pages the Streamlit app also only announces, with the same wording.
const PAGES: Record<string, { eyebrow: string; title: string; description: string; icon: string; note?: string }> = {
  "fiji-investment": { eyebrow: "Investment Portfolio", title: "Fiji Investment", icon: "🌴", description: "Track investment opportunities, feasibility, land securing and implementation milestones.", note: "Fiji investment management workspace is being developed." },
  "other-special-projects": { eyebrow: "Engineering Portfolio", title: "Other Special Projects", icon: "🧭", description: "A workspace for cross-estate engineering initiatives and strategic projects." },
  "payments": { eyebrow: "Financial Control", title: "Payments", icon: "💳", description: "Monitor project payments, commitments and financial progress.", note: "Payment management workspace is being developed." },
  "project-budgets": { eyebrow: "Financial Control", title: "Project Budgets", icon: "📊", description: "Review approved budgets, awarded values, variations and balances.", note: "Project budget management workspace is being developed." },
  "board-approvals": { eyebrow: "Governance", title: "Board Approvals", icon: "📋", description: "Track board submissions, approval decisions and supporting documents.", note: "Board approval tracking workspace is being developed." },
};

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(PAGES).map((slug) => ({ slug }));

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { note, ...header } = PAGES[(await params).slug];
  return (
    <>
      <PageHeader {...header} />
      {note && <p className="ok">{note}</p>}
    </>
  );
}
