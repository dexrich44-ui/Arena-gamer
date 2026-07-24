import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ThumbsUp, 
  MessageSquare, 
  Share2, 
  Download, 
  ShoppingCart, 
  CheckCircle2, 
  Send, 
  Trash2, 
  Keyboard, 
  MousePointer2, 
  Gamepad2, 
  Tag, 
  Copy, 
  ExternalLink,
  ShieldCheck,
  X
} from 'lucide-react';
import { Product, UserProfile, CommentItem } from '../types';
import { collection, query, where, onSnapshot, addDoc, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface FacebookProductPostProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  user: UserProfile | null;
  isAdmin: boolean;
  onDeleteProduct?: (productId: string) => void;
}

export const FacebookProductPost: React.FC<FacebookProductPostProps> = ({
  product,
  onAddToCart,
  user,
  isAdmin,
  onDeleteProduct,
}) => {
  const [likesCount, setLikesCount] = useState<number>(0);
  const [hasLiked, setHasLiked] = useState<boolean>(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [showComments, setShowComments] = useState<boolean>(false);
  const [newCommentText, setNewCommentText] = useState<string>('');
  const [newCommentName, setNewCommentName] = useState<string>('');
  const [isPostingComment, setIsPostingComment] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [addedToCart, setAddedToCart] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // User ID fallback for anonymous likes
  const userId = user?.uid || `guest_${window.location.hostname}`;

  // Listen to comments real-time
  useEffect(() => {
    if (!product?.id) return;
    const q = query(
      collection(db, 'comments'),
      where('targetId', '==', product.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: CommentItem[] = [];
      snapshot.forEach((docSnap) => {
        fetched.push({ id: docSnap.id, ...docSnap.data() } as CommentItem);
      });
      // Sort newest first
      fetched.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setComments(fetched);
    }, (err) => {
      console.warn('Comments listener warning:', err);
    });

    return () => unsubscribe();
  }, [product.id]);

  // Listen to likes real-time
  useEffect(() => {
    if (!product?.id) return;
    const q = query(
      collection(db, 'likes'),
      where('targetId', '==', product.id)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLikesCount(snapshot.size);
      let userLiked = false;
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.userId === userId) {
          userLiked = true;
        }
      });
      setHasLiked(userLiked);
    }, (err) => {
      console.warn('Likes listener warning:', err);
    });

    return () => unsubscribe();
  }, [product.id, userId]);

  // Handle Like Toggle
  const handleToggleLike = async () => {
    const likeDocId = `${product.id}_${userId.replace(/[^a-zA-Z0-9]/g, '_')}`;
    const likeRef = doc(db, 'likes', likeDocId);

    try {
      if (hasLiked) {
        setHasLiked(false);
        setLikesCount(prev => Math.max(0, prev - 1));
        await deleteDoc(likeRef);
      } else {
        setHasLiked(true);
        setLikesCount(prev => prev + 1);
        await setDoc(likeRef, {
          targetId: product.id,
          userId,
          createdAt: Date.now()
        });
      }
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  };

  // Handle Add Comment
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    const authorName = newCommentName.trim() || user?.email?.split('@')[0] || 'Cliente Gamer';
    setIsPostingComment(true);

    try {
      await addDoc(collection(db, 'comments'), {
        targetId: product.id,
        userName: authorName,
        userAvatar: user?.avatar || '',
        text: newCommentText.trim(),
        createdAt: Date.now()
      });

      setNewCommentText('');
    } catch (err) {
      console.error('Error posting comment:', err);
      alert('Erro ao publicar comentário.');
    } finally {
      setIsPostingComment(false);
    }
  };

  // Download Image Handler
  const handleDownloadImage = async () => {
    setIsDownloading(true);
    try {
      if (product.image.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = product.image;
        link.download = `ArenaGamer_${product.name.replace(/\s+/g, '_')}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const response = await fetch(product.image, { mode: 'cors' });
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `ArenaGamer_${product.name.replace(/\s+/g, '_')}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.warn('Fallback download via new tab:', err);
      window.open(product.image, '_blank');
    } finally {
      setTimeout(() => setIsDownloading(false), 800);
    }
  };

  // Share Handler
  const handleShare = async () => {
    const text = `🎮 *${product.name}* - Arena Gamer Angola\n\n` +
                 `💰 Preço: *${product.price.toLocaleString('pt-AO')} Kz*\n` +
                 `📝 ${product.description}\n\n` +
                 `📲 Peça já no WhatsApp ou site!`;
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text,
          url
        });
      } catch (err) {
        setShowShareModal(true);
      }
    } else {
      setShowShareModal(true);
    }
  };

  const copyShareLink = async () => {
    const text = `🎮 ${product.name} - ${product.price.toLocaleString('pt-AO')} Kz na Arena Gamer Angola: ${window.location.href}`;
    await navigator.clipboard.writeText(text);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'teclado': return <Keyboard className="w-3.5 h-3.5" />;
      case 'mouse': return <MousePointer2 className="w-3.5 h-3.5" />;
      case 'controle': return <Gamepad2 className="w-3.5 h-3.5" />;
      default: return <Tag className="w-3.5 h-3.5" />;
    }
  };

  return (
    <motion.article 
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="bg-[#0e0e12] border border-zinc-800/90 rounded-2xl overflow-hidden shadow-2xl mb-8 flex flex-col transition-all hover:border-zinc-700/80"
    >
      {/* 1. FACEBOOK POST HEADER */}
      <div className="p-4 sm:p-5 flex items-center justify-between border-b border-zinc-900 bg-zinc-950/40">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-cyan-500 via-gamer-accent to-blue-600 p-0.5 shadow-lg shrink-0">
            <div className="w-full h-full rounded-full bg-zinc-950 flex items-center justify-center font-black text-gamer-accent text-xs">
              AG
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="text-sm font-black text-white tracking-tight">Arena Gamer Angola</h3>
              <ShieldCheck className="w-4 h-4 text-cyan-400 fill-cyan-400/20" />
              <span className="text-[9px] font-black bg-gamer-accent/10 text-gamer-accent px-2 py-0.5 rounded uppercase border border-gamer-accent/20">
                Anúncio Oficial
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-medium mt-0.5">
              Publicado pela Administração • Luanda, Angola 🇦🇴
            </p>
          </div>
        </div>

        {/* Category & Admin Controls */}
        <div className="flex items-center gap-2">
          <span className="hidden sm:flex items-center gap-1 text-[10px] font-black text-zinc-400 bg-zinc-900 px-2.5 py-1 rounded-lg border border-zinc-800 uppercase">
            {getCategoryIcon(product.category)}
            {product.category}
          </span>

          {isAdmin && onDeleteProduct && (
            <button
              onClick={() => {
                if (confirm(`Tem certeza que deseja apagar a publicação de "${product.name}"?`)) {
                  onDeleteProduct(product.id);
                }
              }}
              className="p-2 text-zinc-500 hover:text-red-400 bg-zinc-900/80 hover:bg-red-500/10 rounded-lg border border-zinc-800 transition-colors"
              title="Apagar Publicação (Admin)"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. POST CONTENT & TITLE */}
      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg sm:text-xl font-black text-white tracking-tight leading-snug">
            {product.name}
          </h2>
          <span className="text-xs font-black text-green-400 bg-green-500/10 border border-green-500/20 px-2.5 py-1 rounded-lg uppercase whitespace-nowrap">
            {product.stock > 0 ? `${product.stock} em estoque` : 'Esgotado'}
          </span>
        </div>

        <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed whitespace-pre-line font-normal">
          {product.description}
        </p>
      </div>

      {/* 3. PRODUCT IMAGE WITH MARKETPLACE PRICE BADGE */}
      <div className="relative w-full bg-zinc-950 overflow-hidden border-y border-zinc-900 group">
        <img
          src={product.image}
          alt={product.name}
          className="w-full max-h-[500px] object-contain mx-auto transition-transform duration-700 group-hover:scale-102"
          referrerPolicy="no-referrer"
        />

        {/* Facebook Marketplace Price Badge */}
        <div className="absolute bottom-4 left-4 z-20 bg-black/85 backdrop-blur-md border border-cyan-500/30 px-4 py-2 rounded-2xl shadow-2xl flex items-center gap-2">
          <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Preço:</span>
          <span className="text-xl sm:text-2xl font-mono font-black text-gamer-accent tracking-tight drop-shadow-[0_0_12px_rgba(34,211,238,0.4)]">
            {product.price.toLocaleString('pt-AO')}
          </span>
          <span className="text-xs font-black text-gamer-accent uppercase">Kz</span>
        </div>
      </div>

      {/* 4. STATS COUNTER BAR */}
      <div className="px-5 py-2.5 bg-zinc-950/60 border-b border-zinc-900 flex items-center justify-between text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-cyan-500 flex items-center justify-center text-black">
            <ThumbsUp className="w-3 h-3 fill-black" />
          </div>
          <span className="font-semibold">{likesCount} {likesCount === 1 ? 'curtida' : 'curtidas'}</span>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-medium text-zinc-400">
          <button onClick={() => setShowComments(!showComments)} className="hover:underline">
            {comments.length} {comments.length === 1 ? 'comentário' : 'comentários'}
          </button>
          <span>Compartilhado</span>
        </div>
      </div>

      {/* 5. FACEBOOK ACTION BUTTONS (Curtir, Comentar, Compartilhar, Baixar Imagem, Comprar) */}
      <div className="p-2 sm:p-3 bg-[#0a0a0d] grid grid-cols-5 gap-1 text-[10px] sm:text-xs font-bold border-b border-zinc-900">
        {/* ACTION 1: CURTIR */}
        <button
          onClick={handleToggleLike}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl transition-all ${
            hasLiked 
              ? 'text-gamer-accent bg-gamer-accent/10 font-black' 
              : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
          }`}
        >
          <ThumbsUp className={`w-4 h-4 ${hasLiked ? 'fill-gamer-accent' : ''}`} />
          <span>{hasLiked ? 'Curtido' : 'Curtir'}</span>
        </button>

        {/* ACTION 2: COMENTAR */}
        <button
          onClick={() => setShowComments(!showComments)}
          className="flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Comentar</span>
        </button>

        {/* ACTION 3: COMPARTILHAR */}
        <button
          onClick={handleShare}
          className="flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all"
        >
          <Share2 className="w-4 h-4 text-cyan-400" />
          <span>Partilhar</span>
        </button>

        {/* ACTION 4: BAIXAR IMAGEM */}
        <button
          onClick={handleDownloadImage}
          disabled={isDownloading}
          className="flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all"
          title="Baixar imagem original do produto"
        >
          <Download className="w-4 h-4 text-green-400 animate-bounce" />
          <span>{isDownloading ? 'Baixando...' : 'Baixar Img'}</span>
        </button>

        {/* ACTION 5: FAZER COMPRA */}
        <button
          onClick={() => {
            onAddToCart(product);
            setAddedToCart(true);
            setTimeout(() => setAddedToCart(false), 2000);
          }}
          disabled={product.stock === 0}
          className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 rounded-xl font-black uppercase transition-all ${
            product.stock > 0 
              ? (addedToCart ? 'bg-green-500 text-black' : 'bg-gamer-accent hover:bg-cyan-400 text-black shadow-lg')
              : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
          }`}
        >
          {addedToCart ? <CheckCircle2 className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
          <span>{addedToCart ? 'Adicionado' : 'Comprar'}</span>
        </button>
      </div>

      {/* 6. COMMENTS SECTION */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-zinc-950/80 p-4 sm:p-5 border-t border-zinc-900 space-y-4"
          >
            <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400 flex items-center gap-2">
              <MessageSquare className="w-3.5 h-3.5 text-gamer-accent" />
              Comentários ({comments.length})
            </h4>

            {/* Comment Form */}
            <form onSubmit={handlePostComment} className="space-y-2">
              {!user && (
                <input
                  type="text"
                  placeholder="Seu Nome (ex: Carlos Gamer)"
                  value={newCommentName}
                  onChange={(e) => setNewCommentName(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-gamer-accent"
                />
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Escreva um comentário público..."
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-gamer-accent"
                  required
                />
                <button
                  type="submit"
                  disabled={isPostingComment || !newCommentText.trim()}
                  className="bg-gamer-accent text-black font-black px-4 py-2.5 rounded-xl text-xs hover:bg-cyan-400 transition-colors disabled:opacity-50 flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Enviar</span>
                </button>
              </div>
            </form>

            {/* Comments List */}
            <div className="space-y-3 pt-2 max-h-60 overflow-y-auto pr-1">
              {comments.map((c) => (
                <div key={c.id} className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3 flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-zinc-800 font-bold text-[10px] text-zinc-300 flex items-center justify-center shrink-0 uppercase border border-zinc-700">
                    {c.userName ? c.userName[0] : 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-200">{c.userName}</span>
                      <span className="text-[9px] text-zinc-600 font-mono">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString('pt-AO') : ''}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{c.text}</p>
                  </div>
                </div>
              ))}

              {comments.length === 0 && (
                <p className="text-[11px] text-zinc-600 italic text-center py-2">
                  Nenhum comentário ainda. Seja o primeiro a comentar sobre este produto!
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 max-w-sm w-full space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-800">
              <h3 className="text-sm font-black text-white uppercase tracking-wider">Partilhar Produto</h3>
              <button onClick={() => setShowShareModal(false)} className="text-zinc-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              Escolha como deseja partilhar o produto <strong>{product.name}</strong>:
            </p>

            <div className="space-y-2">
              <button
                onClick={() => {
                  const text = `🚀 Olha só esse hardware na Arena Gamer Angola: *${product.name}* por *${product.price.toLocaleString('pt-AO')} Kz*! Acesse no link: ${window.location.href}`;
                  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                }}
                className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Partilhar no WhatsApp
              </button>

              <button
                onClick={copyShareLink}
                className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                {copiedShare ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                {copiedShare ? 'Link Copiado!' : 'Copiar Link Completo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.article>
  );
};

export default FacebookProductPost;
