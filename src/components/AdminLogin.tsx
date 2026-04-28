import { useState, FormEvent } from "react";
import { motion } from "motion/react";
import { Shield, LogOut, LayoutDashboard, Home, Hash, ChevronRight, Lock } from "lucide-react";

interface AdminLoginProps {
  isAdmin: boolean;
  onLoginAdmin: (pin: string) => boolean;
  onLogout: () => void;
  onNavigate: (page: 'home' | 'admin') => void;
  onGoogleLogin?: () => void;
  isFirebaseAuthenticated: boolean;
  userEmail?: string | null;
}

export default function AdminLogin({ 
  isAdmin, 
  onLoginAdmin, 
  onLogout, 
  onNavigate, 
  onGoogleLogin,
  isFirebaseAuthenticated,
  userEmail
}: AdminLoginProps) {
  const [pin, setPin] = useState('');

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    if (pin.length < 4) return;
    
    const success = onLoginAdmin(pin);
    if (!success) {
      alert('PIN Incorreto! Acesso negado.');
      setPin('');
    }
  };

  const handleKeyClick = (num: string) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
    }
  };

  const handleClear = () => setPin('');

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl technical-border"
      >
        <div className="p-8 border-b border-zinc-800 bg-zinc-900/30">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gamer-accent/10 rounded-full flex items-center justify-center border border-gamer-accent/20">
              <Shield className="w-8 h-8 text-gamer-accent" />
            </div>
          </div>
          <h2 className="text-center text-2xl font-black italic tracking-tighter uppercase mb-2">
            ÁREA DE <span className="text-gamer-accent">COMANDO</span>
          </h2>
          <p className="text-center text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">
            Identificação de Segurança
          </p>
        </div>

        <div className="p-8 space-y-6">
          {!isFirebaseAuthenticated && (
            <div className="p-4 bg-gamer-red/10 border border-gamer-red/30 rounded-xl space-y-3">
              <p className="text-[9px] text-gamer-red font-black uppercase tracking-widest text-center">
                Acesso ao Banco de Dados Restrito
              </p>
              <p className="text-[8px] text-zinc-500 font-bold text-center leading-tight">
                Você precisa estar autenticado via Google para realizar alterações permanentes.
              </p>
              <button
                onClick={onGoogleLogin}
                className="w-full py-2 bg-white text-black text-[9px] font-black uppercase rounded-lg hover:bg-zinc-200 transition-colors"
              >
                Autenticar via Google
              </button>
            </div>
          )}

          {isFirebaseAuthenticated && !isAdmin && (
            <p className="text-[8px] text-green-500/70 font-black uppercase tracking-widest text-center">
              Firebase: Autenticado como {userEmail?.split('@')[0]}
            </p>
          )}

          {!isAdmin ? (
            <div className="space-y-6">
              <div className="flex justify-center gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <div 
                    key={i}
                    className={`w-4 h-4 rounded-full border-2 transition-all ${
                      pin.length > i 
                        ? 'bg-gamer-accent border-gamer-accent shadow-[0_0_10px_rgba(var(--gamer-accent-rgb),0.5)]' 
                        : 'border-zinc-800 bg-zinc-950'
                    }`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'GO'].map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      if (item === 'C') handleClear();
                      else if (item === 'GO') handleSubmit();
                      else handleKeyClick(item.toString());
                    }}
                    className={`h-14 rounded-xl font-black text-lg transition-all flex items-center justify-center ${
                      item === 'GO' 
                        ? 'bg-gamer-accent text-black scale-100 hover:scale-105 active:scale-95' 
                        : item === 'C'
                        ? 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                        : 'bg-zinc-950 border border-zinc-800 text-white hover:border-gamer-accent/50 hover:bg-zinc-900'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="pt-4">
                <button 
                  onClick={() => onNavigate('home')}
                  className="w-full text-[9px] font-black text-zinc-600 uppercase tracking-widest hover:text-zinc-400 transition-colors flex items-center justify-center gap-2"
                >
                  <Home className="w-3 h-3" />
                  Voltar para a Loja
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="p-6 bg-gamer-accent/5 border border-gamer-accent/20 rounded-xl space-y-4 text-center">
                <div className="flex justify-center">
                  <Lock className="w-12 h-12 text-gamer-accent" />
                </div>
                <div>
                  <h3 className="text-gamer-accent font-black text-lg uppercase italic tracking-tighter">Sessão Ativa</h3>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-2 px-4 leading-relaxed">
                    Você está autenticado como administrador do sistema.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => onNavigate('admin')}
                  className="bg-white text-black py-4 rounded-xl font-black text-[10px] uppercase tracking-widest flex flex-col items-center gap-2 hover:bg-gamer-accent transition-all"
                >
                  <LayoutDashboard className="w-5 h-5" />
                  Painel Admin
                </button>
                <button 
                  onClick={() => onNavigate('home')}
                  className="bg-zinc-800 text-zinc-300 py-4 rounded-xl font-black text-[10px] uppercase tracking-widest flex flex-col items-center gap-2 hover:bg-zinc-700 transition-all border border-zinc-700"
                >
                  <Home className="w-5 h-5" />
                  Ir para Loja
                </button>
              </div>

              <button 
                onClick={onLogout}
                className="w-full py-3 text-zinc-600 hover:text-gamer-red text-[9px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                Encerrar Sessão Admin
              </button>
            </div>
          )}
        </div>

        <div className="px-8 py-4 bg-zinc-950/50 border-t border-zinc-900 flex justify-between items-center">
          <span className="text-[8px] font-black text-zinc-700 uppercase tracking-widest">Protocol: PIN_AUTH_V1</span>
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
