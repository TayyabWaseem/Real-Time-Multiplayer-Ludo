// Singleton Socket connection for React
import { io } from 'socket.io-client';

// 'http://localhost:8000' is the URL of our Express backend
const URL = "http://localhost:8000";

export const socket = io(URL, {
    withCredentials: true, // This allows the cookie to travel with the socket connection
    autoConnect: false // We will connect manually when the user joins the lobby
});