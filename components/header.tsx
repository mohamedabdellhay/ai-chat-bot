"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronDown, HelpCircle, FileText } from "lucide-react";
import LoginModal from "./LoginModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { DocumentManager } from "./document-manager";

export function Header() {
  const router = useRouter();
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch("/api/verify");
        const data = await res.json();
        setIsAuthenticated(data.authenticated);
      } catch (error) {
        console.error("Error checking auth:", error);
      }
    };

    checkAuth();
  }, []);

  const handleLogout = async () => {
    try {
      // Clear the cookie by setting it to expire
      document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      setIsAuthenticated(false);
      router.push("/login");
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  return (
    <>
      <header className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <ChatGPTLogo className="size-7" />
          <button className="flex items-center gap-1 text-lg font-medium text-foreground hover:opacity-80">
            Abdellhay
            <ChevronDown className="size-4 text-muted-foreground" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="rounded-full border-border px-4 text-sm font-medium bg-transparent gap-2"
                  >
                    <FileText className="size-4" />
                    Documents
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Uploaded Documents</DialogTitle>
                  </DialogHeader>
                  <DocumentManager />
                </DialogContent>
              </Dialog>
              <Button
                className="rounded-full bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
                onClick={handleLogout}
              >
                Log out
              </Button>
            </>
          ) : (
            <>
              <Button
                className="rounded-full bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
                onClick={() => setIsLoginOpen(true)}
              >
                Log in
              </Button>
              <Button
                variant="outline"
                className="rounded-full border-border px-4 text-sm font-medium bg-transparent"
              >
                Sign up for free
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" className="rounded-full">
            <HelpCircle className="size-5 text-muted-foreground" />
          </Button>
        </div>
      </header>

      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </>
  );
}

function ChatGPTLogo({ className }: { className?: string }) {
  return (
    <img
      src="/icon.jpg"
      alt="ChatGPT Logo"
      className={className}
      style={{ borderRadius: "50%" }}
    />
  );
}
