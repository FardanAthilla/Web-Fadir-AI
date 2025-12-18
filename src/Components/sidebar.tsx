import React, { useEffect, useState } from "react";
import {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "../API/firebase";
import {
  Plus,
  Search,
  Menu,
  MoreVertical,
  Pencil,
  Trash2,
  LogOut,
} from "lucide-react";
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
  onDeleteChat: (id: string) => void;
  onRenameChat: (id: string, newTitle: string) => void;
};

const Sidebar: React.FC<SidebarProps> = ({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(window.innerWidth >= 768);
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

  // State UI Rename & Menu
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, setUser);
  }, []);

  const filteredChats = chats.filter((chat) =>
    chat.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleStartRename = (chat: Chat) => {
    setRenamingId(chat.id);
    setEditTitle(chat.title);
    setMenuOpenId(null);
  };

  const handleSaveRename = (id: string) => {
    const originalChat = chats.find((c) => c.id === id);
    if (editTitle.trim() && editTitle !== originalChat?.title) {
      onRenameChat(id, editTitle);
    }
    setRenamingId(null);
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed top-4 left-4 z-50 p-2 bg-white border border-gray-200 rounded-lg shadow-md hover:bg-gray-100 transition-all"
        >
          <Menu size={20} />
        </button>
      )}

      {/* Overlay Mobile */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-black/30 z-30 md:hidden"
        />
      )}

      <aside
        className={`h-[100dvh] bg-white border-r border-gray-200 flex flex-col transition-all duration-300 fixed md:relative z-40 ${
          isOpen ? "w-64" : "w-0 overflow-hidden"
        }`}
      >
        {/* HEADER */}
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <img src={logo} alt="Fadir Logo" className="h-10 w-auto" />
          <button
            onClick={() => setIsOpen(false)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <Menu size={18} />
          </button>
        </div>

        {/* CREATE CHAT */}
        <button
          onClick={onNewChat}
          disabled={!user}
          className="m-4 flex items-center justify-center gap-2 bg-blue-600 text-white hover:bg-blue-700 py-2 px-4 rounded-full disabled:opacity-50 transition-colors"
        >
          <Plus size={20} /> New Chat
        </button>

        {/* CHAT LIST */}
        <div className="flex-1 p-4 overflow-y-auto scrollbar-hide">
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-3 text-gray-400" />
            <input
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-100 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="space-y-1">
            {filteredChats.map((chat) => (
              <div key={chat.id} className="relative group">
                {renamingId === chat.id ? (
                  /* RENAME MODE */
                  <div className="px-2 py-1">
                    <input
                      autoFocus
                      className="w-full bg-gray-100 text-sm px-2 py-1.5 rounded-md outline-none ring-2 ring-blue-500"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => handleSaveRename(chat.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleSaveRename(chat.id);
                        } else if (e.key === "Escape") {
                          setRenamingId(null);
                        }
                      }}
                    />
                  </div>
                ) : (
                  /* NORMAL MODE */
                  <div
                    className={`flex items-center w-full rounded-lg transition-all ${
                      chat.id === activeChatId
                        ? "bg-gray-100"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    <button
                      onClick={() => onSelectChat(chat.id)}
                      className="flex-1 text-left px-3 py-2.5 text-sm truncate"
                    >
                      {chat.title}
                    </button>

                    {/* MENU BUTTON */}
                    <button
                      onClick={() =>
                        setMenuOpenId(menuOpenId === chat.id ? null : chat.id)
                      }
                      className={`p-1 mr-1 rounded-md hover:bg-gray-200 text-gray-400 group-hover:opacity-100 transition-opacity ${
                        menuOpenId === chat.id ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      <MoreVertical size={16} />
                    </button>

                    {/* DROPDOWN */}
                    {menuOpenId === chat.id && (
                      <div className="absolute right-2 top-10 w-32 bg-white border border-gray-200 rounded-lg shadow-xl z-50 py-1 animate-in fade-in zoom-in duration-100">
                        <button
                          onClick={() => handleStartRename(chat)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-100"
                        >
                          <Pencil size={14} /> Rename
                        </button>
                        <button
                          onClick={() => {
                            onDeleteChat(chat.id);
                            setMenuOpenId(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* FOOTER AUTH */}
        <div className="p-4 border-t border-gray-100 relative">
          {user ? (
            <>
              {/* DROPDOWN MENU (USER PROFILE) */}
              {isProfileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsProfileMenuOpen(false)}
                  />
                  <div className="absolute bottom-16 left-4 right-4 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 py-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
                    {/* Info User Singkat (Seperti di gambar) */}
                    <div className="px-4 py-2 mb-1 border-b border-gray-50">
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {user.displayName}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {user.email}
                      </p>
                    </div>

                    {/* Tombol Logout */}
                    <button
                      onClick={() => {
                        signOut(auth);
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={16} />
                      <span>Log out</span>
                    </button>
                  </div>
                </>
              )}

              {/* TOMBOL PROFIL (Trigger) */}
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className={`w-full flex items-center gap-3 p-2 rounded-xl transition-all ${
                  isProfileMenuOpen ? "bg-gray-100" : "hover:bg-gray-100"
                }`}
              >
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                  {user.displayName?.charAt(0)}
                </div>
                <span className="text-sm font-medium truncate flex-1 text-left">
                  {user.displayName}
                </span>
              </button>
            </>
          ) : (
            /* Tombol Login Tetap Sama */
            <button
              onClick={() => signInWithPopup(auth, googleProvider)}
              className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 text-gray-700 py-2.5 rounded-xl font-medium text-sm hover:bg-gray-50 hover:border-gray-400 hover:shadow-sm transition-all duration-200 active:scale-[0.98]"
            >
              <GoogleIcon />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
