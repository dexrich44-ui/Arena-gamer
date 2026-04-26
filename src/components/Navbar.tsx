import { ShoppingCart, Gamepad2, User, Menu, X, History } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { User as FirebaseUser } from "firebase/auth";

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onNavigate: (page: 'home' | 'admin' | 'admin-login' | 'history') => void;
  currentPage: string;
  user: FirebaseUser | null;
  onLogin: () => void;
  onLogout: () => void;
}

export default function Navbar({ cartCount, onOpenCart, onNavigate, currentPage, user, onLogin, onLogout }: NavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navItems = [
    { label: 'LOJA', page: 'home' as const },
    ...(user ? [{ label: 'MEUS PEDIDOS', page: 'history' as const }] : []),
    { label: 'ADMIN', page: 'admin' as const },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-zinc-950 border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2 cursor-pointer group" onClick={() => onNavigate('home')}>
              <div className="w-8 h-8 bg-gamer-accent rounded-sm flex items-center justify-center font-black text-black text-xs group-hover:scale-110 transition-transform">GP</div>
              <span className="font-sans font-bold text-lg tracking-tighter uppercase">
                ARENA<span className="text-gamer-accent">GAMER</span>
              </span>
            </div>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-6">
              {navItems.map((item) => (
                <button
                  key={item.page}
                  onClick={() => onNavigate(item.page as any)}
                  className={`text-xs font-bold tracking-widest transition-all pb-1 border-b-2 ${
                    (item.page === 'admin' ? (currentPage === 'admin' || currentPage === 'admin-login') : currentPage === item.page)
                      ? 'text-white border-gamer-accent' 
                      : 'text-zinc-500 border-transparent hover:text-zinc-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-2">
                  <div className="hidden lg:flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 hover:border-zinc-700 transition-colors cursor-default">
                    <div className="w-5 h-5 rounded-full bg-gamer-accent/20 flex items-center justify-center">
                        <User className="w-3 h-3 text-gamer-accent" />
                    </div>
                    <span className="text-[10px] font-bold text-zinc-400 max-w-[100px] truncate">{user.displayName || user.email}</span>
                  </div>
                  <button 
                    onClick={onLogout}
                    className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-gamer-red transition-all"
                    title="Sair"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={onLogin}
                  className="hidden sm:flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-1.5 text-[10px] font-black uppercase tracking-widest text-zinc-400 hover:text-white hover:bg-zinc-800 transition-all"
                >
                  <User className="w-4 h-4" />
                  Entrar
                </button>
              )}
              <div className="hidden sm:flex bg-zinc-900 px-3 py-1.5 rounded border border-zinc-800 items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_theme(colors.green.500)]"></span>
              <span className="text-[10px] text-zinc-500 uppercase tracking-widest">Entrega: Disponível</span>
            </div>

            <button
              onClick={onOpenCart}
              className="relative p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-all ring-1 ring-white/5"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-gamer-red text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold shadow-lg">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-zinc-400 hover:text-white"
            >
              {isMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-gamer-black border-b border-gamer-accent/20 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.page}
                  onClick={() => {
                    onNavigate(item.page as any);
                    setIsMenuOpen(false);
                  }}
                  className={`block w-full text-left px-3 py-4 text-base font-medium ${
                    (item.page === 'admin' ? (currentPage === 'admin' || currentPage === 'admin-login') : currentPage === item.page) 
                      ? 'text-gamer-accent' 
                      : 'text-gray-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
