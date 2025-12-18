import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import Sidebar from "../Components/sidebar";
import { Paperclip, SendHorizontal } from "lucide-react";
import { onAuthStateChanged } from "firebase/auth";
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

const Home: React.FC = () => {
  const [question, setQuestion] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const activeChat = chats.find((c) => c.id === activeChatId);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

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
    </div>
  );
};

export default Home;
