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

  // State UI Rename & Menu
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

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
        className={`h-screen bg-white border-r border-gray-200 flex flex-col transition-all duration-300 fixed md:relative z-40 ${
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
                        setMenuOpenId(
                          menuOpenId === chat.id ? null : chat.id
                        )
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
        <div className="p-4 border-t border-gray-100">
          {user ? (
            <button
              onClick={() => signOut(auth)}
              className="w-full flex items-center gap-3 p-2 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                {user.displayName?.charAt(0)}
              </div>
              <span className="text-sm font-medium truncate">
                {user.displayName}
              </span>
            </button>
          ) : (
            <button
              onClick={() => signInWithPopup(auth, googleProvider)}
              className="w-full bg-gray-900 text-white py-2.5 rounded-xl font-medium text-sm hover:bg-black transition-colors"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
