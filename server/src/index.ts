import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";
import { randomUUID } from "crypto";

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

type Role = "caller" | "callee";

interface RoomState {
  caller: string | null;
  callee: string | null;
}

interface WaitingUser {
  socketId: string;
  interests: string[];
}

const waitingQueue: WaitingUser[] = [];
const sockets = new Map<string, Socket>();
const rooms = new Map<string, RoomState>();
const socketToRoom = new Map<string, string>();
const socketRole = new Map<string, Role>();

function findBestMatch(userInterests: string[]): WaitingUser | null {
  if (waitingQueue.length === 0) return null;

  // Find user with most overlapping interests
  let bestMatch: WaitingUser | null = null;
  let maxOverlap = 0;

  for (const waitingUser of waitingQueue) {
    const overlap = userInterests.filter((interest) =>
      waitingUser.interests.includes(interest),
    ).length;

    if (overlap > maxOverlap) {
      maxOverlap = overlap;
      bestMatch = waitingUser;
    }
  }

  // If no one has matching interests, just pick the first person
  return bestMatch || waitingQueue[0];
}

io.on("connection", (socket: Socket) => {
  console.log("connected:", socket.id);
  sockets.set(socket.id, socket);

  // --------------------
  // MATCHMAKING
  // --------------------
  socket.on("find-match", ({ interests = [] }: { interests?: string[] }) => {
    const socketInQueue = waitingQueue.find((u) => u.socketId === socket.id);
    if (socketInQueue) return;

    const newUser: WaitingUser = {
      socketId: socket.id,
      interests: interests || [],
    };

    waitingQueue.push(newUser);

    if (waitingQueue.length < 2) {
      socket.emit("waiting");
      return;
    }

    // Find best match based on interests
    const matchIndex = waitingQueue.findIndex((u) => u.socketId !== socket.id);
    if (matchIndex === -1) return;

    const matchedUser = waitingQueue[matchIndex];
    waitingQueue.splice(matchIndex, 1);
    waitingQueue.splice(waitingQueue.indexOf(newUser), 1);

    const socket1 = sockets.get(newUser.socketId);
    const socket2 = sockets.get(matchedUser.socketId);
    if (!socket1 || !socket2) return;

    // ✅ Opaque room ID — no socket IDs exposed, no roles yet
    const roomId = randomUUID();

    // Reserve the room slot (empty, roles assigned on join)
    rooms.set(roomId, { caller: null, callee: null });

    socket1.emit("match-found", { roomId });
    socket2.emit("match-found", { roomId });
  });

  // --------------------
  // JOIN ROOM (role assignment happens here)
  // --------------------
  socket.on("join-room", (roomId: string) => {
    const room = rooms.get(roomId);
    if (!room) {
      socket.emit("error", { message: "Room not found" });
      return;
    }

    // Prevent double-join
    if (socketToRoom.get(socket.id) === roomId) return;

    // Assign role based on arrival order
    let role: Role;
    if (room.caller === null) {
      room.caller = socket.id;
      role = "caller";
    } else if (room.callee === null) {
      room.callee = socket.id;
      role = "callee";
    } else {
      socket.emit("error", { message: "Room is full" });
      return;
    }

    socketRole.set(socket.id, role);
    socketToRoom.set(socket.id, roomId);
    socket.join(roomId);

    // Tell this socket its role
    socket.emit("role-assigned", { role });

    // ✅ Both peers present — tell the caller to start the offer
    if (room.caller && room.callee) {
      const callerSocket = sockets.get(room.caller);
      callerSocket?.emit("start-call");
    }
  });

  // --------------------
  // WEBRTC SIGNALING
  // --------------------
  socket.on("offer", ({ roomId, offer }) => {
    if (!rooms.get(roomId)) return;
    socket.to(roomId).emit("offer", { offer });
  });

  socket.on("answer", ({ roomId, answer }) => {
    if (!rooms.get(roomId)) return;
    socket.to(roomId).emit("answer", { answer });
  });

  socket.on("ice-candidate", ({ roomId, candidate }) => {
    if (!rooms.get(roomId)) return;
    socket.to(roomId).emit("ice-candidate", { candidate });
  });

  // --------------------
  // CONNECTION EVENTS
  // --------------------
  socket.on("user-connected", ({ roomId }) => {
    if (!rooms.get(roomId)) return;
    socket.to(roomId).emit("user-connected");
  });

  socket.on("user-left", ({ roomId }) => {
    if (!rooms.get(roomId)) return;
    socket.to(roomId).emit("user-left");
  });

  socket.on(
    "connect-request",
    ({
      roomId,
      name,
      email,
      linkedinUsername,
    }: {
      roomId: string;
      name: string;
      email: string;
      linkedinUsername: string;
    }) => {
      if (!rooms.get(roomId)) return;
      socket
        .to(roomId)
        .emit("connect-request", { name, email, linkedinUsername });
    },
  );

  socket.on(
    "connect-accepted",
    ({
      roomId,
      name,
      email,
      linkedinUsername,
    }: {
      roomId: string;
      name: string;
      email: string;
      linkedinUsername: string;
    }) => {
      if (!rooms.get(roomId)) return;
      socket
        .to(roomId)
        .emit("connect-accepted", { name, email, linkedinUsername });
    },
  );

  socket.on("connect-rejected", ({ roomId }) => {
    if (!rooms.get(roomId)) return;
    socket.to(roomId).emit("connect-rejected");
  });

  // --------------------
  // CLEANUP
  // --------------------
  socket.on("disconnect", () => {
    console.log("disconnected:", socket.id);
    sockets.delete(socket.id);
    socketRole.delete(socket.id);

    const roomId = socketToRoom.get(socket.id);
    socketToRoom.delete(socket.id);

    if (roomId) {
      const room = rooms.get(roomId);
      if (room) {
        // Notify the other peer
        socket.to(roomId).emit("peer-disconnected");
        rooms.delete(roomId);
      }
    }

    const i = waitingQueue.findIndex((u) => u.socketId === socket.id);
    if (i !== -1) waitingQueue.splice(i, 1);
  });
});

server.listen(3001, () => console.log("Signaling server running on :3001"));
