import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import Sidebar from "../Components/sidebar";
import { Paperclip, SendHorizontal } from "lucide-react";
import { onAuthStateChanged, signInWithPopup } from "firebase/auth";
import { auth } from "../API/firebase";
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  orderBy,
  query,
  deleteDoc,
} from "firebase/firestore";
import { db } from "../API/firebase";

type Message = {
  role: "user" | "model";
  text: string;
};

type Chat = {
  id: string;
  title: string;
  messages: Message[];
  createdAt?: any;
};

const GoogleIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 48 48"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      fill="#FFC107"
      d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
    />
    <path
      fill="#FF3D00"
      d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
    />
    <path
      fill="#4CAF50"
      d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
    />
    <path
      fill="#1976D2"
      d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
    />
  </svg>
);

const LoginModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const handleLogin = async () => {
    try {
      const { googleProvider, auth } = await import("../API/firebase");
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Card */}
      <div className="relative bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl animate-in fade-in zoom-in duration-300 text-center">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">
          👋
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Sign in to continue
        </h3>
        <p className="text-gray-500 mb-8 text-sm">
          Save your chat history and unlock smart features by signing in with
          Google.{" "}
        </p>

        <button
          onClick={handleLogin}
          className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 text-gray-700 py-3 rounded-2xl font-semibold text-sm hover:bg-gray-50 transition-all active:scale-[0.98] shadow-sm mb-3"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <button
          onClick={onClose}
          className="text-gray-400 text-xs hover:text-gray-600 transition-colors"
        >
          Later
        </button>
      </div>
    </div>
  );
};

