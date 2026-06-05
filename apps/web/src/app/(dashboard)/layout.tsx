"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { SessionKeepAlive } from "@/components/SessionKeepAlive";
import { authApi, clearSession, getToken, type User } from "@/lib/api";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    authApi
      .me()
      .then(setUser)
      .catch(() => {
        clearSession();
        router.push("/login");
      });
  }, [router]);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="flex h-14 items-center justify-between border-b border-neutral-800 px-4">
        <Link href="/projects" className="font-semibold text-white">
          DataFlow Studio
        </Link>
        <div className="flex items-center gap-4 text-sm">
          {user && <span className="text-neutral-400">{user.display_name}</span>}
          <button
            type="button"
            className="text-neutral-500 hover:text-white"
            onClick={() => {
              clearSession();
              router.push("/login");
            }}
          >
            Logout
          </button>
        </div>
      </header>
      <SessionKeepAlive />
      {children}
    </div>
  );
}
