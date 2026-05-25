"use client";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  Camera,
  Microphone,
  PhoneOff,
  CameraOff01Icon as CameraOff,
  MicOff02Icon as MicrophoneOff,
  Logout01Icon as LogoutIcon,
  Link as LinkIcon,
  X as CloseIcon,
  Profile,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import * as React from "react";
import { io, Socket } from "socket.io-client";
import { recordConnection } from "@/lib/connections";
import Confetti from "react-confetti-boom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const roomId = params.id as string;
  const userEmail = session?.user?.email || "";

  const socketRef = React.useRef<Socket | null>(null);
  const pcRef = React.useRef<RTCPeerConnection | null>(null);
  const localStreamRef = React.useRef<MediaStream | null>(null);
  const localVideoRef = React.useRef<HTMLVideoElement>(null);
  const remoteVideoRef = React.useRef<HTMLVideoElement>(null);
  const roleRef = React.useRef<"caller" | "callee" | null>(null);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  const [status, setStatus] = React.useState("Joining room...");
  const [videoEnabled, setVideoEnabled] = React.useState(true);
  const [audioEnabled, setAudioEnabled] = React.useState(true);
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);
  const [callConnected, setCallConnected] = React.useState(false);
  const [peerConnected, setPeerConnected] = React.useState(false);
  const [connectRequested, setConnectRequested] = React.useState(false);
  const [showConnectRequest, setShowConnectRequest] = React.useState(false);
  const [bothConnected, setBothConnected] = React.useState(false);
  const [myName, setMyName] = React.useState("");
  const [peerName, setPeerName] = React.useState("");
  const [showContactDetailsDialog, setShowContactDetailsDialog] =
    React.useState(false);
  const [showLeaveConfirmDialog, setShowLeaveConfirmDialog] =
    React.useState(false);
  const [linkedinUsername, setLinkedinUsername] = React.useState("");
  const [peerLinkedinUsername, setPeerLinkedinUsername] = React.useState("");
  const [myLinkedinUsername, setMyLinkedinUsername] = React.useState("");
  const [peerEmail, setPeerEmail] = React.useState("");
  const [showConfetti, setShowConfetti] = React.useState(false);
  const [connectionError, setConnectionError] = React.useState("");

  const toggleVideo = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((t) => (t.enabled = !t.enabled));
    setVideoEnabled((prev) => !prev);
  };

  const toggleAudio = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => (t.enabled = !t.enabled));
    setAudioEnabled((prev) => !prev);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleLeave = () => {
    setShowLeaveConfirmDialog(true);
  };

  const confirmLeave = () => {
    setShowLeaveConfirmDialog(false);
    if (socketRef.current) {
      socketRef.current.emit("user-left", { roomId });
      socketRef.current.disconnect();
    }
    if (pcRef.current) pcRef.current.close();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
    if (timerRef.current) clearInterval(timerRef.current);
    router.push("/lobby");
  };

  const handleConnect = () => {
    setShowContactDetailsDialog(true);
  };

  const submitContactDetails = () => {
    if (!linkedinUsername.trim()) return;
    setMyName(session?.user?.name || "");
    setMyLinkedinUsername(linkedinUsername);
    setConnectRequested(true);
    console.log(session);
    socketRef.current?.emit("connect-request", {
      roomId,
      name: session?.user?.name || "",
      image: session?.user?.image || "",
      email: session?.user?.email || "",
      linkedinUsername: linkedinUsername,
    });
    setLinkedinUsername("");
    setShowContactDetailsDialog(false);
  };

  const acceptConnection = () => {
    if (!linkedinUsername.trim()) return;
    setMyName(session?.user?.name || "");
    setMyLinkedinUsername(linkedinUsername);
    setBothConnected(true);
    setPeerConnected(true);

    socketRef.current?.emit("connect-accepted", {
      roomId,
      name: session?.user?.name || "",
      image: session?.user?.image || "",
      email: session?.user?.email || "",
      linkedinUsername: linkedinUsername,
    });

    recordConnection(
      userEmail,
      peerEmail,
      session?.user?.name || "",
      peerName,
      roomId,
      "accepted",
      linkedinUsername,
      peerLinkedinUsername,
    ).catch((err: any) => {
      if (err?.code === "23505") {
        setConnectionError("You've already connected with this person!");
      } else {
        console.error("Failed to record connection:", err);
      }
    });
    setLinkedinUsername("");
    setShowContactDetailsDialog(false);
  };

  React.useEffect(() => {
    const socket = io("http://localhost:3001");
    socketRef.current = socket;

    const createPeerConnection = () => {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      });

      pc.onicecandidate = ({ candidate }) => {
        if (candidate) socket.emit("ice-candidate", { roomId, candidate });
      };

      pc.ontrack = (event) => {
        const el = remoteVideoRef.current;
        if (el) {
          el.srcObject = event.streams[0];
          // ✅ explicitly unmute — browser autoplay policy sometimes mutes
          // programmatically assigned streams
          el.muted = false;
          el.play().catch(() => {
            // autoplay blocked — require user gesture; handled by controls
          });
        }
      };

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      return pc;
    };

    const init = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        pcRef.current = createPeerConnection();
        socket.emit("join-room", roomId);
        setStatus("Waiting for peer...");
      } catch (err) {
        console.error("Media error:", err);
        setStatus("Camera/mic access denied.");
      }
    };

    init();

    socket.on("role-assigned", ({ role }: { role: "caller" | "callee" }) => {
      roleRef.current = role;
    });

    socket.on("start-call", async () => {
      setStatus("Starting call...");
      const pc = pcRef.current!;
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("offer", { roomId, offer });
      setCallConnected(true);
    });

    socket.on("offer", async ({ offer }) => {
      setStatus("Answering call...");
      const pc = pcRef.current!;
      await pc.setRemoteDescription(offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("answer", { roomId, answer });
      setStatus("Connected!");
      setCallConnected(true);
    });

    socket.on("answer", async ({ answer }) => {
      await pcRef.current?.setRemoteDescription(answer);
      setStatus("Connected!");
      setCallConnected(true);
    });

    socket.on("ice-candidate", async ({ candidate }) => {
      try {
        await pcRef.current?.addIceCandidate(candidate);
      } catch (e) {
        console.error("ICE error:", e);
      }
    });

    socket.on("peer-disconnected", () => {
      setStatus("Peer disconnected.");
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    });

    socket.on(
      "connect-request",
      ({
        name,
        image,
        email,
        linkedinUsername,
      }: {
        name: string;
        image?: string;
        email?: string;
        linkedinUsername?: string;
      }) => {
        console.log(name, email, linkedinUsername);
        setPeerName(name);
        setPeerEmail(email || "");
        setPeerLinkedinUsername(linkedinUsername || "");
        // Receiver goes directly to accepting dialog (skip simple accept/reject)
        setShowConnectRequest(true);
        setShowContactDetailsDialog(true);
      },
    );

    socket.on(
      "connect-accepted",
      ({
        name,
        image,
        linkedinUsername,
      }: {
        name: string;
        image?: string;
        linkedinUsername?: string;
      }) => {
        setPeerName(name);
        setPeerLinkedinUsername(linkedinUsername || "");
        setBothConnected(true);
        setPeerConnected(true);
      },
    );

    socket.on("connect-rejected", () => {
      setStatus("Connection request rejected.");
      setConnectRequested(false);
    });

    socket.on("user-left", () => {
      setStatus("Peer left the room.");
      setTimeout(() => {
        router.push("/lobby");
      }, 2000);
    });

    return () => {
      socket.disconnect();
      pcRef.current?.close();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [roomId]);

  React.useEffect(() => {
    if (!callConnected) return;

    const maxDuration = 5 * 60; // 5 minutes in seconds
    timerRef.current = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= maxDuration) {
          setStatus("Time's up! Disconnecting...");
          handleLeave();
        }
        return next;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callConnected]);

  React.useEffect(() => {
    if (bothConnected) {
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    }
  }, [bothConnected]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      {showConfetti && (
        <Confetti
          mode="boom"
          particleCount={100}
          colors={["#3b82f6", "#10b981", "#f59e0b", "#ec4899"]}
          launchSpeed={2}
        />
      )}
      <header className="w-full  px-6 py-4 flex items-center justify-center">
        <Logo />
      </header>

      <main className="flex flex-1  -mt-8 flex-col items-center justify-center px-4">
        <h1 className="text-base font-semibold mb-1 text-black">
          Room: {roomId}
        </h1>
        <div className="mb-4 flex items-center gap-4 flex-col">
          <p className="text-sm text-black/70">{status}</p>
          {callConnected && (
            <div className="flex items-center gap-2 bg-blue-100 px-3 py-1 rounded">
              <span className="text-xs font-semibold text-blue-900">Time:</span>
              <span className="text-sm font-mono text-blue-900">
                {formatTime(elapsedSeconds)} / 5:00
              </span>
            </div>
          )}
        </div>

        <div className="flex gap-4 mb-6">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-gray-500">{myName || "You"}</span>
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-64 h-64 object-cover rounded bg-black"
            />
          </div>

          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-gray-500">
              {peerName || "Remote"}
            </span>
            {/* ✅ no muted attribute here */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-64 h-64 object-cover rounded bg-black"
            />
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-3 flex-wrap justify-center">
          <Button
            size={"icon-lg"}
            onClick={toggleVideo}
            className={`px-4 py-4 text-sm font-medium transition-colors 
                bg-gray-200 text-gray-800 hover:bg-gray-300`}
          >
            <HugeiconsIcon
              size={24}
              icon={videoEnabled ? Camera : CameraOff}
              color="currentColor"
              strokeWidth={1.5}
            />
          </Button>

          <Button
            size={"icon-lg"}
            onClick={toggleAudio}
            className={`px-4 py-4 text-sm font-medium transition-color bg-gray-200 text-gray-800 hover:bg-gray-300"`}
          >
            <HugeiconsIcon
              size={24}
              icon={audioEnabled ? Microphone : MicrophoneOff}
              color="currentColor"
              strokeWidth={1.5}
            />
          </Button>

          {callConnected && (
            <>
              <Button
                size={"icon-lg"}
                onClick={handleConnect}
                disabled={connectRequested}
                className={`px-4 py-4 text-sm font-medium transition-colors flex items-center gap-2 ${
                  connectRequested
                    ? "bg-yellow-500 text-white"
                    : "bg-gray-200 text-gray-800 hover:bg-gray-300"
                }`}
              >
                <HugeiconsIcon
                  size={18}
                  icon={LinkIcon}
                  color="currentColor"
                  strokeWidth={1.5}
                />
              </Button>

              <Button
                size={"icon-lg"}
                onClick={handleLeave}
                className="px-4 py-4 text-sm font-medium bg-red-500 text-white hover:bg-red-600 transition-colors flex items-center gap-2"
              >
                <HugeiconsIcon
                  size={18}
                  icon={LogoutIcon}
                  color="currentColor"
                  strokeWidth={1.5}
                />
              </Button>
            </>
          )}
        </div>

        {/* Contact Details Dialog */}
        <AlertDialog
          open={showContactDetailsDialog}
          onOpenChange={(open) => {
            setShowContactDetailsDialog(open);
            if (!open) setConnectionError("");
          }}
        >
          <AlertDialogContent className="max-w-md">
            {connectionError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                {connectionError}
              </div>
            )}
            {showConnectRequest ? (
              <>
                <AlertDialogTitle>Accept Connection</AlertDialogTitle>
                <AlertDialogDescription>
                  Share your LinkedIn username to connect.
                </AlertDialogDescription>
                <div className="space-y-4 py-4">
                  {/* Peer's LinkedIn Profile */}

                  {/* Your LinkedIn Username */}
                  <div className="space-y-2">
                    <Label htmlFor="linkedin-username">
                      Your LinkedIn Username
                    </Label>
                    <Input
                      id="linkedin-username"
                      placeholder="your-linkedin-username"
                      value={linkedinUsername}
                      onChange={(e) => setLinkedinUsername(e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <AlertDialogCancel>Reject</AlertDialogCancel>
                  <Button
                    onClick={acceptConnection}
                    disabled={!linkedinUsername.trim()}
                    className="bg-green-600 text-white hover:bg-green-700"
                  >
                    Accept & Connect
                  </Button>
                </div>
              </>
            ) : (
              <>
                <AlertDialogTitle>Send Connection Request</AlertDialogTitle>
                <AlertDialogDescription>
                  Share your LinkedIn username to connect with your peer.
                </AlertDialogDescription>
                <div className="space-y-4 py-4">
                  {/* LinkedIn Username */}
                  <div className="space-y-2">
                    <Label htmlFor="init-linkedin">
                      Your LinkedIn Username
                    </Label>
                    <Input
                      id="init-linkedin"
                      placeholder="your-linkedin-username"
                      value={linkedinUsername}
                      onChange={(e) => setLinkedinUsername(e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <Button
                    onClick={submitContactDetails}
                    disabled={!linkedinUsername.trim()}
                    className="bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Send Request
                  </Button>
                </div>
              </>
            )}
          </AlertDialogContent>
        </AlertDialog>

        {/* Leave Confirmation Dialog */}
        <AlertDialog
          open={showLeaveConfirmDialog}
          onOpenChange={setShowLeaveConfirmDialog}
        >
          <AlertDialogContent>
            <AlertDialogTitle>Leave Room?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to leave this room? The call will end.
            </AlertDialogDescription>
            <div className="flex gap-2 justify-end mt-4">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmLeave}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                Leave
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
}
