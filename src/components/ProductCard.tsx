import React, { useState } from 'react';
import { ShoppingCart, Package, Share2, CheckCircle2, Keyboard, MousePointer2, Gamepad2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Product } from "../types";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart }) => {
  const [copied, setCopied] = useState(false);
  const [added, setAdded] = useState(false);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'teclado': return <Keyboard className="w-3 h-3" />;
      case 'mouse': return <MousePointer2 className="w-3 h-3" />;
      case 'controle': return <Gamepad2 className="w-3 h-3" />;
      default: return null;
    }
  };

  const handleAddToCart = () => {
    onAddToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleShare = async () => {
    const shareData = {
      title: product.name,
      text: `Olha só esse hardware na Arena Gamer: ${product.name} - ${product.price.toLocaleString('pt-AO')} Kz`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        console.error('Error sharing', err);
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('Error copying', err);
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -5 }}
      className="group relative bg-[#0c0c0e] border border-zinc-800/80 rounded-2xl overflow-hidden transition-all duration-500 flex flex-col h-[420px] shadow-2xl hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
    >
      {/* Tech Grid Pattern Background */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
           style={{ backgroundImage: `radial-gradient(var(--color-gamer-accent) 0.5px, transparent 0.5px)`, backgroundSize: '16px 16px' }} />
      
      {/* Image Container */}
      <div className="relative h-56 overflow-hidden bg-zinc-950/50">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0c0c0e] z-10" />
        
        <motion.img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover transition-all duration-700 filter grayscale group-hover:grayscale-0 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />

        {/* Floating Badges */}
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
          <div className="bg-zinc-950/80 backdrop-blur-md border border-white/10 text-white text-[8px] font-black px-2 py-1 rounded-sm tracking-widest uppercase flex items-center gap-1.5 shadow-xl">
            {getCategoryIcon(product.category)}
            {product.category}
          </div>
          {product.stock <= 3 && product.stock > 0 && (
            <div className="bg-gamer-red text-white text-[8px] font-black px-2 py-1 rounded-sm tracking-widest uppercase animate-pulse">
              Last Units
            </div>
          )}
        </div>

        {/* Share Button Overlay */}
        <motion.button
          initial={{ opacity: 0, x: 20 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={handleShare}
          className="absolute top-4 right-4 z-20 bg-zinc-950/80 p-2 rounded-full text-zinc-400 hover:text-gamer-accent border border-white/5 transition-colors backdrop-blur-md"
        >
          {copied ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <Share2 className="w-4 h-4" />}
        </motion.button>

        {product.stock === 0 && (
          <div className="absolute inset-0 z-30 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
            <div className="border border-zinc-700 bg-black/40 px-6 py-2 rotate-[-5deg]">
              <span className="text-zinc-500 font-black uppercase tracking-[0.3em] text-[10px]">Sold Out</span>
            </div>
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="relative p-6 flex-1 flex flex-col z-20">
        <div className="mb-4">
          <h4 className="font-black text-lg tracking-tighter text-white group-hover:text-gamer-accent transition-colors duration-300 leading-tight">
            {product.name}
          </h4>
          <div className="w-8 h-1 bg-gamer-accent/30 mt-2 group-hover:w-full transition-all duration-500" />
        </div>
        
        <p className="text-zinc-500 text-[11px] font-medium leading-relaxed mb-6 line-clamp-3 group-hover:text-zinc-300 transition-colors">
          {product.description}
        </p>

        {/* Technical Specs Mockup */}
        <div className="grid grid-cols-2 gap-2 mb-6 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
          <div className="flex flex-col">
            <span className="text-[7px] font-black text-zinc-600 uppercase tracking-widest">Performance</span>
            <div className="flex gap-0.5 mt-1">
              {[1, 2, 3, 4, 5].map(i => <div key={i} className={`h-1 flex-1 ${i <= 4 ? 'bg-gamer-accent/40' : 'bg-zinc-800'}`} />)}
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-[7px] font-black text-zinc-600 uppercase tracking-widest">Durability</span>
            <div className="flex gap-0.5 mt-1">
              {[1, 2, 3, 4, 5].map(i => <div key={i} className={`h-1 flex-1 ${i <= 5 ? 'bg-gamer-accent/40' : 'bg-zinc-800'}`} />)}
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-auto flex items-end justify-between">
          <div className="flex flex-col">
            <span className="text-[8px] font-black text-zinc-600 uppercase tracking-[0.2em] mb-1">Unit Price</span>
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-mono font-black text-gamer-accent tracking-tighter drop-shadow-[0_0_10px_rgba(34,211,238,0.3)]">
                {product.price.toLocaleString('pt-AO')}
              </span>
              <span className="text-[10px] font-black text-gamer-accent/70 uppercase">Kz</span>
            </div>
          </div>
          
          <button
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            className={`relative group/btn px-6 py-2.5 rounded-lg overflow-hidden transition-all duration-300 ${
              product.stock > 0 
                ? (added ? 'bg-green-500' : 'bg-white hover:bg-gamer-accent') 
                : 'bg-zinc-900 border border-zinc-800 cursor-not-allowed'
            }`}
          >
            <div className="relative z-10 flex items-center gap-2">
              {added ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                  <span className="text-white text-[9px] font-black uppercase tracking-widest">Added</span>
                </>
              ) : (
                <>
                  <ShoppingCart className={`w-3.5 h-3.5 ${product.stock > 0 ? 'text-black' : 'text-zinc-600'}`} />
                  <span className={`text-[9px] font-black uppercase tracking-widest ${product.stock > 0 ? 'text-black' : 'text-zinc-600'}`}>
                    {product.stock > 0 ? 'Buy Now' : 'Out'}
                  </span>
                </>
              )}
            </div>
          </button>
        </div>
      </div>

      {/* Decorative Corner */}
      <div className="absolute bottom-0 right-0 w-8 h-8 opacity-[0.05] group-hover:opacity-[0.2] transition-opacity"
           style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)', background: 'var(--color-gamer-accent)' }} />
    </motion.div>
  );
};

export default ProductCard;
