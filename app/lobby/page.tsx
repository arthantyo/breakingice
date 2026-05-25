"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { socket } from "@/lib/socket";
import { Spinner } from "@/components/ui/spinner";
import { Logo } from "@/components/Logo";
import {
  Camera,
  TradeUpIcon,
  Up,
  X,
  Menu,
  X as Close,
  History,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { getUserConnections } from "@/lib/connections";

export default function LobbyPage() {
  const router = useRouter();
  const { data: session } = useSession();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showConnectionHistory, setShowConnectionHistory] = useState(false);
  const [connections, setConnections] = useState<any[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(true);
  const [weeklyCount, setWeeklyCount] = useState(0);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);

  const interestOptions = [
    "Technology",
    "Design",
    "Marketing",
    "Finance",
    "Entrepreneurship",
    "Sales",
    "Product Management",
    "Data Science",
    "AI/ML",
    "Startups",
    "Investing",
    "Networking",
  ];

  // 🎥 Start camera on mount
  useEffect(() => {
    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Camera error:", err);
        setStatus("Camera permission denied");
      }
    }

    startCamera();

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // 📊 Fetch connection history
  useEffect(() => {
    async function fetchConnections() {
      if (!session?.user?.email) return;

      try {
        setConnectionsLoading(true);
        const allConnections = await getUserConnections(session.user.email);
        setConnections(allConnections);

        // Count connections from this week
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const thisWeek = allConnections.filter((conn) => {
          const acceptedDate = new Date(conn.accepted_at);
          return acceptedDate >= weekAgo;
        });
        setWeeklyCount(thisWeek.length);
      } catch (err) {
        console.error("Error fetching connections:", err);
        setConnections([]);
        setWeeklyCount(0);
      } finally {
        setConnectionsLoading(false);
      }
    }

    fetchConnections();
  }, [session?.user?.email]);

  // 🎯 Check if user needs onboarding
  useEffect(() => {
    async function checkOnboarding() {
      if (!session?.user?.email) return;

      try {
        const res = await fetch(
          `/api/user-profile?email=${session.user.email}`,
        );
        const data = await res.json();

        if (!data.interests || data.interests.length === 0) {
          setShowOnboarding(true);
        } else {
          setSelectedInterests(data.interests);
        }
      } catch (err) {
        console.error("Error checking onboarding:", err);
        setShowOnboarding(true);
      }
    }

    checkOnboarding();
  }, [session?.user?.email]);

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
    socket.emit("find-match", { interests: selectedInterests });
  }

  function toggleCamera() {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setCameraEnabled((prev) => !prev);
    }
  }

  function removeCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    streamRef.current = null;
    setCameraEnabled(false);
  }

  async function handleSaveInterests() {
    if (selectedInterests.length === 0) {
      alert("Please select at least one interest");
      return;
    }

    try {
      setOnboardingLoading(true);
      const res = await fetch("/api/user-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: session?.user?.email,
          interests: selectedInterests,
        }),
      });

      if (res.ok) {
        setShowOnboarding(false);
      } else {
        alert("Failed to save interests");
      }
    } catch (err) {
      console.error("Error saving interests:", err);
      alert("Error saving interests");
    } finally {
      setOnboardingLoading(false);
    }
  }

  function toggleInterest(interest: string) {
    setSelectedInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest],
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-black font-sans">
      {/* Navbar */}
      <header className="w-full px-6 py-4 flex items-center justify-between border-b border-black/10 dark:border-white/10">
        {/* Settings Button (Top Left) */}
        <div className="relative">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg transition"
            title="Settings"
          >
            <HugeiconsIcon icon={Menu} className="h-6 w-6" />
          </button>

          {/* Settings Dropdown */}
          {showSettings && (
            <div className="absolute left-0 mt-2 w-48 bg-white dark:bg-black/90 border border-black/20 dark:border-white/20 rounded-lg shadow-lg z-50">
              <button
                onClick={() => {
                  setShowPreferencesModal(true);
                  setShowSettings(false);
                }}
                className="w-full text-left px-4 py-3 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition text-black dark:text-white font-medium"
              >
                Change Preferences
              </button>
              <button
                onClick={() => {
                  setShowSettings(false);
                  signOut({ redirect: true, callbackUrl: "/" });
                }}
                className="w-full text-left px-4 py-3 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition text-red-600 dark:text-red-400 font-medium"
              >
                Logout
              </button>
            </div>
          )}
        </div>

        {/* Logo (Center) */}
        <Logo />

        {/* Connection History Button (Top Right) */}
        <button
          onClick={() => setShowConnectionHistory(!showConnectionHistory)}
          className="p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg transition relative"
          title="Network History"
        >
          <HugeiconsIcon icon={History} className="h-6 w-6" />
          {connections.length > 0 && (
            <span className="absolute top-0 right-0 h-5 w-5 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center font-medium">
              {connections.length}
            </span>
          )}
        </button>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-md text-center space-y-4 mb-8">
          {/* 🎥 YOUR VIDEO */}

          <div className="text-left">
            <h1 className="font-medium">
              Welcome, {session?.user?.name || "Professional"}!
            </h1>
            <p className="text-sm inline-flex items-center gap-1 text-black/60 dark:text-white/60">
              You connected with {weeklyCount}{" "}
              {weeklyCount === 1 ? "person" : "people"} this week{" "}
              <span>
                <HugeiconsIcon
                  icon={TradeUpIcon}
                  className="h-4 w-4 text-blue-700"
                />
              </span>
            </p>
          </div>

          <div className="flex justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full min-w-full min-h-full rounded-xl bg-black object-cover border"
            />
          </div>

          {/* CAMERA CONTROLS */}

          {/* BUTTON */}
          <Button
            size="lg"
            onClick={handleMatchmake}
            className="w-full rounded-full py-8 text-lg cursor-pointer bg-blue-600 hover:bg-blue-600/85"
            disabled={loading}
          >
            {loading && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? "Searching..." : "Start Networking"}
          </Button>

          {status && (
            <p className="text-sm text-black/60 dark:text-white/60">{status}</p>
          )}
        </div>
      </main>

      {/* Connection History Modal */}
      {showConnectionHistory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40 p-4">
          <div className="bg-white dark:bg-black border border-black/20 dark:border-white/20 rounded-lg shadow-xl w-full max-w-md max-h-96 flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-black/10 dark:border-white/10">
              <h2 className="text-lg font-semibold">Network History</h2>
              <button
                onClick={() => setShowConnectionHistory(false)}
                className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded transition"
              >
                <HugeiconsIcon icon={Close} className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {connectionsLoading ? (
                <div className="flex justify-center items-center h-full">
                  <Spinner className="h-5 w-5 animate-spin" />
                </div>
              ) : connections.length === 0 ? (
                <p className="text-center text-black/60 dark:text-white/60 py-8">
                  No connections yet. Start networking to build your history!
                </p>
              ) : (
                <div className="space-y-3">
                  {connections.map((conn, idx) => {
                    // Determine the other person's name and LinkedIn using user ID
                    const userId = (session?.user as any)?.id;
                    const isUser1 = userId === conn.user1_id;
                    const myName = isUser1 ? conn.user1_name : conn.user2_name;
                    const otherName = isUser1
                      ? conn.user2_name
                      : conn.user1_name;

                    const acceptedDate = new Date(conn.accepted_at);
                    const now = new Date();
                    const diffMs = now.getTime() - acceptedDate.getTime();
                    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

                    let timeAgo = "";
                    if (diffDays === 0) {
                      timeAgo = "Today";
                    } else if (diffDays === 1) {
                      timeAgo = "Yesterday";
                    } else if (diffDays < 7) {
                      timeAgo = `${diffDays} days ago`;
                    } else {
                      timeAgo = acceptedDate.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year:
                          acceptedDate.getFullYear() !==
                          new Date().getFullYear()
                            ? "numeric"
                            : undefined,
                      });
                    }

                    return (
                      <div
                        key={idx}
                        className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 rounded-lg border border-blue-200 dark:border-blue-800/50"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-semibold text-sm text-black dark:text-white">
                              {otherName}
                            </p>
                            <p className="text-xs text-black/60 dark:text-white/60 mt-1">
                              LinkedIn: {otherName}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                              {timeAgo}
                            </p>
                            <p className="text-xs text-black/50 dark:text-white/50 mt-1">
                              Connected
                            </p>
                          </div>
                        </div>
                        {conn.room_id && (
                          <p className="text-xs text-black/40 dark:text-white/40 mt-2">
                            Room ID: {conn.room_id}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Onboarding Modal */}
      {showOnboarding && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-black border border-black/20 dark:border-white/20 rounded-lg shadow-xl w-full max-w-lg">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-2">
                Welcome to BreakTheIce!
              </h2>
              <p className="text-black/60 dark:text-white/60 mb-6">
                Let us know your interests so we can match you with the right
                people to network with.
              </p>

              {/* Interests Grid */}
              <div className="mb-6">
                <label className="block text-sm font-semibold mb-3">
                  Select your interests (at least 1)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {interestOptions.map((interest) => (
                    <button
                      key={interest}
                      onClick={() => toggleInterest(interest)}
                      className={`p-3 rounded-lg border-2 transition font-medium text-sm ${
                        selectedInterests.includes(interest)
                          ? "border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100"
                          : "border-black/20 dark:border-white/20 bg-black/5 dark:bg-white/5 text-black dark:text-white hover:border-blue-400"
                      }`}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 justify-end">
                <Button
                  onClick={handleSaveInterests}
                  disabled={selectedInterests.length === 0 || onboardingLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {onboardingLoading ? (
                    <>
                      <Spinner className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Get Started"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preferences Modal */}
      {showPreferencesModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-black border border-black/20 dark:border-white/20 rounded-lg shadow-xl w-full max-w-lg">
            <div className="p-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold">Update Preferences</h2>
                <button
                  onClick={() => setShowPreferencesModal(false)}
                  className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded transition"
                >
                  <HugeiconsIcon icon={Close} className="h-5 w-5" />
                </button>
              </div>
              <p className="text-black/60 dark:text-white/60 mb-6">
                Update your interests to get better matched with professionals.
              </p>

              {/* Interests Grid */}
              <div className="mb-6">
                <label className="block text-sm font-semibold mb-3">
                  Select your interests (at least 1)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {interestOptions.map((interest) => (
                    <button
                      key={interest}
                      onClick={() => toggleInterest(interest)}
                      className={`p-3 rounded-lg border-2 transition font-medium text-sm ${
                        selectedInterests.includes(interest)
                          ? "border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-950 dark:text-blue-100"
                          : "border-black/20 dark:border-white/20 bg-black/5 dark:bg-white/5 text-black dark:text-white hover:border-blue-400"
                      }`}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 justify-end">
                <Button
                  onClick={() => setShowPreferencesModal(false)}
                  className="bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-black dark:text-white"
                >
                  Cancel
                </Button>
                <Button
                  onClick={async () => {
                    await handleSaveInterests();
                    setShowPreferencesModal(false);
                  }}
                  disabled={selectedInterests.length === 0 || onboardingLoading}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {onboardingLoading ? (
                    <>
                      <Spinner className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
