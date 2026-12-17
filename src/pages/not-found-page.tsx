import { Link } from "react-router";
import { useDocumentTitle } from "@/lib/use-document-title";

export function NotFoundPage() {
  useDocumentTitle("Page not found — Chats");

  return (
    <main className="flex min-h-screen items-center justify-center px-4 text-center">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you are looking for does not exist.
        </p>
        <Link to="/" className="text-sm font-medium underline underline-offset-4">
          Go home
        </Link>
      </div>
    </main>
  );
}
