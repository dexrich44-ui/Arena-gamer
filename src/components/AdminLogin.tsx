import { motion } from "motion/react";
import { User, LogIn, ShieldAlert, LogOut, LayoutDashboard, Home } from "lucide-react";
import { User as FirebaseUser } from "firebase/auth";

interface AdminLoginProps {
  user: FirebaseUser | null;
  isAdmin: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onNavigate: (page: 'home' | 'admin') => void;
}

export default function AdminLogin({ user, isAdmin, onLogin, onLogout, onNavigate }: AdminLoginProps) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl technical-border"
      >
        <div className="p-8 border-b border-zinc-800 bg-zinc-900/30">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gamer-accent/10 rounded-full flex items-center justify-center border border-gamer-accent/20">
              <User className="w-8 h-8 text-gamer-accent" />
            </div>
          </div>
          <h2 className="text-center text-2xl font-black italic tracking-tighter uppercase mb-2">
            TERMINAL DE <span className="text-gamer-accent">ACESSO</span>
          </h2>
          <p className="text-center text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">
            Protocolo de Segurança Nível 4
          </p>
        </div>

        <div className="p-8 space-y-6">
          {!user ? (
            <div className="space-y-4">
              <div className="p-4 bg-zinc-950/50 border border-zinc-800 rounded-lg">
                <p className="text-[10px] text-zinc-400 font-bold text-center uppercase tracking-widest leading-relaxed">
                  Autenticação obrigatória para acessar o Arsenal Administrativo. Por favor, identifique-se.
                </p>
              </div>
              <button 
                onClick={onLogin}
                className="w-full bg-gamer-accent text-black py-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-gamer-accent/20"
              >
                <LogIn className="w-4 h-4" />
                Iniciar Sessão Google
              </button>
            </div>
          ) : isAdmin ? (
            <div className="space-y-6">
              <div className="p-6 bg-gamer-accent/5 border border-gamer-accent/20 rounded-xl space-y-4">
                <div className="flex items-center gap-4 border-b border-gamer-accent/10 pb-4">
                  <img 
                    src={user.photoURL || ''} 
                    alt="User" 
                    className="w-12 h-12 rounded-lg border border-gamer-accent/30"
                  />
                  <div>
                    <p className="text-[9px] font-black text-gamer-accent uppercase tracking-widest">Acesso Autorizado</p>
                    <p className="text-sm font-bold text-zinc-100">{user.displayName}</p>
                    <p className="text-[9px] font-mono text-zinc-500">{user.email}</p>
                  </div>
                </div>
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-zinc-500 font-bold uppercase tracking-widest">Status:</span>
                  <span className="text-green-500 font-black uppercase">Administrador Mestre</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => onNavigate('admin')}
                  className="bg-white text-black py-4 rounded-xl font-black text-[10px] uppercase tracking-widest flex flex-col items-center gap-2 hover:bg-gamer-accent transition-all"
                >
                  <LayoutDashboard className="w-5 h-5" />
                  Painel de Controle
                </button>
                <button 
                  onClick={() => onNavigate('home')}
                  className="bg-zinc-800 text-zinc-300 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest flex flex-col items-center gap-2 hover:bg-zinc-700 transition-all border border-zinc-700"
                >
                  <Home className="w-5 h-5" />
                  Retornar Loja
                </button>
              </div>

              <button 
                onClick={onLogout}
                className="w-full py-3 text-zinc-600 hover:text-gamer-red text-[9px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                Encerrar Sessão Segura
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="p-6 bg-gamer-red/5 border border-gamer-red/20 rounded-xl space-y-4 text-center">
                <div className="flex justify-center">
                  <ShieldAlert className="w-12 h-12 text-gamer-red animate-pulse" />
                </div>
                <div>
                  <h3 className="text-gamer-red font-black text-lg uppercase italic tracking-tighter">Acesso Negado</h3>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-2 px-4 leading-relaxed">
                    Sua conta ({user.email}) não possui privilégios de nível administrativo.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={() => onNavigate('home')}
                  className="w-full bg-zinc-800 text-white py-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-zinc-700 transition-all"
                >
                  <Home className="w-4 h-4" />
                  Voltar para Área Pública
                </button>
                <button 
                  onClick={onLogout}
                  className="w-full border border-zinc-800 text-zinc-500 py-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:border-gamer-red hover:text-gamer-red transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Trocar de Conta
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-8 py-4 bg-zinc-950/50 border-t border-zinc-900 flex justify-between items-center">
          <span className="text-[8px] font-black text-zinc-700 uppercase tracking-widest">Protocol: ARA_LGNV2</span>
          <div className="flex gap-1">
             <div className="w-4 h-1 bg-gamer-accent/20 rounded-full"></div>
             <div className="w-4 h-1 bg-gamer-accent/20 rounded-full"></div>
             <div className="w-4 h-1 bg-gamer-accent/40 rounded-full"></div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
