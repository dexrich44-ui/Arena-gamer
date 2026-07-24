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
  getDoc,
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
import { Product, CartItem, Order, Category, Publication, UserProfile } from './types';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import AdminPublisherBox from './components/AdminPublisherBox';
import FacebookProductPost from './components/FacebookProductPost';
import Cart, { CheckoutData } from './components/Cart';
import AdminLogin from './components/AdminLogin';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import { 
  Search, 
  Loader2, 
  Gamepad2, 
  MousePointer2, 
  Keyboard, 
  LayoutDashboard, 
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Package,
  Trash2,
  LogOut,
  X,
  ShoppingCart,
  User,
  MapPin,
  History,
  Sparkles,
  Camera,
  RefreshCw,
  Save,
  Navigation,
  Map as MapIcon,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix for custom icons in Leaflet with React
const driverIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
});

function ChangeView({ center, zoom }: { center: [number, number], zoom: number }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function ProfilePage({ 
  profile, 
  onUpdateProfile 
}: { 
  profile: UserProfile, 
  onUpdateProfile: (p: Partial<UserProfile>) => Promise<void> 
}) {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [tempAvatar, setTempAvatar] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    try {
      if (process.env.GEMINI_API_KEY) {
        const response = await genAI.models.generateImages({
          model: 'imagen-3.0-generate-002',
          prompt: `A professional 3D gamer avatar profile picture, minimalist tech style, neon accents, centered composition, high quality digital art: ${prompt}`,
          config: {
            numberOfImages: 1,
            outputMimeType: 'image/png',
            aspectRatio: '1:1',
          },
        });

        if (response?.generatedImages?.[0]?.image?.imageBytes) {
          const base64 = response.generatedImages[0].image.imageBytes;
          const url = `data:image/png;base64,${base64}`;
          setTempAvatar(url);
          setIsGenerating(false);
          return;
        }
      }
      
      // Fallback gamer avatar generated from seed prompt
      const seed = encodeURIComponent(prompt.trim() || 'gamer');
      const fallbackUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=09090b&textureChance=100`;
      setTempAvatar(fallbackUrl);
    } catch (err) {
      console.warn("Imagen API disabled or unauthorized, using Gamer Avatar Generator fallback:", err);
      const seed = encodeURIComponent(prompt.trim() || 'gamer-pro');
      const fallbackUrl = `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}&backgroundColor=09090b`;
      setTempAvatar(fallbackUrl);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!tempAvatar) return;
    await onUpdateProfile({ avatar: tempAvatar });
    setTempAvatar(null);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto"
    >
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-8 border-b border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center gap-6">
            <div className="relative group">
              <div className="w-24 h-24 rounded-2xl bg-zinc-800 border border-zinc-700 overflow-hidden flex items-center justify-center relative">
                {tempAvatar || profile.avatar ? (
                  <img 
                    src={tempAvatar || profile.avatar} 
                    alt="Avatar" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="w-10 h-10 text-zinc-600" />
                )}
                {isGenerating && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                    <Loader2 className="w-8 h-8 text-gamer-accent animate-spin" />
                  </div>
                )}
              </div>
              <div className="absolute -bottom-2 -right-2 bg-gamer-accent p-1.5 rounded-lg shadow-lg">
                <Camera className="w-4 h-4 text-black" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-black uppercase tracking-tighter text-white">Meu Perfil</h2>
              <p className="text-zinc-500 font-bold text-sm italic">{profile.email}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                  profile.role === 'admin' ? 'bg-gamer-red/10 text-gamer-red border-gamer-red/20' : 'bg-gamer-accent/10 text-gamer-accent border-gamer-accent/20'
                }`}>
                  {profile.role}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-gamer-accent" />
              <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">Criador de Avatar AI (Imagen)</h3>
            </div>
            <p className="text-[10px] text-zinc-500 font-bold leading-relaxed uppercase tracking-wide">
              Descreva seu estilo e deixe a IA da Google gerar um avatar único para sua identidade gamer.
            </p>
            
            <div className="flex gap-3">
              <input 
                type="text"
                placeholder="Ex: Guerreiro cibernético com máscara de neon azul..."
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-xs text-white outline-none focus:border-gamer-accent transition-all placeholder:text-zinc-700"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleGenerate()}
              />
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt}
                className="px-6 bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-gamer-accent hover:border-gamer-accent transition-all rounded-xl flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                {isGenerating ? (
                   <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                )}
              </button>
            </div>

            {tempAvatar && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center justify-between bg-gamer-accent/10 border border-gamer-accent/30 rounded-xl p-4 mt-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-gamer-accent/30 bg-black">
                    <img src={tempAvatar} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-gamer-accent uppercase">Novo Avatar Gerado!</span>
                    <p className="text-[9px] text-gamer-accent/60 font-bold">Gostou do resultado?</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setTempAvatar(null)}
                    className="px-4 py-2 text-[9px] font-black uppercase text-zinc-500 hover:text-white transition-all"
                  >
                    Descartar
                  </button>
                  <button 
                    onClick={handleSave}
                    className="px-4 py-2 bg-gamer-accent text-black text-[9px] font-black uppercase rounded-lg shadow-lg shadow-gamer-accent/20 hover:scale-105 transition-all flex items-center gap-2"
                  >
                    <Save className="w-3 h-3" />
                    Salvar Avatar
                  </button>
                </div>
              </motion.div>
            )}
          </section>

          <footer className="pt-8 border-t border-zinc-900 flex justify-between items-center text-[9px] font-bold text-zinc-700 uppercase tracking-[0.2em]">
            <span>Arena Gamer ID: {profile.uid.slice(0, 8)}...</span>
            <span>Powered by Imagen 3</span>
          </footer>
        </div>
      </div>
    </motion.div>
  );
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [publications, setPublications] = useState<Publication[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [occupiedSlots, setOccupiedSlots] = useState<{date: string, slot: string}[]>([]);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('arena_admin_auth') === 'true';
  });
  const [currentPage, setCurrentPage] = useState<'home' | 'admin' | 'admin-login' | 'history' | 'profile'>(() => {
    const isOwner = localStorage.getItem('arena_admin_auth') === 'true';
    return isOwner ? 'admin' : 'home';
  });
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [viewMode, setViewMode] = useState<'feed' | 'grid'>('feed');
  const [storePage, setStorePage] = useState(1);
  const STORE_ITEMS_PER_PAGE = 8;

  const handleDeleteProduct = async (productId: string) => {
    if (!isAdmin) {
      alert('Apenas administradores podem apagar publicações de produtos.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'products', productId));
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'products');
    }
  };

  // Reset pagination on filter change
  useEffect(() => {
    setStorePage(1);
  }, [categoryFilter, searchQuery, onlyInStock]);

  // Auto-lock admin area when leaving to home
  useEffect(() => {
    // Only lock if we are switching TO home FROM admin
    // This effect now correctly handles transitions rather than initial state
    if (currentPage === 'home' && isAdmin && localStorage.getItem('arena_admin_auth') === 'true') {
      setIsAdmin(false);
      localStorage.removeItem('arena_admin_auth');
    }
  }, [currentPage]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        // Sync Profile
        const userDoc = await getDoc(doc(db, 'users', u.uid));
        if (userDoc.exists()) {
          setUserProfile({ id: userDoc.id, ...userDoc.data() } as any);
        } else {
          const newProfile: UserProfile = {
            uid: u.uid,
            email: u.email || '',
            role: 'user'
          };
          await setDoc(doc(db, 'users', u.uid), newProfile);
          setUserProfile(newProfile);
        }
      } else {
        setUserProfile(null);
      }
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
    const q = query(collection(db, 'publications'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setPublications(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Publication)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'publications'));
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
      const deliveryFee = data.deliveryType === 'pickup' ? 0 : 2500;
      const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
      const totalAmount = subtotal + deliveryFee;

      const orderData: Partial<Order> = {
        userId: user?.uid || 'guest',
        items: cart,
        total: totalAmount,
        customerName: data.name,
        phone: data.phone,
        location: { neighborhood: data.neighborhood || 'Centro', city: data.city || 'Luanda' },
        neighborhood: data.neighborhood || 'Centro',
        city: data.city || 'Luanda',
        deliveryType: data.deliveryType,
        deliveryDate: data.deliveryDate,
        deliverySlot: data.deliverySlot,
        paymentMethod: data.paymentMethod,
        paymentProof: data.paymentProof || '',
        paymentRef: data.paymentRef || '',
        notes: data.notes || '',
        deliveryFee: deliveryFee,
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
      
      // WhatsApp Summary for Angola (+244 975 933 487)
      const payLabel = data.paymentMethod === 'cash' 
        ? '💵 Pagamento na Entrega (TPA / Cash)' 
        : data.paymentMethod === 'express' || data.paymentMethod === 'iban' 
        ? '⚡ Multicaixa Express / IBAN' 
        : '💳 Referência Multicaixa';

      const summary = `🚀 *NOVO PEDIDO - ARENA GAMER ANGOLA*\n\n` +
        `👤 Cliente: ${data.name}\n` +
        `📞 Tel: ${data.phone}\n` +
        `📍 Recebimento: ${data.deliveryType === 'pickup' ? '🏢 Levantamento na Loja' : `🛵 Entrega em ${data.neighborhood}, ${data.city}`}\n\n` +
        `📦 Itens:\n${cart.map(i => `- ${i.quantity}x ${i.name} (${(i.price * i.quantity).toLocaleString('pt-AO')} Kz)`).join('\n')}\n\n` +
        `📅 Agendamento: ${data.deliveryDate} (${data.deliverySlot})\n` +
        `💳 Forma de Pagamento: ${payLabel}\n` +
        (data.notes ? `📝 Obs: ${data.notes}\n` : '') +
        `💰 *TOTAL: ${totalAmount.toLocaleString('pt-AO')} Kz*`;

      const whatsappUrl = `https://wa.me/244975933487?text=${encodeURIComponent(summary)}`;
      window.open(whatsappUrl, '_blank');

      setCart([]);
      setIsCartOpen(false);
      alert('Pedido registado com sucesso! Abrindo confirmação no WhatsApp (+244 975 933 487).');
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
        description: "Switches Blue, anti-ghosting total, iluminação RGB customizável, ideal para gaming competitivo.",
        price: 85000,
        category: "teclado" as Category,
        image: "https://images.unsplash.com/photo-1511467687858-23d96c32e4ae?q=80&w=600&auto=format&fit=crop",
        stock: 12,
        createdAt: Date.now()
      },
      {
        name: "Mouse Gamer 12000 DPI",
        description: "Sensor óptico de alta precisão, 7 botões programáveis, pegada ergonômica e cabo trançado.",
        price: 45000,
        category: "mouse" as Category,
        image: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?q=80&w=600&auto=format&fit=crop",
        stock: 15,
        createdAt: Date.now()
      },
      {
        name: "Teclado 60% Compact White",
        description: "Layout compacto de 61 teclas para mais espaço de movimento do mouse no seu setup.",
        price: 95000,
        category: "teclado" as Category,
        image: "https://images.unsplash.com/photo-1595225476474-87563907a212?q=80&w=600&auto=format&fit=crop",
        stock: 8,
        createdAt: Date.now()
      },
      {
        name: "Controle DualSense PS5",
        description: "Haptic feedback de última geração, gatilhos adaptáveis e microfone embutido.",
        price: 120000,
        category: "controle" as Category,
        image: "https://images.unsplash.com/photo-1621259182978-fbf93132d53d?q=80&w=600&auto=format&fit=crop",
        stock: 10,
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
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStock = !onlyInStock || p.stock > 0;
    return matchesCategory && matchesSearch && matchesStock;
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

  const handleUpdateProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), data);
      setUserProfile(prev => prev ? { ...prev, ...data } : null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'users');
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
        userProfile={userProfile}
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
                  <span className="text-[10px] font-black text-gamer-accent">{orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString()).reduce((a, b) => a + b.total, 0).toLocaleString('pt-AO')} Kz</span>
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
        <main id="main-content" className="flex-1 overflow-y-auto high-density-scrollbar bg-zinc-950/20">
          <div className="max-w-7xl mx-auto p-6 md:p-8 space-y-10">
            {currentPage === 'home' ? (
              <>
                {/* Facebook Admin Publisher Box */}
                <AdminPublisherBox 
                  isAdmin={isAdmin} 
                  onOpenAdminLogin={() => setCurrentPage('admin-login')}
                  onProductCreated={(newProd) => setProducts(prev => [newProd, ...prev])}
                />

                {/* Sub Header & Feed Controls */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
                  <div>
                    <h2 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.3em]">Arena Gamer Angola</h2>
                    <h3 className="text-xl sm:text-2xl font-black tracking-tighter uppercase text-white flex items-center gap-2">
                      <span>FEED & MARKETPLACE</span>
                      <span className="text-xs bg-gamer-accent/10 text-gamer-accent border border-gamer-accent/30 font-bold px-2 py-0.5 rounded uppercase">
                        {viewMode === 'feed' ? 'Modo Feed Facebook' : 'Modo Vitrine'}
                      </span>
                    </h3>
                  </div>

                  {/* Controls: Search, View Mode Toggle, Stock Filter */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* View Mode Toggle */}
                    <div className="bg-zinc-900 p-1 rounded-xl border border-zinc-800 flex items-center gap-1">
                      <button
                        onClick={() => setViewMode('feed')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                          viewMode === 'feed'
                            ? 'bg-gamer-accent text-black shadow-md'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        Feed Facebook
                      </button>
                      <button
                        onClick={() => setViewMode('grid')}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                          viewMode === 'grid'
                            ? 'bg-gamer-accent text-black shadow-md'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Package className="w-3.5 h-3.5" />
                        Grelha
                      </button>
                    </div>

                    <button
                      onClick={() => setOnlyInStock(!onlyInStock)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-[10px] font-black uppercase tracking-widest ${
                        onlyInStock 
                        ? 'bg-green-500/10 border-green-500/50 text-green-500' 
                        : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 hover:text-zinc-300'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      Em Estoque
                    </button>

                    <div className="relative flex-1 md:w-56">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-600" />
                      <input 
                        type="text" 
                        placeholder="Pesquisar no feed..."
                        className="bg-zinc-900/50 border border-zinc-800 rounded-xl py-2 pl-9 pr-4 w-full text-xs text-white outline-none focus:border-gamer-accent transition-all"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* Categories Bar */}
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                  {[
                    { id: 'all', label: 'TODAS AS PUBLICAÇÕES' },
                    { id: 'teclado', label: 'TECLADOS' },
                    { id: 'mouse', label: 'MOUSES' },
                    { id: 'controle', label: 'CONTROLES' },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setCategoryFilter(cat.id as any)}
                      className={`whitespace-nowrap px-4 py-2 rounded-xl text-[10px] font-black tracking-widest transition-all border ${
                        categoryFilter === cat.id 
                          ? 'bg-gamer-accent text-black border-gamer-accent shadow-md' 
                          : 'bg-zinc-900/80 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* FEED VIEW OR GRID VIEW */}
                {viewMode === 'feed' ? (
                  <div className="max-w-2xl mx-auto space-y-6 pt-2">
                    {filteredProducts.slice((storePage - 1) * STORE_ITEMS_PER_PAGE, storePage * STORE_ITEMS_PER_PAGE).map(product => (
                      <FacebookProductPost
                        key={product.id}
                        product={product}
                        onAddToCart={addToCart}
                        user={userProfile}
                        isAdmin={isAdmin}
                        onDeleteProduct={handleDeleteProduct}
                      />
                    ))}

                    {filteredProducts.length === 0 && (
                      <div className="py-16 text-center bg-zinc-900/10 border border-dashed border-zinc-800 rounded-2xl p-6">
                        <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
                          Nenhum produto publicado encontrado no feed.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pt-2">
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
                )}

                {/* Pagination Controls */}
                {filteredProducts.length > STORE_ITEMS_PER_PAGE && (
                  <div className="flex items-center justify-center gap-6 pt-10 pb-6 border-t border-zinc-900/50 mt-10">
                    <button 
                      onClick={() => {
                        setStorePage(prev => Math.max(1, prev - 1));
                        document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={storePage === 1}
                      className="flex items-center gap-2 px-4 py-2 border border-zinc-800 rounded-lg text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-gamer-accent hover:border-gamer-accent/30 disabled:opacity-20 disabled:cursor-not-allowed transition-all"
                    >
                      <ChevronLeft className="w-3 h-3" /> Voltar
                    </button>
                    <div className="flex gap-2">
                       {Array.from({ length: Math.ceil(filteredProducts.length / STORE_ITEMS_PER_PAGE) }).map((_, i) => (
                         <button 
                            key={i}
                            onClick={() => {
                              setStorePage(i + 1);
                              document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className={`w-8 h-8 rounded flex items-center justify-center text-[10px] font-black transition-all ${
                              storePage === i + 1 
                                ? 'bg-gamer-accent text-black shadow-lg shadow-gamer-accent/20' 
                                : 'bg-zinc-900 text-zinc-500 border border-zinc-800 hover:text-white'
                            }`}
                         >
                            {i + 1}
                         </button>
                       ))}
                    </div>
                    <button 
                      onClick={() => {
                        setStorePage(prev => Math.min(Math.ceil(filteredProducts.length / STORE_ITEMS_PER_PAGE), prev + 1));
                        document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      disabled={storePage >= Math.ceil(filteredProducts.length / STORE_ITEMS_PER_PAGE)}
                      className="flex items-center gap-2 px-4 py-2 border border-zinc-800 rounded-lg text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-gamer-accent hover:border-gamer-accent/30 disabled:opacity-20 disabled:cursor-not-allowed transition-all"
                    >
                      Avançar <ChevronRight className="w-3 h-3" />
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
                onGoogleLogin={handleLogin}
                isFirebaseAuthenticated={!!user}
                userEmail={user?.email}
              />
            ) : currentPage === 'profile' && userProfile ? (
              <ProfilePage 
                profile={userProfile}
                onUpdateProfile={handleUpdateProfile}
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
                  <AdminPanel 
                    products={products} 
                    orders={orders} 
                    publications={publications} 
                    onNavigate={setCurrentPage}
                    onLogin={handleLogin}
                    onLogout={() => {
                      setIsAdmin(false);
                      localStorage.removeItem('arena_admin_auth');
                      setCurrentPage('home');
                    }}
                  />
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
            <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Angola / Luanda & Províncias</span>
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
        onClick={() => window.open('https://wa.me/244975933487', '_blank')}
        className="fixed bottom-6 right-6 z-40 bg-[#25D366] p-4 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all group"
      >
        <div className="absolute -top-12 right-0 bg-black/80 px-3 py-1 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">
          WhatsApp: +244 975 933 487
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
  const [currentPage, setCurrentPage] = useState(1);
  const [trackingVisible, setTrackingVisible] = useState<string | null>(null);
  const ITEMS_PER_PAGE = 5;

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
        {orders.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE).map(order => (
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
                  <p className="font-mono font-bold text-gamer-accent text-lg">{(order.total || 0).toLocaleString('pt-AO')} Kz</p>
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

            {order.status === 'shipped' && order.driverCoords && (
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-gamer-accent">
                    <MapIcon className="w-4 h-4 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">GPS: ENTREGA EM TRÂNSITO</span>
                  </div>
                  <button 
                    onClick={() => setTrackingVisible(trackingVisible === order.id ? null : order.id)}
                    className="text-[9px] font-black uppercase tracking-widest text-zinc-500 hover:text-gamer-accent transition-colors bg-zinc-800/50 px-3 py-1 rounded-md border border-zinc-700"
                  >
                    {trackingVisible === order.id ? 'OCULTAR MAPA' : 'RASTREAR AO VIVO'}
                  </button>
                </div>
                
                {trackingVisible === order.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="overflow-hidden"
                  >
                    <OrderMap 
                      coords={order.driverCoords} 
                      label={`ENTREGADOR ARENA - PEDIDO ${order.id.slice(-6).toUpperCase()}`} 
                    />
                    <div className="mt-2 p-3 bg-zinc-900/50 rounded-lg border border-zinc-800 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gamer-accent/10 flex items-center justify-center border border-gamer-accent/30">
                        <Navigation className="w-4 h-4 text-gamer-accent" />
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] font-black text-white uppercase italic tracking-wider">Status: EM MOVIMENTO</p>
                        <p className="text-[9px] text-zinc-500 font-bold">Localização sincronizada via satélite com o seu terminal.</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </div>
        ))}

        {orders.length > ITEMS_PER_PAGE && (
          <div className="flex items-center justify-center gap-4 pt-6">
            <button 
              onClick={() => {
                setCurrentPage(p => Math.max(1, p - 1));
                document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              disabled={currentPage === 1}
              className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 transition-all shadow-lg"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
              Página {currentPage} de {Math.ceil(orders.length / ITEMS_PER_PAGE)}
            </span>
            <button 
              onClick={() => {
                setCurrentPage(p => Math.min(Math.ceil(orders.length / ITEMS_PER_PAGE), p + 1));
                document.getElementById('main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              disabled={currentPage === Math.ceil(orders.length / ITEMS_PER_PAGE)}
              className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 transition-all shadow-lg"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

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

function OrderMap({ coords, label }: { coords: { lat: number, lng: number }, label: string }) {
  return (
    <div className="h-64 w-full rounded-xl overflow-hidden border border-zinc-800 shadow-2xl relative" id="track-map-container">
      <MapContainer 
        center={[coords.lat, coords.lng]} 
        zoom={15} 
        scrollWheelZoom={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="grayscale invert brightness-75 contrast-125" // Dark theme for gamer vibe
        />
        <Marker position={[coords.lat, coords.lng]} icon={driverIcon}>
          <Popup>
            <div className="text-[10px] font-black uppercase text-zinc-900">{label}</div>
          </Popup>
        </Marker>
        <ChangeView center={[coords.lat, coords.lng]} zoom={15} />
      </MapContainer>
      <div className="absolute top-4 right-4 z-10">
        <div className="bg-black/80 backdrop-blur-md border border-gamer-accent/30 px-3 py-1.5 rounded-lg flex items-center gap-2">
          <div className="w-2 h-2 bg-gamer-accent rounded-full animate-ping" />
          <span className="text-[9px] font-black text-gamer-accent uppercase tracking-widest">LIVE GPS FEED</span>
        </div>
      </div>
    </div>
  );
}

function AdminPanel({ 
  products, 
  orders, 
  publications,
  onNavigate,
  onLogin,
  onLogout
}: { 
  products: Product[], 
  orders: Order[], 
  publications: Publication[],
  onNavigate: (page: any) => void,
  onLogin: () => void,
  onLogout: () => void
}) {
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'stats' | 'pubs'>('orders');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<Order['status'] | 'all'>('all');
  const [currentPageProducts, setCurrentPageProducts] = useState(1);
  const [currentPageOrders, setCurrentPageOrders] = useState(1);
  const [currentPagePubs, setCurrentPagePubs] = useState(1);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  useEffect(() => {
    let watchId: number;
    if (trackingOrderId) {
      if ('geolocation' in navigator) {
        watchId = navigator.geolocation.watchPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            try {
              await updateDoc(doc(db, 'orders', trackingOrderId), {
                driverCoords: { lat: latitude, lng: longitude }
              });
            } catch (err) {
              console.error("Error updating location:", err);
            }
          },
          (err) => console.error("Geolocation error:", err),
          { enableHighAccuracy: true }
        );
      }
    }
    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [trackingOrderId]);
  const ITEMS_PER_PAGE = 6;
  const ORDERS_PER_PAGE = 5;
  const PUBS_PER_PAGE = 10;
  
  const [isUpdating, setIsUpdating] = useState(false);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  
  // Check if Firebase Auth email matches the hardcoded admin email
  const isFirebaseAuthAdmin = auth.currentUser?.email === 'wydex83@gmail.com';
  const isGuestAdmin = !auth.currentUser;
  
  const [pendingUpdate, setPendingUpdate] = useState<{order: Order, status: Order['status']} | null>(null);
  
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [isAddingPub, setIsAddingPub] = useState(false);
  const [editingPubId, setEditingPubId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  const [newProduct, setNewProduct] = useState<Partial<Product>>({
    name: '',
    category: 'teclado',
    price: 0,
    stock: 0,
    description: '',
    image: '',
  });

  const [newPub, setNewPub] = useState<Partial<Publication>>({
    title: '',
    content: '',
    type: 'news',
    active: true,
    image: '',
    price: 0
  });

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (!newProduct.name || !newProduct.price || !newProduct.image) return;
      setIsUpdating(true);
      
      const productData = {
        ...newProduct,
        price: Number(newProduct.price) || 0,
        stock: Number(newProduct.stock) || 0,
        updatedAt: Date.now()
      };

      if (editingProductId) {
        await updateDoc(doc(db, 'products', editingProductId), productData);
        setNotification({ message: 'Produto atualizado com sucesso!', type: 'success' });
      } else {
        await addDoc(collection(db, 'products'), {
          ...productData,
          createdAt: Date.now()
        });
        setNotification({ message: 'Produto publicado com sucesso!', type: 'success' });
      }
      
      setIsAddingProduct(false);
      setEditingProductId(null);
      setNewProduct({ name: '', category: 'teclado', price: 0, stock: 0, description: '', image: '' });
      
      // Remove auto-lock for better admin UX
      /*
      if (!editingProductId) {
        setTimeout(() => {
          onLogout();
        }, 1500);
      }
      */
    } catch (err) {
      console.error("Save Product Error:", err);
      handleFirestoreError(err, OperationType.WRITE, 'products');
      setNotification({ message: 'Falha ao salvar produto. Verifique suas permissões.', type: 'error' });
    } finally {
      setIsUpdating(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleSavePub = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (!newPub.title || !newPub.content) return;
      setIsUpdating(true);
      
      const pubData = {
        ...newPub,
        price: Number(newPub.price) || 0,
        updatedAt: Date.now()
      };

      if (editingPubId) {
        await updateDoc(doc(db, 'publications', editingPubId), pubData);
        setNotification({ message: 'Publicação atualizada!', type: 'success' });
      } else {
        await addDoc(collection(db, 'publications'), {
          ...pubData,
          createdAt: Date.now()
        });
        setNotification({ message: 'Publicação enviada para a loja!', type: 'success' });
      }
      
      setIsAddingPub(false);
      setEditingPubId(null);
      setNewPub({ title: '', content: '', type: 'news', active: true, image: '', price: 0 });
      
      // Remove auto-lock for better admin UX
      /*
      if (!editingPubId) {
        setTimeout(() => {
          onLogout();
        }, 1500);
      }
      */
    } catch (err) {
      console.error("Save Pub Error:", err);
      handleFirestoreError(err, OperationType.WRITE, 'publications');
      setNotification({ message: 'Erro ao publicar broadcast. Verifique suas permissões.', type: 'error' });
    } finally {
      setIsUpdating(false);
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const openEditProduct = (product: Product) => {
    setNewProduct({
      name: product.name,
      category: product.category,
      price: product.price,
      stock: product.stock,
      description: product.description,
      image: product.image
    });
    setEditingProductId(product.id);
    setIsAddingProduct(true);
  };

  const openEditPub = (pub: Publication) => {
    setNewPub({
      title: pub.title,
      content: pub.content,
      type: pub.type,
      active: pub.active,
      image: pub.image,
      price: pub.price
    });
    setEditingPubId(pub.id);
    setIsAddingPub(true);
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

  const handlePubImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        alert("Imagem muito pesada! Tente uma de até 1MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPub(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const sendWhatsAppNotification = (order: Order, newStatus: Order['status']) => {
    const statusMap: Record<string, string> = {
      'pending': '⏳ Pendente',
      'confirmado': '✅ Confirmado',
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
    const finalPhone = cleanPhone.startsWith('244') ? cleanPhone : `244${cleanPhone}`;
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

  const adminFilteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.id.toLowerCase().includes(orderSearch.toLowerCase()) ||
      order.phone.includes(orderSearch);
    const matchesStatus = orderStatusFilter === 'all' || order.status === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex gap-1 bg-zinc-900/50 p-1 rounded-lg border border-zinc-800 w-fit">
          {[
            { id: 'orders', label: 'HISTÓRICO', count: adminFilteredOrders.length },
            { id: 'products', label: 'CATÁLOGO', count: products.length },
            { id: 'pubs', label: 'PUBLICAR', count: publications.length },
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

        <div className="flex items-center gap-4">
          <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg px-3 py-1.5 flex items-center gap-3">
             <div className="text-right">
                <p className="text-[8px] font-black text-zinc-500 uppercase tracking-tighter">Firebase Auth</p>
                <div className="flex items-center gap-1.5 justify-end">
                  <div className={`w-1 h-1 rounded-full ${isFirebaseAuthAdmin ? 'bg-green-500' : 'bg-gamer-red animate-pulse'}`} />
                  <p className={`text-[9px] font-black uppercase ${isFirebaseAuthAdmin ? 'text-green-500' : 'text-gamer-red'}`}>
                    {isFirebaseAuthAdmin ? 'SINC_OK' : 'OFFLINE'}
                  </p>
                </div>
             </div>
             {!isFirebaseAuthAdmin && (
               <button 
                onClick={onLogin}
                className="bg-white text-black px-3 py-1 rounded text-[8px] font-black uppercase tracking-widest hover:bg-white/90 active:scale-95 transition-all"
               >
                Conectar
               </button>
             )}
          </div>
          
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 bg-zinc-900/50 border border-zinc-800 rounded-lg px-4 py-2 text-[10px] font-black uppercase tracking-widest text-gamer-red hover:bg-gamer-red hover:text-white transition-all"
          >
            <LogOut className="w-3 h-3" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {(!isFirebaseAuthAdmin || isGuestAdmin) && (
        <div className="p-4 bg-gamer-red/10 border border-gamer-red/30 rounded-xl flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-gamer-red/20 flex items-center justify-center border border-gamer-red/30">
            <AlertTriangle className="w-5 h-5 text-gamer-red" />
          </div>
          <div className="flex-1">
            <h4 className="text-[10px] font-black text-gamer-red uppercase tracking-widest">ALERTA DE AUTENTICAÇÃO FIRESTORE</h4>
            <p className="text-[9px] text-zinc-400 font-bold leading-relaxed">
              Você acessou via PIN, mas não está autenticado no Firebase com <span className="text-white">wydex83@gmail.com</span>. 
              As gravações no banco de dados falharão. Por favor, faça login com Google no seu perfil.
            </p>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {activeTab === 'orders' && (
          <motion.div
            key="orders"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-4"
          >
            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4 p-4 bg-zinc-900/30 border border-zinc-800 rounded-xl">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input 
                  type="text" 
                  placeholder="Buscar por cliente ou ID..."
                  value={orderSearch}
                  onChange={(e) => {
                    setOrderSearch(e.target.value);
                    setCurrentPageOrders(1);
                  }}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-xs text-white outline-none focus:border-gamer-accent transition-all"
                />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 md:pb-0">
                {['all', 'pending', 'confirmado', 'shipped', 'delivered', 'cancelled'].map(s => (
                  <button 
                    key={s}
                    onClick={() => {
                      setOrderStatusFilter(s as any);
                      setCurrentPageOrders(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
                      orderStatusFilter === s 
                        ? 'bg-gamer-accent text-black border-transparent' 
                        : 'bg-zinc-900 text-zinc-500 border border-zinc-800 hover:text-zinc-300'
                    }`}
                  >
                    {s === 'all' ? 'TODOS' : s.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {adminFilteredOrders
                .slice((currentPageOrders - 1) * ORDERS_PER_PAGE, currentPageOrders * ORDERS_PER_PAGE)
                .map(order => (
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
                        order.status === 'confirmado' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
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
                      <p className="text-[9px] text-zinc-600 uppercase tracking-widest font-black">VALOR_TOTAL</p>
                      <p className="text-xs font-mono font-bold text-gamer-accent">{(order.total || 0).toLocaleString('pt-AO')} Kz</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {['confirmado', 'shipped', 'delivered', 'cancelled'].map(s => (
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
                    {order.status === 'shipped' && (
                      <button 
                        onClick={() => setTrackingOrderId(trackingOrderId === order.id ? null : order.id)}
                        className={`flex items-center gap-2 text-[9px] font-black px-3 py-1.5 rounded transition-all tracking-tighter uppercase border ${
                          trackingOrderId === order.id 
                          ? 'bg-gamer-red/20 text-gamer-red border-gamer-red/40 animate-pulse' 
                          : 'bg-gamer-accent/10 text-gamer-accent border-gamer-accent/40 hover:bg-gamer-accent/20'
                        }`}
                      >
                        <Navigation className={`w-3 h-3 ${trackingOrderId === order.id ? 'animate-bounce' : ''}`} />
                        {trackingOrderId === order.id ? 'PARAR RASTREIO' : 'INICIAR GPS'}
                      </button>
                    )}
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
                        <span className="font-mono text-zinc-500">{(item.price || 0).toLocaleString('pt-AO')} Kz</span>
                      </li>
                    ))}
                  </ul>
                  <button 
                    onClick={() => setSelectedOrder(order)}
                    className="mt-2 w-full py-2 bg-zinc-800 text-[10px] font-black uppercase tracking-[0.2em] rounded border border-zinc-700 hover:bg-zinc-700 hover:text-gamer-accent hover:border-gamer-accent/50 transition-all"
                  >
                    Abrir Auditoria Completa
                  </button>
                  <div className="mt-auto pt-2 border-t border-zinc-800 flex justify-between items-center">
                    <span className="text-[10px] font-black text-zinc-500 uppercase">Método</span>
                    <span className="text-[10px] font-black text-zinc-300 uppercase italic">[{order.paymentMethod}]</span>
                  </div>
                </div>
              </div>
              ))}
            </div>
            {adminFilteredOrders.length > ORDERS_PER_PAGE && (
              <div className="flex items-center justify-center gap-4 pt-4">
                <button 
                  onClick={() => setCurrentPageOrders(p => Math.max(1, p - 1))}
                  disabled={currentPageOrders === 1}
                  className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.ceil(adminFilteredOrders.length / ORDERS_PER_PAGE) }).map((_, i) => (
                    <button 
                      key={i}
                      onClick={() => setCurrentPageOrders(i + 1)}
                      className={`w-7 h-7 rounded text-[9px] font-black transition-all ${
                        currentPageOrders === i + 1 
                          ? 'bg-gamer-accent text-black' 
                          : 'bg-zinc-800 text-zinc-500 border border-zinc-700 hover:text-white'
                      }`}
                    >
                      {i + 1}
                    </button>
                  )).slice(Math.max(0, currentPageOrders - 3), Math.min(Math.ceil(adminFilteredOrders.length / ORDERS_PER_PAGE), currentPageOrders + 2))}
                </div>
                <button 
                  onClick={() => setCurrentPageOrders(p => Math.min(Math.ceil(adminFilteredOrders.length / ORDERS_PER_PAGE), p + 1))}
                  disabled={currentPageOrders === Math.ceil(adminFilteredOrders.length / ORDERS_PER_PAGE)}
                  className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
            {adminFilteredOrders.length === 0 && (
              <div className="py-20 text-center border border-dashed border-zinc-800 rounded-xl">
                 <LayoutDashboard className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                 <p className="text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em]">Nenhum pedido encontrado para esta busca/filtro.</p>
              </div>
            )}
          </motion.div>
        )}

        {/* Order Details Modal */}
        {selectedOrder && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[300] flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-zinc-950 border border-zinc-800 w-full max-w-2xl rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)]"
            >
              <div className="p-6 border-b border-zinc-900 bg-zinc-900/30 flex justify-between items-center">
                <div className="flex gap-4 items-center">
                   <div className="p-2 bg-gamer-accent text-black rounded-lg">
                      <ShoppingCart className="w-5 h-5" />
                   </div>
                   <div>
                      <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest">DETALHES_PEDIDO</p>
                      <div className="flex items-center gap-3">
                        <h3 className="font-black text-xl uppercase tracking-tighter text-white">#{selectedOrder.id.slice(-12).toUpperCase()}</h3>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                          selectedOrder.status === 'delivered' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                          selectedOrder.status === 'confirmado' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                          selectedOrder.status === 'pending' ? 'bg-gamer-accent/10 text-gamer-accent border border-gamer-accent/20 animate-pulse' :
                          'bg-zinc-800 text-zinc-400 border border-zinc-700'
                        }`}>
                          {selectedOrder.status}
                        </span>
                      </div>
                   </div>
                </div>
                <button onClick={() => setSelectedOrder(null)} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-px bg-zinc-900">
                <div className="bg-zinc-950 p-6 space-y-6">
                   <section className="space-y-3">
                      <h4 className="text-[10px] font-black text-gamer-accent uppercase tracking-widest flex items-center gap-2">
                        <User className="w-3 h-3" /> CLIENTE
                      </h4>
                      <div className="space-y-2">
                        <div>
                          <p className="text-sm font-bold text-zinc-100">{selectedOrder.customerName}</p>
                          <p className="text-xs text-zinc-400 font-mono">{selectedOrder.email}</p>
                          <p className="text-xs text-zinc-400 font-mono">{selectedOrder.phone}</p>
                        </div>
                      </div>
                   </section>

                   <section className="space-y-3">
                      <h4 className="text-[10px] font-black text-gamer-accent uppercase tracking-widest flex items-center gap-2">
                        <MapPin className="w-3 h-3" /> MODALIDADE & ENDEREÇO
                      </h4>
                      <div className="text-xs text-zinc-400 space-y-1">
                        <p><span className="text-zinc-600 uppercase font-black mr-2">TIPO:</span> {selectedOrder.deliveryType === 'pickup' ? '🏢 Levantamento na Loja' : '🛵 Entrega ao Domicílio'}</p>
                        <p><span className="text-zinc-600 uppercase font-black mr-2">BAIRRO:</span> {selectedOrder.location.neighborhood || 'N/A'}</p>
                        <p><span className="text-zinc-600 uppercase font-black mr-2">CIDADE:</span> {selectedOrder.location.city || 'Luanda'}</p>
                        <p><span className="text-zinc-600 uppercase font-black mr-2">AGENDAMENTO:</span> {selectedOrder.deliveryDate} [{selectedOrder.deliverySlot}]</p>
                        {selectedOrder.notes && (
                          <p><span className="text-zinc-600 uppercase font-black mr-2">OBSERVAÇÃO:</span> {selectedOrder.notes}</p>
                        )}
                      </div>
                   </section>

                   {selectedOrder.paymentProof && (
                     <section className="space-y-2 pt-2 border-t border-zinc-900">
                       <h4 className="text-[10px] font-black text-green-400 uppercase tracking-widest flex items-center gap-2">
                         <CheckCircle2 className="w-3 h-3 text-green-400" /> COMPROVATIVO DE PAGAMENTO
                       </h4>
                       <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900/80 p-2 group relative">
                         <img 
                           src={selectedOrder.paymentProof} 
                           alt="Comprovativo" 
                           className="w-full h-32 object-contain rounded cursor-pointer hover:scale-105 transition-transform" 
                           onClick={() => window.open(selectedOrder.paymentProof, '_blank')}
                         />
                         <p className="text-[8px] font-bold text-center text-zinc-500 mt-1 uppercase">Clique para abrir imagem original</p>
                       </div>
                     </section>
                   )}

                   <section className="space-y-3 pt-4 border-t border-zinc-900">
                      <h4 className="text-[10px] font-black text-gamer-accent uppercase tracking-widest flex items-center gap-2">
                        <History className="w-3 h-3" /> LOGS_SISTEMA
                      </h4>
                      <div className="space-y-2">
                         <div className="flex justify-between text-[10px]">
                            <span className="text-zinc-500 uppercase">Criação:</span>
                            <span className="font-mono text-zinc-400">{new Date(selectedOrder.createdAt).toLocaleString()}</span>
                         </div>
                         {selectedOrder.updatedAt && (
                           <div className="flex justify-between text-[10px]">
                              <span className="text-zinc-500 uppercase">Última Mod:</span>
                              <span className="font-mono text-zinc-400">{new Date(selectedOrder.updatedAt).toLocaleString()}</span>
                           </div>
                         )}
                      </div>
                   </section>
                </div>

                <div className="bg-zinc-950 p-6 flex flex-col">
                   <h4 className="text-[10px] font-black text-gamer-accent uppercase tracking-widest flex items-center gap-2 mb-4">
                     <Package className="w-3 h-3" /> MANIFESTO_HARDWARE
                   </h4>
                   <div className="flex-1 space-y-3 overflow-y-auto max-h-64 pr-2 high-density-scrollbar">
                      {selectedOrder.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between p-3 bg-zinc-900/50 rounded-lg border border-zinc-800">
                           <div>
                              <p className="text-[11px] font-bold text-zinc-200">{item.name}</p>
                              <p className="text-[10px] text-zinc-500">{item.quantity} un @ {(item.price || 0).toLocaleString('pt-AO')} Kz</p>
                           </div>
                           <p className="text-xs font-mono font-bold text-zinc-100">{((item.price || 0) * (item.quantity || 0)).toLocaleString('pt-AO')} Kz</p>
                        </div>
                      ))}
                   </div>
                   <div className="mt-6 pt-6 border-t border-zinc-900">
                      <div className="flex justify-between items-center mb-4">
                         <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">TOTAL_FINAL</span>
                         <span className="text-2xl font-black text-gamer-accent tracking-tighter uppercase">{(selectedOrder.total || 0).toLocaleString('pt-AO')} Kz</span>
                      </div>
                      <button 
                         onClick={() => {
                            sendWhatsAppNotification(selectedOrder, selectedOrder.status);
                         }}
                         className="w-full py-3 bg-[#25D366]/10 text-[#25D366] rounded-xl border border-[#25D366]/20 text-[10px] font-black uppercase tracking-widest hover:bg-[#25D366]/20 transition-all flex items-center justify-center gap-2"
                      >
                         <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                         WhatsApp do Cliente
                      </button>
                   </div>
                </div>
              </div>
            </motion.div>
          </div>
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
                    <p className="text-[10px] font-mono text-gamer-accent">{p.price.toLocaleString('pt-AO')} Kz</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${p.stock > 0 ? 'bg-green-500/10 text-green-500' : 'bg-gamer-red/10 text-gamer-red'}`}>
                        {p.stock} UN
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => openEditProduct(p)}
                      className="p-2 text-zinc-500 hover:text-gamer-accent transition-colors"
                    >
                      <History className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={async () => {
                        if (confirm('Remover este item permanentemente?')) {
                          try {
                            await deleteDoc(doc(db, 'products', p.id!));
                          } catch (err) {
                            handleFirestoreError(err, OperationType.DELETE, `products/${p.id}`);
                          }
                        }
                      }}
                      className="p-2 text-zinc-700 hover:text-gamer-red transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {products.length > ITEMS_PER_PAGE && (
              <div className="flex justify-center items-center gap-3 pt-6 border-t border-zinc-900 mt-6">
                <button 
                  onClick={() => setCurrentPageProducts(p => Math.max(1, p - 1))}
                  disabled={currentPageProducts === 1}
                  className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.ceil(products.length / ITEMS_PER_PAGE) }).map((_, i) => (
                    <button 
                      key={i}
                      onClick={() => setCurrentPageProducts(i + 1)}
                      className={`w-8 h-8 rounded text-[10px] font-black transition-all ${
                        currentPageProducts === i + 1 
                          ? 'bg-gamer-accent text-black shadow-lg shadow-gamer-accent/20' 
                          : 'bg-zinc-800 text-zinc-500 border border-zinc-700 hover:text-white'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button 
                  onClick={() => setCurrentPageProducts(p => Math.min(Math.ceil(products.length / ITEMS_PER_PAGE), p + 1))}
                  disabled={currentPageProducts === Math.ceil(products.length / ITEMS_PER_PAGE)}
                  className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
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
                    <h3 className="font-black text-lg uppercase tracking-tighter">{editingProductId ? 'Atualizar Ativo' : 'Novo Item no arsenal'}</h3>
                    <button onClick={() => { setIsAddingProduct(false); setEditingProductId(null); }} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
                  </div>
                  <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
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
                          value={Number.isNaN(newProduct.price) ? '' : newProduct.price}
                          onChange={e => {
                            const val = parseFloat(e.target.value);
                            setNewProduct({...newProduct, price: isNaN(val) ? 0 : val});
                          }}
                          placeholder="0.00"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Estoque Físico</label>
                        <input 
                          type="number"
                          required
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                          value={Number.isNaN(newProduct.stock) ? '' : newProduct.stock}
                          onChange={e => {
                            const val = parseInt(e.target.value);
                            setNewProduct({...newProduct, stock: isNaN(val) ? 0 : val});
                          }}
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
                        disabled={isUpdating}
                        className="flex-1 py-3 bg-gamer-accent text-black text-[10px] font-black uppercase rounded-lg hover:scale-[1.02] shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isUpdating ? (
                          <span className="flex items-center justify-center gap-2">
                             <Loader2 className="w-3 h-3 animate-spin" /> PROCESSANDO...
                          </span>
                        ) : (
                          editingProductId ? 'Salvar Alterações' : 'FINALIZAR E PUBLICAR'
                        )}
                      </button>
                    </div>
                  </form>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}
        
        {activeTab === 'pubs' && (
          <motion.div
            key="pubs"
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-black text-zinc-400 uppercase tracking-widest">Comunicados da Arena</h3>
              <button 
                onClick={() => setIsAddingPub(true)}
                className="bg-gamer-accent text-black px-4 py-2 rounded text-[10px] font-black uppercase tracking-widest shadow-lg shadow-gamer-accent/20 hover:scale-105 transition-transform"
              >
                + Nova Publicação
              </button>
            </div>

            <div className="space-y-3">
              {publications.slice((currentPagePubs - 1) * PUBS_PER_PAGE, currentPagePubs * PUBS_PER_PAGE).map(pub => (
                <div key={pub.id} className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-4 flex justify-between items-center group">
                  <div className="flex gap-4 items-center">
                    <div className={`p-2 rounded-lg flex-shrink-0 ${
                      pub.type === 'promo' ? 'bg-gamer-accent/10 text-gamer-accent' :
                      pub.type === 'alert' ? 'bg-gamer-red/10 text-gamer-red' :
                      'bg-zinc-800 text-zinc-500'
                    }`}>
                      {pub.image ? (
                        <img src={pub.image} className="w-8 h-8 object-cover rounded" referrerPolicy="no-referrer" />
                      ) : (
                        pub.type === 'promo' ? <Package className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-100 italic">
                        {pub.title} 
                        {pub.price && pub.price > 0 && (
                          <span className="ml-2 text-gamer-accent text-[10px]">R$ {pub.price.toFixed(2)}</span>
                        )}
                      </h4>
                      <p className="text-[10px] text-zinc-500 italic max-w-sm truncate">{pub.content}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => openEditPub(pub)}
                      className="p-2 text-zinc-500 hover:text-gamer-accent transition-colors"
                    >
                      <History className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={async () => {
                        try {
                          await updateDoc(doc(db, 'publications', pub.id), { 
                            active: !pub.active,
                            updatedAt: Date.now()
                          });
                        } catch (err) {
                          handleFirestoreError(err, OperationType.UPDATE, `publications/${pub.id}`);
                        }
                      }}
                      className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded border transition-all ${
                        pub.active 
                        ? 'bg-green-500/10 border-green-500/30 text-green-500' 
                        : 'bg-zinc-800 border-zinc-700 text-zinc-500'
                      }`}
                    >
                      {pub.active ? 'ESTÁ_NO_AR' : 'OFFLINE'}
                    </button>
                    <button 
                      onClick={async () => {
                        if (confirm('Deletar publicação?')) {
                          try {
                            await deleteDoc(doc(db, 'publications', pub.id));
                          } catch (err) {
                            handleFirestoreError(err, OperationType.DELETE, `publications/${pub.id}`);
                          }
                        }
                      }}
                      className="p-2 text-zinc-700 hover:text-gamer-red transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {publications.length > PUBS_PER_PAGE && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <button 
                  onClick={() => setCurrentPagePubs(p => Math.max(1, p - 1))}
                  disabled={currentPagePubs === 1}
                  className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 transition-all"
                >
                  <ChevronLeft className="w-3 h-3" />
                </button>
                <span className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">
                  Página {currentPagePubs} de {Math.ceil(publications.length / PUBS_PER_PAGE)}
                </span>
                <button 
                  onClick={() => setCurrentPagePubs(p => Math.min(Math.ceil(publications.length / PUBS_PER_PAGE), p + 1))}
                  disabled={currentPagePubs === Math.ceil(publications.length / PUBS_PER_PAGE)}
                  className="p-2 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white disabled:opacity-30 transition-all"
                >
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}

            {isAddingPub && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
                <motion.div 
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-zinc-950 border border-zinc-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
                >
                  <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
                    <h3 className="font-black text-lg uppercase tracking-tighter">{editingPubId ? 'Editar Broadcast' : 'Broadcast Global'}</h3>
                    <button onClick={() => { setIsAddingPub(false); setEditingPubId(null); }} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
                  </div>
                  <form onSubmit={handleSavePub} className="p-6 space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Título do Anúncio</label>
                      <input 
                        required
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                        value={newPub.title}
                        onChange={e => setNewPub({...newPub, title: e.target.value})}
                        placeholder="Ex: GRANDE LIQUIDAÇÃO DE INVERNO"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Tipo de Mensagem</label>
                        <select 
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                          value={newPub.type}
                          onChange={e => setNewPub({...newPub, type: e.target.value as any})}
                        >
                          <option value="news">NOTÍCIA</option>
                          <option value="promo">PROMOÇÃO</option>
                          <option value="alert">ALERTA/AVISO</option>
                        </select>
                      </div>
                      <div className="flex items-end pb-1">
                         <button 
                           type="button"
                           onClick={() => setNewPub({...newPub, active: !newPub.active})}
                           className={`w-full py-2.5 rounded-lg border text-[9px] font-black tracking-widest transition-all ${
                             newPub.active ? 'bg-green-500/10 border-green-500/30 text-green-500' : 'bg-zinc-800 border-zinc-700 text-zinc-500'
                           }`}
                         >
                            {newPub.active ? 'VISIBILIDADE_ATIVA' : 'OCULTO_AO_POSTAR'}
                         </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Upload de Imagem</label>
                        <div className="flex flex-col gap-2">
                          <label className="w-full h-10 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center cursor-pointer hover:border-gamer-accent transition-all">
                            <span className="text-[10px] font-black text-zinc-500 uppercase">Selecionar</span>
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={handlePubImageUpload}
                            />
                          </label>
                          {newPub.image && (
                            <div className="h-10 w-full rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900 flex items-center justify-center">
                              <img src={newPub.image} alt="Preview" className="h-full object-contain" />
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">URL da Imagem</label>
                          <input 
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent"
                            value={newPub.image}
                            onChange={e => setNewPub({...newPub, image: e.target.value})}
                            placeholder="Link da imagem..."
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Preço Sugerido (Opcional)</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 text-[10px] font-black">R$</span>
                            <input 
                              type="number"
                              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 pl-8 text-xs outline-none focus:border-gamer-accent"
                            value={Number.isNaN(newPub.price) ? '' : newPub.price || ''}
                            onChange={e => {
                              const val = parseFloat(e.target.value);
                              setNewPub({...newPub, price: isNaN(val) ? 0 : val});
                            }}
                              placeholder="0.00"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest px-1">Corpo da Mensagem</label>
                      <textarea 
                        required
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-xs outline-none focus:border-gamer-accent min-h-[120px]"
                        value={newPub.content}
                        onChange={e => setNewPub({...newPub, content: e.target.value})}
                        placeholder="Escreva os detalhes da publicação..."
                      />
                    </div>
                    <div className="pt-4 flex gap-3">
                      <button 
                        type="button"
                        onClick={() => setIsAddingPub(false)}
                        className="flex-1 py-3 bg-zinc-800 text-[10px] font-black uppercase rounded-lg hover:bg-zinc-700 transition-colors"
                      >
                        Abortar
                      </button>
                      <button 
                        type="submit"
                        disabled={isUpdating}
                        className="flex-1 py-3 bg-gamer-accent text-black text-[10px] font-black uppercase rounded-lg hover:scale-[1.02] shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isUpdating ? (
                          <span className="flex items-center justify-center gap-2">
                             <Loader2 className="w-3 h-3 animate-spin" /> PROCESSANDO...
                          </span>
                        ) : (
                          editingPubId ? 'Atualizar Publicação' : 'FINALIZAR E PUBLICAR'
                        )}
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
              { label: 'VOLUME_TOTAL_VENDAS', value: `${(orders.reduce((acc, o) => o.status !== 'cancelled' ? acc + (o.total || 0) : acc, 0) || 0).toLocaleString('pt-AO')} Kz`, accent: 'cyan' },
              { label: 'OPERAÇÕES_HOJE', value: orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString()).length, accent: 'green' },
              { label: 'TICKET_MÉDIO_SESSÃO', value: `${(orders.reduce((acc, o) => acc + (o.total || 0), 0) / (orders.length || 1) || 0).toLocaleString('pt-AO')} Kz`, accent: 'zinc' }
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
