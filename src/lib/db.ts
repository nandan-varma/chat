import { auth, db } from "./firebase";
import { ref, get, onValue, set, type Unsubscribe } from "firebase/database";
import type { Msg, Room } from "./data";
import { v4 as uuidv4 } from "uuid";

export function SendMessageToFirebase(roomId: string, msg: Msg): Promise<void> {
  const messageId = msg.id || uuidv4();
  const messagesRef = ref(db, `messages/${roomId}/${messageId}`);
  return set(messagesRef, { ...msg, id: messageId });
}

export function GetMessagesFromFirebase(roomId: string, callback: (msgs: Msg[]) => void): Unsubscribe {
  const messagesRef = ref(db, `messages/${roomId}`);
  return onValue(
    messagesRef,
    (snapshot) => {
      const data = snapshot.val();
      const messages: Msg[] = data
        ? Object.values<Msg>(data).sort((a, b) => a.timestamp - b.timestamp)
        : [];
      callback(messages);
    },
    (error) => {
      console.error("Error fetching messages:", error);
      callback([]);
    }
  );
}

export function GetRoomsFromFirebase(callback: (rooms: Room[]) => void): Unsubscribe {
  const roomsRef = ref(db, "chatrooms");
  return onValue(
    roomsRef,
    (snapshot) => {
      const data = snapshot.val();
      const rooms: Room[] = data
        ? Object.values<Room>(data).sort((a, b) => (b.created_at || 0) - (a.created_at || 0))
        : [];
      callback(rooms);
    },
    (error) => {
      console.error("Error fetching rooms:", error);
      callback([]);
    }
  );
}

export function AddRoom(room: Room): Promise<void> {
  if (!room.name || !room.id) {
    return Promise.reject(new Error("Room must have name and id"));
  }
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return Promise.reject(new Error("Not signed in"));
  }
  const roomRef = ref(db, `chatrooms/${room.id}`);
  return set(roomRef, {
    ...room,
    created_at: room.created_at || Date.now(),
    members: { [uid]: true },
  });
}

export function JoinRoom(roomId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    return Promise.reject(new Error("Not signed in"));
  }
  return set(ref(db, `chatrooms/${roomId}/members/${uid}`), true);
}

export async function GetRoomDetails(roomId: string): Promise<Room | null> {
  const snapshot = await get(ref(db, `chatrooms/${roomId}`));
  if (!snapshot.exists()) return null;
  return { id: roomId, ...snapshot.val() };
}
