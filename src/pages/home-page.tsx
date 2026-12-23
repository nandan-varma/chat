import { Navigate } from "react-router";
import { useAuth } from "@/components/auth-provider";
import { AuthForm } from "@/components/auth-form";
import { Loader2, MessageSquare } from "lucide-react";
import { useDocumentTitle } from "@/lib/use-document-title";

export function HomePage() {
  const { user, loading } = useAuth();
  useDocumentTitle("Chats: Encrypted Real-Time Messaging in Your Browser");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (user) return <Navigate to="/room" replace />;

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2.5 mb-1">
            <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
              <MessageSquare className="h-5 w-5 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Chats</h1>
          </div>
          <p className="text-sm text-muted-foreground">Encrypted real-time messaging</p>
        </div>
        <AuthForm />
        <p className="text-center text-xs text-muted-foreground">
          <a
            href="https://www.nandan.fyi/projects/chat"
            className="transition-colors hover:text-foreground"
          >
            by Nandan Varma
          </a>
        </p>
      </div>
    </main>
  );
}
