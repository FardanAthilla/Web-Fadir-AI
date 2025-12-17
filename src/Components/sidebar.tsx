import React, { useEffect, useState } from "react";
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "../API/firebase";
import { Plus, Search, Menu } from "lucide-react";
import logo from "../assets/icon.png";

type Chat = {
  id: string;
  title: string;
};

type SidebarProps = {
  chats: Chat[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
};

const Sidebar: React.FC<SidebarProps> = ({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isOpen, setIsOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.innerWidth >= 768;
  });

  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsOpen(true);
      } else {
        setIsOpen(false);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <>
      {/* BUTTON OPEN (muncul saat sidebar ditutup) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed top-4 left-4 z-50 p-2 bg-white border border-gray-200 rounded-lg shadow hover:bg-gray-100"
        >
          <Menu size={20} />
        </button>
      )}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/30 z-30 md:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
    h-screen bg-white border-r border-gray-200 flex flex-col
    transition-all duration-300 ease-in-out
    fixed md:relative z-40
    ${isOpen ? "w-64" : "w-0 overflow-hidden"}
  `}
      >
        {/* HEADER */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <img src={logo} alt="Fadir Logo" className="h-10 w-auto" />

          <button
            onClick={() => setIsOpen(false)}
            className="p-2 rounded-lg hover:bg-gray-100"
          >
            <Menu size={18} />
          </button>
        </div>

        {/* CREATE CHAT */}
        <button
          onClick={onNewChat}
          disabled={!user}
          className="m-4 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 py-2 px-4 rounded-full disabled:opacity-50"
        >
          <Plus size={20} /> Create
        </button>

        {/* CHAT LIST */}
        <div className="flex-1 p-4 overflow-y-auto">
          <div className="relative mb-4">
            <Search
              size={18}
              className="absolute left-3 top-2.5 text-gray-400"
            />
            <input
              placeholder="Search"
              className="w-full pl-10 py-2 bg-gray-100 rounded-lg"
            />
          </div>

          <div className="text-xs font-semibold text-gray-600 mb-2">
            Your chats
          </div>

          {chats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => onSelectChat(chat.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                chat.id === activeChatId ? "bg-gray-200" : "hover:bg-gray-100"
              }`}
            >
              {chat.title}
            </button>
          ))}
        </div>

        {/* FOOTER AUTH */}
        <div className="p-4 border-t border-gray-200">
          {user ? (
            <button
              onClick={() => signOut(auth)}
              className="w-full flex items-center gap-3 px-3 py-2 bg-gray-200 rounded-lg"
            >
              <div className="w-8 h-8 bg-blue-400 rounded-full flex items-center justify-center">
                <span className="text-white text-xs font-bold">
                  {user.displayName?.charAt(0)}
                </span>
              </div>
              <span className="text-sm truncate">{user.displayName}</span>
            </button>
          ) : (
            <button
              onClick={() => signInWithPopup(auth, googleProvider)}
              className="w-full bg-gray-900 text-white py-2 rounded-lg"
            >
              Login dengan Google
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
