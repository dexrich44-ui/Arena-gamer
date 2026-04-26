/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, FormEvent, ChangeEvent } from 'react';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  setDoc,
  deleteDoc,
  query, 
  orderBy, 
  where, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult
} from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from './lib/firebase';
import { Product, CartItem, Order, Category } from './types';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import Cart, { CheckoutData } from './components/Cart';
import AdminLogin from './components/AdminLogin';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Loader2, 
  Gamepad2, 
  MousePointer2, 
  Keyboard, 
  LayoutDashboard, 
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Package,
  Trash2,
  X
} from 'lucide-react';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [occupiedSlots, setOccupiedSlots] = useState<{date: string, slot: string}[]>([]);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('arena_admin_auth') === 'true';
  });
  const [currentPage, setCurrentPage] = useState<'home' | 'admin' | 'admin-login' | 'history'>('home');
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [storePage, setStorePage] = useState(1);
  const STORE_ITEMS_PER_PAGE = 8;

  // Reset pagination on filter change
  useEffect(() => {
    setStorePage(1);
  }, [categoryFilter, searchQuery]);

  // Auto-lock admin area when leaving to home
  useEffect(() => {
    if (currentPage === 'home' && isAdmin) {
      setIsAdmin(false);
      localStorage.removeItem('arena_admin_auth');
    }
  }, [currentPage, isAdmin]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Real-time Products
  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prods = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(prods);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'products'));
    return () => unsubscribe();
  }, []);

  // Real-time Slots (Public)
  useEffect(() => {
    const q = collection(db, 'slots');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOccupiedSlots(snapshot.docs.map(doc => doc.data() as {date: string, slot: string}));
    }, (err) => {
      console.warn('Could not load slots availability.');
    });
    return () => unsubscribe();
  }, []);

  // Real-time Orders
  useEffect(() => {
    if (!isAdmin) {
      setOrders([]);
      return;
    }

    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ords = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setOrders(ords);
    }, (err) => {
      // Don't use handleFirestoreError here to prevent unhandled promise rejection/crash for guest users
      console.warn('Orders listener restricted to admin access.');
    });
    return () => unsubscribe();
  }, [isAdmin]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        return prev.map(item => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { productId: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.productId !== id));
  };

  const updateCartQty = (id: string, qty: number) => {
    if (qty <= 0) return removeFromCart(id);
    setCart(prev => prev.map(item => item.productId === id ? { ...item, quantity: qty } : item));
  };

  const handleCheckout = async (data: CheckoutData) => {
    try {
      const orderData: Partial<Order> = {
        userId: user?.uid || 'guest',
        items: cart,
        total: cart.reduce((acc, item) => acc + item.price * item.quantity, 0) + 15,
        customerName: data.name,
        phone: data.phone,
        location: { neighborhood: data.neighborhood, city: data.city },
        deliveryDate: data.deliveryDate,
        deliverySlot: data.deliverySlot,
        paymentMethod: data.paymentMethod,
        status: 'pending',
        createdAt: Date.now(),
      };

      await addDoc(collection(db, 'orders'), orderData);
      
      // Update public slots availability
      try {
        const slotId = `${data.deliveryDate}_${data.deliverySlot}`.replace(/\//g, '-').replace(/\s+/g, '');
        await setDoc(doc(db, 'slots', slotId), {
          date: data.deliveryDate,
          slot: data.deliverySlot
        });
      } catch (slotErr) {
        console.warn('Failed to update slot availability, but order was saved.', slotErr);
      }
      
      // WhatsApp Summary
      const summary = `🚀 *NOVO PEDIDO - ARENA GAMER*\n\n` +
        `👤 Cliente: ${data.name}\n` +
        `📞 Tel: ${data.phone}\n` +
        `📍 Endereço: ${data.neighborhood}, ${data.city}\n\n` +
        `📦 Itens:\n${cart.map(i => `- ${i.quantity}x ${i.name}`).join('\n')}\n\n` +
        `📅 Entrega: ${data.deliveryDate} (${data.deliverySlot})\n` +
        `💳 Pagamento: ${data.paymentMethod === 'cash' ? '💵 Na Entrega' : '⚡ Express'}\n` +
        `💰 *TOTAL: R$ ${orderData.total?.toFixed(2)}*`;

      const whatsappUrl = `https://wa.me/55975933487?text=${encodeURIComponent(summary)}`;
      window.open(whatsappUrl, '_blank');

      setCart([]);
      setIsCartOpen(false);
      alert('Pedido realizado com sucesso! Aguarde nossa confirmação via WhatsApp.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
      alert('Erro ao processar pedido. Tente novamente.');
    }
  };

  const handleAdminAuth = (pin: string) => {
    // Secret PIN Code
    const ADMIN_PIN = '2006';
    
    if (pin === ADMIN_PIN) {
      setIsAdmin(true);
      localStorage.setItem('arena_admin_auth', 'true');
      setCurrentPage('admin');
      return true;
    }
    return false;
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsAdmin(false);
      localStorage.removeItem('arena_admin_auth');
      setCurrentPage('home');
    } catch (err) {
      console.error(err);
    }
  };

  const seedProducts = async () => {
    if (!isAdmin) return;
    const initial = [
      {
        name: "Teclado Mecânico RGB Pro",
        description: "Switches Blue, anti-ghosting total, iluminação customizável.",
        price: 289.90,
        category: "teclado" as Category,
        image: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?q=80&w=600&auto=format&fit=crop",
        stock: 10,
        createdAt: Date.now()
      },
      {
        name: "Mouse Gamer 12000 DPI",
        description: "Sensor óptico de alta precisão, 7 botões programáveis, pegada ergonômica.",
        price: 159.90,
        category: "mouse" as Category,
        image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?q=80&w=600&auto=format&fit=crop",
        stock: 15,
        createdAt: Date.now()
      },
      {
        name: "Teclado 60% Compact White",
        description: "Layout compacto para mais espaço no setup. Design minimalista.",
        price: 320.00,
        category: "teclado" as Category,
        image: "https://images.unsplash.com/photo-1595225476474-87563907a212?q=80&w=600&auto=format&fit=crop",
        stock: 5,
        createdAt: Date.now()
      },
      {
        name: "Controle DualSense PS5",
        description: "Haptic feedback, gatilhos adaptáveis, cor branca original.",
        price: 499.90,
        category: "controle" as Category,
        image: "https://images.unsplash.com/photo-1621259182978-fbf93132d53d?q=80&w=600&auto=format&fit=crop",
        stock: 8,
        createdAt: Date.now()
      }
    ];

    for (const p of initial) {
      await addDoc(collection(db, 'products'), p);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-gamer-black flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-gamer-accent animate-spin" />
      </div>
    );
  }

  const filteredProducts = products.filter(p => {
    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const navigateToAdmin = () => {
    if (isAdmin) {
      setCurrentPage('admin');
    } else {
      setCurrentPage('admin-login');
    }
  };

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error("Login failed:", err);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gamer-black overflow-hidden select-none">
      <div id="recaptcha-container"></div>
      <Navbar 
        cartCount={cart.reduce((acc, i) => acc + i.quantity, 0)} 
        onOpenCart={() => setIsCartOpen(true)}
        onNavigate={(p) => p === 'admin' ? navigateToAdmin() : setCurrentPage(p as any)}
        currentPage={currentPage}
        user={user}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar / Filters (High Density Pattern) */}
        <aside className="hidden lg:flex w-64 border-r border-zinc-800 flex-col py-6 px-6 gap-8 bg-zinc-950/20">
          <section>
            <h3 className="text-[10px] uppercase font-black tracking-[0.2em] text-zinc-500 mb-6">Categorias</h3>
            <div className="space-y-1.5">
              {[
                { id: 'all', label: 'Todos os Itens', icon: <Gamepad2 className="w-4 h-4" /> },
                { id: 'teclado', label: 'Teclados', icon: <Keyboard className="w-4 h-4" /> },
                { id: 'mouse', label: 'Mouses', icon: <MousePointer2 className="w-4 h-4" /> },
                { id: 'controle', label: 'Controles', icon: <Gamepad2 className="w-4 h-4" /> },
              ].map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id as any)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-all text-xs font-bold ${
                    categoryFilter === cat.id 
                    ? 'bg-gamer-accent/10 text-gamer-accent border-l-4 border-gamer-accent shadow-[0_0_15px_-5px_theme(colors.gamer-accent)]' 
                    : 'text-zinc-500 hover:bg-zinc-900/50 hover:text-zinc-300'
                  }`}
                >
                  {cat.icon}
                  {cat.label}
                </button>
              ))}
            </div>
          </section>

          {isAdmin && (
            <section className="mt-auto">
              <h3 className="text-[10px] uppercase font-black tracking-[0.2em] text-zinc-500 mb-4">Painel de Controle</h3>
              <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-lg group hover:border-gamer-accent/30 transition-all">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-[10px] font-bold text-zinc-400">Vendas Hoje</span>
                  <span className="text-[10px] font-black text-gamer-accent">R$ {orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString()).reduce((a, b) => a + b.total, 0).toFixed(2)}</span>
                </div>
                <div className="w-full bg-zinc-800 h-1 rounded-full overflow-hidden">
                  <div className="bg-gamer-accent h-full rounded-full w-2/3 shadow-[0_0_8px_theme(colors.gamer-accent)]"></div>
                </div>
                <button 
                  onClick={() => setCurrentPage('admin')}
                  className="mt-4 w-full py-2 bg-zinc-800 hover:bg-gamer-accent hover:text-black text-[9px] font-black uppercase rounded transition-all"
                >
                  Dashboard Completo
                </button>
              </div>
            </section>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto high-density-scrollbar bg-zinc-950/20">
          <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-10">
            {currentPage === 'home' ? (
              <>
                {/* Compact Hero Section */}
                <section className="relative h-[320px] rounded-2xl overflow-hidden group technical-border">
                  <div className="absolute inset-0 bg-gradient-to-t from-gamer-black via-gamer-black/40 to-transparent z-10" />
                  <img 
                    src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=1200&auto=format&fit=crop" 
                    alt="Banner" 
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2000ms] opacity-60"
                  />
                  <div className="relative z-20 h-full flex flex-col justify-end p-8 space-y-4">
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                      <span className="inline-block px-2 py-0.5 bg-gamer-accent text-black text-[9px] font-black uppercase tracking-widest rounded mb-2">SEASON SALE</span>
                      <h1 className="font-sans text-4xl md:text-5xl font-black tracking-tighter leading-none uppercase italic">
                        ARENA <span className="text-gamer-accent text-glow-technical font-black">X-STREAM</span>
                      </h1>
                      <div className="flex gap-4 mt-6">
                        <button className="bg-white text-black px-6 py-2 rounded font-black text-[10px] uppercase hover:bg-gamer-accent transition-colors">Ver Promoções</button>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 border-l border-zinc-700 pl-4 uppercase tracking-widest">
                          <span className="w-1.5 h-1.5 bg-gamer-accent rounded-full animate-ping"></span>
                          Estoque físico local
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </section>

                {/* Sub Header (Mobile Navigation Support) */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-800 pb-6">
                  <div>
                    <h2 className="text-[11px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-2">Marketplace</h2>
                    <h3 className="text-2xl font-black tracking-tighter uppercase">HARDWARE DE ELITE</h3>
                  </div>
                  
                  {/* Mobile Mobile Category Switcher */}
                  <div className="lg:hidden flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {[
                      { id: 'all', label: 'TUDO' },
                      { id: 'teclado', label: 'TECLADOS' },
                      { id: 'mouse', label: 'MOUSES' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setCategoryFilter(cat.id as any)}
                        className={`whitespace-nowrap px-4 py-2 rounded text-[10px] font-black tracking-widest transition-all border ${
                          categoryFilter === cat.id 
                            ? 'bg-gamer-accent text-black border-gamer-accent' 
                            : 'bg-zinc-900 text-zinc-500 border-zinc-800 hover:text-zinc-300'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="relative flex-1 md:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                      <input 
                        type="text" 
                        placeholder="Pesquisar..."
                        className="bg-zinc-900/50 border border-zinc-800 rounded-md py-2 pl-9 pr-4 w-full text-xs outline-none focus:border-gamer-accent"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Products Grid (High Density) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredProducts.slice((storePage - 1) * STORE_ITEMS_PER_PAGE, storePage * STORE_ITEMS_PER_PAGE).map(product => (
                    <ProductCard 
                      key={product.id} 
                      product={product} 
                      onAddToCart={addToCart} 
                    />
                  ))}
                  {filteredProducts.length === 0 && (
                    <div className="col-span-full py-16 text-center bg-zinc-900/10 border border-dashed border-zinc-800 rounded-xl">
                      <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest">Nenhum hardware encontrado na zona de busca.</p>
                    </div>
                  )}
                </div>

                {/* Pagination Controls */}
                {filteredProducts.length > STORE_ITEMS_PER_PAGE && (
                  <div className="flex items-center justify-center gap-4 pt-6">
                    <button 
                      onClick={() => setStorePage(prev => Math.max(1, prev - 1))}
                      disabled={storePage === 1}
                      className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      Voltar
                    </button>
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                      Página {storePage} de {Math.ceil(filteredProducts.length / STORE_ITEMS_PER_PAGE)}
                    </span>
                    <button 
                      onClick={() => setStorePage(prev => Math.min(Math.ceil(filteredProducts.length / STORE_ITEMS_PER_PAGE), prev + 1))}
                      disabled={storePage >= Math.ceil(filteredProducts.length / STORE_ITEMS_PER_PAGE)}
                      className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                      Avançar
                    </button>
                  </div>
                )}
              </>
            ) : currentPage === 'admin-login' ? (
              <AdminLogin 
                isAdmin={isAdmin}
                onLoginAdmin={handleAdminAuth}
                onLogout={handleLogout}
                onNavigate={setCurrentPage}
              />
            ) : currentPage === 'history' ? (
              <OrderHistory user={user} />
            ) : (
              <div className="space-y-8">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-6">
                  <div>
                    <h2 className="text-[11px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-2">Gestão de Sistema</h2>
                    <h3 className="text-4xl font-black tracking-tighter uppercase flex items-center gap-4">
                      <LayoutDashboard className="w-8 h-8 text-gamer-accent" />
                      COMMAND CENTER
                    </h3>
                  </div>
                  {isAdmin && products.length === 0 && (
                    <button 
                      onClick={seedProducts}
                      className="bg-gamer-accent text-black px-6 py-2 rounded font-black text-xs uppercase"
                    >
                      Injetar Seed
                    </button>
                  )}
                </div>

                {!isAdmin ? (
                   <div className="py-20 text-center space-y-4 bg-gamer-red/5 border border-gamer-red/20 rounded-xl">
                    <h3 className="text-xl font-black text-gamer-red uppercase tracking-widest">Acesso Negado</h3>
                    <p className="text-xs text-zinc-500 max-w-xs mx-auto">Credenciais administrativas não detectadas para este terminal.</p>
                   </div>
                ) : (
                  <AdminPanel products={products} orders={orders} />
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Footer Status Bar (High Density Pattern) */}
      <footer className="h-8 bg-zinc-950 border-t border-zinc-800 px-6 flex items-center justify-between shrink-0">
        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">STATUS:</span>
            <span className="text-[9px] font-black text-green-500 uppercase tracking-widest animate-pulse">Servidor Ativo</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">LOCAL:</span>
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Brasil / Entrega Local</span>
          </div>
        </div>
        <div className="flex gap-6 items-center">
          <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest hidden lg:block">System Ver: 2.0.4-Neo</span>
          <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">ID: {user?.uid.slice(0, 8) || 'GUEST-SESSION'}</span>
        </div>
      </footer>

      <Cart 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        items={cart}
        onRemoveItem={removeFromCart}
        onUpdateQuantity={updateCartQty}
        onCheckout={handleCheckout}
        occupiedSlots={occupiedSlots}
      />

      {/* Floating Action Button for Contact */}
      <button 
        onClick={() => window.open('https://wa.me/55975933487', '_blank')}
        className="fixed bottom-6 right-6 z-40 bg-[#25D366] p-4 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all group"
      >
        <div className="absolute -top-12 right-0 bg-black/80 px-3 py-1 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">
          Suporte via WhatsApp
        </div>
        <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766 0-3.18-2.587-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793 0-.852.448-1.271.607-1.442.159-.171.347-.214.463-.214.116 0 .231.006.332.012.109.006.253-.041.397.308.145.348.491 1.2.535 1.288.043.087.072.188.014.303-.058.116-.087.188-.173.289l-.26.303c-.088.101-.18.211-.077.387.103.176.457.753.981 1.218.675.601 1.242.787 1.416.874.174.087.275.072.376-.043s.434-.507.549-.68c.116-.174.232-.145.39-.087.159.058 1.013.477 1.187.564.174.087.289.13.332.202.045.072.045.419-.1.824z"/>
        </svg>
      </button>
    </div>
  );
}

// Sub-components
function OrderHistory({ user }: { user: FirebaseUser | null }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'orders'), 
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  if (!user) {
    return (
      <div className="py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-gamer-red mx-auto" />
        <h3 className="text-xl font-black uppercase italic tracking-tighter">Login Necessário</h3>
        <p className="text-xs text-zinc-500">Faça login para ver seu histórico de hardware.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="w-8 h-8 text-gamer-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-800 pb-6">
        <h2 className="text-[11px] font-black text-zinc-500 uppercase tracking-[0.3em] mb-2">Seus Ativos</h2>
        <h3 className="text-4xl font-black tracking-tighter uppercase">HISTÓRICO_COMPRAS</h3>
      </div>

      <div className="space-y-4">
        {orders.map(order => (
          <div key={order.id} className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-5 hover:border-zinc-700 transition-all">
            <div className="flex flex-col md:flex-row justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-widest">PEDIDO_{order.id.slice(-6).toUpperCase()}</p>
                <p className="text-xs font-bold text-zinc-300 italic">{new Date(order.createdAt).toLocaleDateString()} às {new Date(order.createdAt).toLocaleTimeString()}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">STATUS</p>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${
                    order.status === 'delivered' ? 'bg-green-500/10 text-green-500' :
                    order.status === 'pending' ? 'bg-gamer-accent/10 text-gamer-accent' :
                    order.status === 'cancelled' ? 'bg-gamer-red/10 text-gamer-red' :
                    'bg-zinc-800 text-zinc-400'
                  }`}>
                    {order.status}
                  </span>
                </div>
                <div className="text-right pl-4 border-l border-zinc-800">
                  <p className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">TOTAL</p>
                  <p className="font-mono font-bold text-gamer-accent text-lg">R$ {order.total.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-zinc-800/50 flex flex-wrap gap-2">
              {order.items.map(item => (
                <div key={item.productId} className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded flex gap-2 items-center">
                  <span className="text-[10px] font-black text-gamer-accent">{item.quantity}x</span>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase truncate max-w-[120px]">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        {orders.length === 0 && (
          <div className="py-20 text-center border border-dashed border-zinc-800 rounded-xl">
             <LayoutDashboard className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
             <p className="text-xs font-black text-zinc-600 uppercase tracking-widest">Nenhum pedido detectado no banco de dados.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminPanel({ products, orders }: { products: Product[], orders: Order[] }) {
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'stats'>('orders');
  const [currentPageProducts, setCurrentPageProducts] = useState(1);
  const ITEMS_PER_PAGE = 6;
  
  const [isUpdating, setIsUpdating] = useState(false);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  
  const [pendingUpdate, setPendingUpdate] = useState<{order: Order, status: Order['status']} | null>(null);
  
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    category: 'teclado',
    price: 0,
    stock: 0,
    description: '',
    image: '',
  });

  const handleAddProduct = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (!newProduct.name || !newProduct.price || !newProduct.image) return;
      await addDoc(collection(db, 'products'), {
        ...newProduct,
        createdAt: Date.now()
      });
      setIsAddingProduct(false);
      setNewProduct({ name: '', category: 'teclado', price: 0, stock: 0, description: '', image: '' });
      alert('Produto adicionado ao arsenal!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'products');
    }
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert("Imagem muito pesada! Tente uma de até 1MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProduct(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const sendWhatsAppNotification = (order: Order, newStatus: Order['status']) => {
    const statusMap: Record<string, string> = {
      'pending': '⏳ Pendente',
      'confirmed': '✅ Confirmado',
      'shipped': '🚚 Em Trânsito / Enviado',
      'delivered': '🏁 Entregue',
      'cancelled': '❌ Cancelado'
    };

    const statusLabel = statusMap[newStatus] || newStatus;
    const message = `Olá ${order.customerName}! 👋\n\n` +
      `Passando para informar que o status do seu pedido na *Arena Gamer* foi atualizado:\n\n` +
      `📦 Pedido: #${order.id.slice(-6).toUpperCase()}\n` +
      `🆕 Novo Status: *${statusLabel.toUpperCase()}*\n\n` +
      `Agradecemos a preferência! 🎮🚀`;

    const cleanPhone = order.phone.replace(/\D/g, '');
    const finalPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`;
    const whatsappUrl = `https://wa.me/${finalPhone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  const updateStatus = async (order: Order, status: Order['status']) => {
    setIsUpdating(true);
    try {
      const orderRef = doc(db, 'orders', order.id);
      await updateDoc(orderRef, { status, updatedAt: Date.now() });

      // Send WhatsApp notification
      sendWhatsAppNotification(order, status);

      // Management of slots availability
      const slotId = `${order.deliveryDate}_${order.deliverySlot}`.replace(/\//g, '-').replace(/\s+/g, '');
      if (status === 'cancelled') {
        try {
          await deleteDoc(doc(db, 'slots', slotId));
        } catch (e) { /* might already be deleted */ }
      } else if ((order.status as string) === 'cancelled') {
        // Restoring from cancelled
        await setDoc(doc(db, 'slots', slotId), {
          date: order.deliveryDate,
          slot: order.deliverySlot
        });
      }
      setNotification({ message: 'Status atualizado com sucesso!', type: 'success' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
      setNotification({ message: 'Erro ao atualizar status.', type: 'error' });
    } finally {
      setIsUpdating(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-1 bg-zinc-900/50 p-1 rounded-lg border border-zinc-800 w-fit">
        {[
          { id: 'orders', label: 'PEDIDOS', count: orders.length },
          { id: 'products', label: 'CATÁLOGO', count: products.length },
          { id: 'stats', label: 'MÉTRICAS', count: null },
        ].map((tab) => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded text-[10px] font-black tracking-widest transition-all ${
              activeTab === tab.id 
                ? 'bg-gamer-accent text-black shadow-lg' 
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {tab.label} {tab.count !== null && `(${tab.count})`}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'orders' && (
          <motion.div
            key="orders"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-3"
          >
            {orders.map(order => (
              <div key={order.id} className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-5 flex flex-col lg:flex-row gap-6 hover:border-zinc-700 transition-all group">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[9px] text-zinc-600 font-bold uppercase tracking-[0.2em] mb-1">REQ_ID: {order.id.slice(-8).toUpperCase()}</p>
                      <h4 className="font-bold text-lg text-zinc-100 group-hover:text-gamer-accent transition-colors">{order.customerName}</h4>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded text-[9px] font-black uppercase tracking-widest ${
                        order.status === 'delivered' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                        order.status === 'pending' ? 'bg-gamer-accent/10 text-gamer-accent border border-gamer-accent/20 animate-pulse' :
                        'bg-zinc-800 text-zinc-400 border border-zinc-700'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-zinc-800/50">
                    <div className="space-y-1">
                      <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-black">CONTATO</p>
                      <p className="text-xs font-mono text-zinc-300">{order.phone}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-black">AGENDAMENTO</p>
                      <p className="text-xs font-mono text-zinc-300">{order.deliveryDate} | {order.deliverySlot}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-black">ZONA</p>
                      <p className="text-xs font-mono text-zinc-300">{order.location.neighborhood}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-black">VALOR_BRUTO</p>
                      <p className="text-xs font-mono font-bold text-gamer-accent">R$ {order.total.toFixed(2)}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {['confirmed', 'shipped', 'delivered', 'cancelled'].map(s => (
                      <button 
                        key={s}
                        disabled={isUpdating}
                        onClick={() => setPendingUpdate({ order, status: s as any })}
                        className={`text-[9px] font-black px-2.5 py-1.5 rounded transition-all tracking-tighter uppercase relative ${
                          (order.status as string) === s 
                          ? 'bg-zinc-100 text-black' 
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-500 hover:text-zinc-200 hover:border-zinc-600'
                        } ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {isUpdating && pendingUpdate?.order?.id === order.id && pendingUpdate?.status === s ? (
                          <span className="flex items-center gap-1 group-disabled:animate-pulse">
                            <span className="w-2 h-2 bg-current rounded-full animate-bounce" />
                            {s}
                          </span>
                        ) : (
                          s
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="lg:w-72 bg-zinc-950/50 rounded-lg p-4 border border-zinc-800 flex flex-col gap-3">
                  <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
                    <span className="text-[9px] font-black text-zinc-600 uppercase">Manifesto de Itens</span>
                    <Package className="w-3 h-3 text-zinc-600" />
                  </div>
                  <ul className="space-y-2 overflow-y-auto max-h-32 high-density-scrollbar pr-2">
                    {order.items.map(item => (
                      <li key={item.productId} className="flex justify-between items-center text-[11px]">
                        <span className="text-zinc-400"><span className="text-gamer-accent font-bold">{item.quantity}x</span> {item.name}</span>
                        <span className="font-mono text-zinc-500">R${item.price.toFixed(0)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-2 border-t border-zinc-800 flex justify-between items-center">
                    <span className="text-[10px] font-black text-zinc-500 uppercase">Método</span>
                    <span className="text-[10px] font-black text-zinc-300 uppercase italic">[{order.paymentMethod}]</span>
                  </div>
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <div className="py-20 text-center border border-dashed border-zinc-800 rounded-xl">
                <p className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em]">Aguardando Fluxo de Dados</p>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'products' && (
          <motion.div
            key="products"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-zinc-400 uppercase tracking-widest">Catálogo de Ativos</h3>
              <button 
                onClick={() => setIsAddingProduct(true)}
                className="bg-gamer-accent text-black px-4 py-2 rounded text-[10px] font-black uppercase tracking-widest shadow-lg shadow-gamer-accent/20 hover:scale-105 transition-transform"
              >
                + Novo Produto
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.slice((currentPageProducts - 1) * ITEMS_PER_PAGE, currentPageProducts * ITEMS_PER_PAGE).map(p => (
                <div key={p.id} className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-4 flex gap-4 items-center">
                  <div className="w-16 h-16 bg-zinc-800 rounded-lg overflow-hidden shrink-0">
                    <img src={p.image} alt={p.name} className="w-full h-full object-cover opacity-60" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-zinc-100 truncate">{p.name}</h4>
                    <p className="text-[10px] font-mono text-gamer-accent">R$ {p.price.toFixed(2)}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${p.stock > 0 ? 'bg-green-500/10 text-green-500' : 'bg-gamer-red/10 text-gamer-red'}`}>
                        {p.stock} UN
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={async () => {
                      if (confirm('Remover este item permanentemente?')) {
                        await deleteDoc(doc(db, 'products', p.id!));
                      }
                    }}
                    className="p-2 text-zinc-700 hover:text-gamer-red transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {products.length > ITEMS_PER_PAGE && (
              <div className="flex justify-center items-center gap-2 pt-4">
                <button 
                  onClick={() => setCurrentPageProducts(p => Math.max(1, p - 1))}
                  disabled={currentPageProducts === 1}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 rounded text-[10px] font-black uppercase text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Anterior
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.ceil(products.length / ITEMS_PER_PAGE) }).map((_, i) => (
                    <button 
                      key={i}
                      onClick={() => setCurrentPageProducts(i + 1)}
                      className={`w-8 h-8 rounded text-[10px] font-black ${
                        currentPageProducts === i + 1 
                        ? 'bg-gamer-accent text-black' 
                        : 'bg-zinc-900 text-zinc-500 border border-zinc-800'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setCurrentPageProducts(p => Math.min(Math.ceil(products.length / ITEMS_PER_PAGE), p + 1))}
                  disabled={currentPageProducts === Math.ceil(products.length / ITEMS_PER_PAGE)}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 rounded text-[10px] font-black uppercase text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Próxima
                </button>
              </div>
            )}

            {isAddingProduct && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
                <motion.div 
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-zinc-950 border border-zinc-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
                >
                  <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                    <h3 className="font-black text-lg uppercase tracking-tighter">Novo Item no arsenal</h3>
                    <button onClick={() => setIsAddingProduct(false)} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
                  </div>
                  <form onSubmit={handleAddProduct} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Nome do Dispositivo</label>
                        <input 
                          required
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                          value={newProduct.name}
                          onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                          placeholder="Ex: Razer Deathadder V3"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Categoria</label>
                        <select 
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                          value={newProduct.category}
                          onChange={e => setNewProduct({...newProduct, category: e.target.value as any})}
                        >
                          <option value="teclado">TECLADOS</option>
                          <option value="mouse">MOUSES</option>
                          <option value="controle">CONTROLES</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Valor Unitário</label>
                        <input 
                          type="number"
                          required
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                          value={newProduct.price}
                          onChange={e => setNewProduct({...newProduct, price: parseFloat(e.target.value)})}
                          placeholder="0.00"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Estoque Físico</label>
                        <input 
                          type="number"
                          required
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                          value={newProduct.stock}
                          onChange={e => setNewProduct({...newProduct, stock: parseInt(e.target.value)})}
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Upload de Imagem</label>
                        <div className="flex flex-col gap-2">
                          <label className="w-full h-10 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center cursor-pointer hover:border-gamer-accent transition-all">
                            <span className="text-[10px] font-black text-zinc-500 uppercase">Selecionar Arquivo</span>
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={handleImageUpload}
                            />
                          </label>
                          {newProduct.image && (
                            <div className="h-20 w-full rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900 flex items-center justify-center">
                              <img src={newProduct.image} alt="Preview" className="h-full object-contain" />
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">URL da Imagem (Opcional)</label>
                        <input 
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                          value={newProduct.image}
                          onChange={e => setNewProduct({...newProduct, image: e.target.value})}
                          placeholder="Ou cole o link aqui..."
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Descrição Técnica</label>
                      <textarea 
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent min-h-[80px]"
                        value={newProduct.description}
                        onChange={e => setNewProduct({...newProduct, description: e.target.value})}
                        placeholder="Destaques e specs..."
                      />
                    </div>

                    <div className="pt-4 flex gap-3">
                      <button 
                        type="button"
                        onClick={() => setIsAddingProduct(false)}
                        className="flex-1 py-3 bg-zinc-800 text-[10px] font-black uppercase rounded-lg hover:bg-zinc-700 transition-colors"
                      >
                        Abortar
                      </button>
                      <button 
                        type="submit"
                        className="flex-1 py-3 bg-gamer-accent text-black text-[10px] font-black uppercase rounded-lg hover:scale-[1.02] shadow-xl transition-all"
                      >
                        Publicar Item
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}
        
        {activeTab === 'stats' && (
          <motion.div
            key="stats"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            {[
              { label: 'VOLUME_TOTAL_VENDAS', value: `R$ ${orders.reduce((acc, o) => o.status !== 'cancelled' ? acc + o.total : acc, 0).toFixed(2)}`, accent: 'cyan' },
              { label: 'OPERAÇÕES_HOJE', value: orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString()).length, accent: 'green' },
              { label: 'TICKET_MÉDIO_SESSÃO', value: `R$ ${(orders.reduce((acc, o) => acc + o.total, 0) / (orders.length || 1)).toFixed(2)}`, accent: 'zinc' }
            ].map(stat => (
              <div key={stat.label} className="bg-zinc-900/40 border border-zinc-800 p-6 rounded-xl flex flex-col gap-4 group hover:border-zinc-700 transition-all">
                <p className="text-[9px] font-black text-zinc-600 tracking-[0.2em]">{stat.label}</p>
                <p className={`text-3xl font-black font-sans tracking-tighter ${stat.accent === 'cyan' ? 'text-gamer-accent' : stat.accent === 'green' ? 'text-green-500' : 'text-zinc-100'}`}>
                  {stat.value}
                </p>
                <div className="w-full bg-zinc-800 h-0.5 rounded-full overflow-hidden">
                   <div className={`h-full rounded-full w-2/3 ${stat.accent === 'cyan' ? 'bg-gamer-accent shadow-[0_0_8px_cyan]' : stat.accent === 'green' ? 'bg-green-500' : 'bg-zinc-600'}`}></div>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[400] px-6 py-3 rounded-xl border flex items-center gap-3 shadow-2xl ${
              notification.type === 'success' 
                ? 'bg-zinc-900 border-green-500/50 text-green-500' 
                : 'bg-zinc-900 border-red-500/50 text-red-500'
            }`}
          >
            {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            <span className="text-xs font-black uppercase tracking-widest">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirmation Modal */}
      {pendingUpdate && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-zinc-950 border border-zinc-800 w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl"
          >
            <div className="p-6 text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-gamer-accent/10 rounded-full flex items-center justify-center border border-gamer-accent/20">
                  <AlertTriangle className="w-8 h-8 text-gamer-accent" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-black uppercase italic tracking-tighter">Confirmar Alteração?</h3>
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mt-2 leading-relaxed">
                  O status do pedido de <span className="text-zinc-300">{pendingUpdate.order.customerName}</span> será alterado para <span className="text-gamer-accent">{pendingUpdate.status.toUpperCase()}</span>.
                </p>
                <div className="mt-4 p-3 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                  <p className="text-[9px] text-zinc-400 font-bold uppercase text-left">Uma notificação será enviada via WhatsApp para o cliente.</p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  onClick={() => setPendingUpdate(null)}
                  className="flex-1 py-3 bg-zinc-800 text-[10px] font-black uppercase rounded-lg hover:bg-zinc-700 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => {
                    updateStatus(pendingUpdate.order, pendingUpdate.status);
                    setPendingUpdate(null);
                  }}
                  className="flex-1 py-3 bg-gamer-accent text-black text-[10px] font-black uppercase rounded-lg hover:scale-[1.02] transition-all"
                >
                  Confirmar e Enviar
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
