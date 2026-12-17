import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import Card from "@/components/ui/Card";

export default function NotFound() {
  return (
    <Card className="mx-auto mt-10 max-w-md p-8 text-center">
      <p className="text-5xl font-extrabold text-ink">404</p>
      <p className="mt-2 text-sm text-muted">This page does not exist.</p>
      <Link to={all_routes.index} className="btn-primary mt-5">Back to dashboard</Link>
    </Card>
  );
}
