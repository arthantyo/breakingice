"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { socket } from "@/lib/socket";
import { Spinner } from "@/components/ui/spinner";
import { Logo } from "@/components/Logo";

export default function LobbyPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    function onWaiting() {
      setStatus("Waiting for another professional...");
    }

    function onMatchFound({ roomId }: { roomId: string }) {
      setStatus("Match found! Connecting...");
      router.push(`/room/${roomId}`);
    }

    socket.on("waiting", onWaiting);
    socket.on("match-found", onMatchFound);

    return () => {
      socket.off("waiting", onWaiting);
      socket.off("match-found", onMatchFound);
    };
  }, [router]);

  function handleMatchmake() {
    setLoading(true);
    setStatus("Finding someone for you...");
    socket.emit("find-match");
  }

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black font-sans">
      {/* Navbar */}
      <header className="w-full  px-6 py-4 flex items-center justify-center">
        <Logo />
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-md text-center space-y-6">
          <Button
            size="lg"
            onClick={handleMatchmake}
            className="w-full rounded-full py-8 text-lg cursor-pointer  bg-blue-600 hover:bg-blue-600/85"
            disabled={loading}
          >
            {loading && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "Searching..." : "Enter Matchmaking"}
          </Button>
          {status && (
            <p className="text-sm text-black/60 dark:text-white/60">{status}</p>
          )}
        </div>
      </main>
    </div>
  );
}