const Home: React.FC = () => {
  const [question, setQuestion] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const activeChat = chats.find((c) => c.id === activeChatId);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    if (activeChatId) {
      localStorage.setItem("activeChatId", activeChatId);
    }
  }, [activeChatId]);

  const handleRenameChat = async (id: string, newTitle: string) => {
    if (!userId) return;

    try {
      const chatRef = doc(db, "users", userId, "chats", id);
      await updateDoc(chatRef, { title: newTitle });
    } catch (error) {
      console.error("Gagal rename:", error);
    }
  };

  const handleDeleteChat = async (id: string) => {
    if (!userId) return;

    const confirmDelete = window.confirm("Hapus chat ini?");
    if (!confirmDelete) return;

    try {
      await deleteDoc(doc(db, "users", userId, "chats", id));
      if (activeChatId === id) {
        setActiveChatId(null);
      }
    } catch (error) {
      console.error("Gagal menghapus:", error);
    }
  };

  // 🔥 AUTH + REALTIME CHAT LIST
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        setChats([]);
        setActiveChatId(null);
        setUserId(null);
        return;
      }

      setUserId(user.uid);

      const q = query(
        collection(db, "users", user.uid, "chats"),
        orderBy("createdAt", "desc")
      );

      const unsubChats = onSnapshot(q, (snap) => {
        const loaded: Chat[] = snap.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<Chat, "id">),
        }));

        setChats(loaded);

        const lastId = localStorage.getItem("activeChatId");

        if (lastId && loaded.some((c) => c.id === lastId)) {
          setActiveChatId(lastId);
        } else if (loaded.length > 0) {
          setActiveChatId(loaded[0].id);
        }
      });

      return unsubChats;
    });

    return () => unsubAuth();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeChat?.messages, loading]);

  // ➕ BUAT CHAT BARU
  const handleNewChat = async () => {
    if (!userId) return;

    // CEGAH SPAM: Jika chat aktif sekarang masih kosong, jangan buat baru lagi
    if (activeChat && activeChat.messages.length === 0) {
      return;
    }

    const docRef = await addDoc(collection(db, "users", userId, "chats"), {
      title: "New chat",
      messages: [],
      createdAt: serverTimestamp(),
    });

    setActiveChatId(docRef.id);
  };

  // 🚀 KIRIM PESAN
  const handleSubmit = async () => {
    if (!question.trim()) return;

    // JIKA BELUM LOGIN, TAMPILKAN MODAL
    if (!userId) {
      setShowLoginModal(true);
      return;
    }

    if (!userId) {
      alert("Silakan login dulu untuk mulai chat");
      return;
    }
    setLoading(true);

    let chatId = activeChatId;
    const currentQuestion = question; // Simpan ke variabel agar tidak hilang saat setQuestion("")
    setQuestion("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    // 1. Jika belum ada chat ID, buat dokumen baru
    if (!chatId) {
      const docRef = await addDoc(collection(db, "users", userId, "chats"), {
        title: currentQuestion.slice(0, 30), // Langsung pakai teks user sebagai judul
        messages: [],
        createdAt: serverTimestamp(),
      });
      chatId = docRef.id;
      setActiveChatId(chatId);
    }

    const chatRef = doc(db, "users", userId, "chats", chatId);
    const currentMessages = activeChat?.messages ?? [];

    // 2. Jika ini pesan pertama (title masih "New chat"), update title-nya
    if (currentMessages.length === 0) {
      await updateDoc(chatRef, {
        title: currentQuestion.slice(0, 30),
      });
    }

    // 3. Simpan pesan user
    const newUserMessage: Message = { role: "user", text: currentQuestion };
    await updateDoc(chatRef, {
      messages: [...currentMessages, newUserMessage],
    });

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [...currentMessages, newUserMessage],
        }),
      });

      const data = await response.json();

      await updateDoc(chatRef, {
        messages: [
          ...currentMessages,
          newUserMessage,
          { role: "model", text: data.answer },
        ],
      });
    } catch {
      await updateDoc(chatRef, {
        messages: [
          ...currentMessages,
          newUserMessage,
          { role: "model", text: "❌ Terjadi error" },
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[100dvh] bg-gray-100 overflow-hidden">
      {/* SIDEBAR (JANGAN DISENTUH 😤) */}
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={setActiveChatId}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat} // Pasang di sini
        onRenameChat={handleRenameChat}
      />

      {/* CHAT AREA */}
      <main className="flex-1 flex flex-col bg-gray-50 h-[100dvh] overflow-hidden">
        {/* HEADER */}
        <div className="h-16 border-b border-gray-200 bg-white flex items-center px-6 font-semibold shrink-0">
          {/* Isi header kamu di sini */}
        </div>

        {/* MESSAGES AREA */}
        <div className="flex-1 overflow-y-auto relative scrollbar-hide">
          <div className="min-h-full flex flex-col px-6 py-6">
            {(!activeChat || activeChat.messages.length === 0) && (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-400 text-center animate-fade-in">
                <div className="text-5xl mb-4 bg-gray-100 p-6 rounded-full">
                  💬
                </div>
                <h2 className="text-xl font-medium text-gray-600">
                  Start a new chat
                </h2>
                <p className="text-sm">Ask Fadir AI anything</p>
              </div>
            )}

            <div className="max-w-3xl mx-auto w-full space-y-5">
              {activeChat?.messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-br-sm"
                        : "bg-white text-gray-800 rounded-bl-sm border border-gray-100"
                    }`}
                  >
                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-500 animate-pulse">
                    AI sedang berpikir...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          </div>
        </div>

        {/* COMPOSER */}
        <div className="sticky bottom-0 backdrop-blur-md pt-2 pb-6">
          <div className="max-w-3xl mx-auto px-4">
            <div className="group relative flex flex-col w-full bg-[#f0f4f9] rounded-[28px] transition-all focus-within:bg-white focus-within:shadow-lg border border-transparent focus-within:border-gray-200">
              {/* Area Textarea */}
              <textarea
                ref={textareaRef}
                rows={1}
                className="w-full px-6 pt-4 pb-2 bg-transparent text-base outline-none resize-none placeholder-gray-500 text-gray-800 min-h-[56px]"
                placeholder="Type your message here..."
                value={question}
                onChange={(e) => {
                  setQuestion(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height =
                    Math.min(e.target.scrollHeight, 200) + "px";
                }}
                style={{
                  scrollbarWidth: "none",
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
              />

              {/* Toolbar Bawah: Tempat Ikon & Tombol Kirim */}
              <div className="flex items-center justify-between px-3 pb-3 pt-1">
                <div className="flex items-center gap-1">
                  <button className="p-2 text-gray-600 hover:bg-gray-200 rounded-full transition-colors">
                    <Paperclip size={20} />
                  </button>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={loading || !question.trim()}
                  className={`p-2.5 rounded-full transition-all ${
                    question.trim()
                      ? "bg-blue-600 text-white shadow-md hover:bg-blue-700 active:scale-95"
                      : "text-gray-400 cursor-not-allowed"
                  }`}
                >
                  <SendHorizontal size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
    </div>
  );
};

export default Home;
