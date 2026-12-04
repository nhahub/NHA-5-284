// filepath: src/routes/NotFoundPage.tsx
import { Link } from "react-router-dom";
import { CenteredCard } from "@/components/layout/CenteredCard";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <CenteredCard>
      <div className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-2xl">Page not found</h1>
          <p className="text-sm text-muted-foreground">The page you're looking for doesn't exist or has moved.</p>
        </div>
        <Button asChild>
          <Link to="/accounts">Go to accounts</Link>
        </Button>
      </div>
    </CenteredCard>
  );
}
