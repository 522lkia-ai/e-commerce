import PageHeader from "@/components/page-header/PageHeader";
import Card from "@/components/ui/Card";

export default function Blank() {
  return (
    <>
      <PageHeader title="Blank Page" description="Copy this file to start a new page." />
      <Card className="p-6">
        <h2 className="card-title">Content</h2>
        <p className="mt-2 text-sm text-muted">Your page content goes here.</p>
      </Card>
    </>
  );
}
