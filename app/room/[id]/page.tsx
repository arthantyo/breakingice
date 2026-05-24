"use client";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Camera, Microphone } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useParams } from "next/navigation";
import * as React from "react";
import { io, Socket } from "socket.io-client";

export default function RoomPage() {
  const params = useParams();
  const roomId = params.id as string;

  const socketRef = React.useRef<Socket | null>(null);
  const pcRef = React.useRef<RTCPeerConnection | null>(null);
  const localStreamRef = React.useRef<MediaStream | null>(null);
  const localVideoRef = React.useRef<HTMLVideoElement>(null);
  const remoteVideoRef = React.useRef<HTMLVideoElement>(null);
  const roleRef = React.useRef<"caller" | "callee" | null>(null);

  const [status, setStatus] = React.useState("Joining room...");
  const [videoEnabled, setVideoEnabled] = React.useState(true);
  const [audioEnabled, setAudioEnabled] = React.useState(true);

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
    });

    socket.on("offer", async ({ offer }) => {
      setStatus("Answering call...");
      const pc = pcRef.current!;
      await pc.setRemoteDescription(offer);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("answer", { roomId, answer });
      setStatus("Connected!");
    });

    socket.on("answer", async ({ answer }) => {
      await pcRef.current?.setRemoteDescription(answer);
      setStatus("Connected!");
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

    return () => {
      socket.disconnect();
      pcRef.current?.close();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [roomId]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <header className="w-full  px-6 py-4 flex items-center justify-center">
        <Logo />
      </header>

      <main className="flex flex-1  flex-col items-center justify-center px-4">
        <h1 className="text-base font-semibold mb-1 text-black">
          Room: {roomId}
        </h1>
        <p className="mb-4 text-sm text-black/70">{status}</p>

        <div className="flex gap-4 mb-6">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-gray-500">You</span>
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-64 h-64 object-cover rounded bg-black"
            />
          </div>

          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-gray-500">Remote</span>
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
        <div className="flex gap-3">
          <Button
            size={"icon-lg"}
            onClick={toggleVideo}
            className={`px-4 py-4 text-sm font-medium transition-colors ${
              videoEnabled
                ? "bg-gray-200 text-gray-800 hover:bg-gray-300"
                : "bg-red-500 text-white hover:bg-red-600"
            }`}
          >
            <HugeiconsIcon
              size={24}
              icon={Camera}
              color="currentColor"
              strokeWidth={1.5}
            />
          </Button>

          <Button
            size={"icon-lg"}
            onClick={toggleAudio}
            className={`px-4 py-4 text-sm font-medium transition-colors ${
              audioEnabled
                ? "bg-gray-200 text-gray-800 hover:bg-gray-300"
                : "bg-red-500 text-white hover:bg-red-600"
            }`}
          >
            <HugeiconsIcon
              size={24}
              icon={Microphone}
              color="currentColor"
              strokeWidth={1.5}
            />
          </Button>
        </div>
      </main>
    </div>
  );
}
