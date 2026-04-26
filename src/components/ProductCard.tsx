import React from 'react';
import { ShoppingCart, Package } from "lucide-react";
import { motion } from "motion/react";
import { Product } from "../types";

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group relative bg-zinc-900/40 border border-zinc-800 rounded-xl overflow-hidden hover:border-gamer-accent/50 transition-all duration-300 flex flex-col"
    >
      <div className="h-48 overflow-hidden bg-zinc-800/50 flex items-center justify-center relative">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-80 group-hover:opacity-100"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-2 left-2 bg-gamer-accent text-black text-[9px] font-black px-2 py-0.5 rounded shadow-lg">
          {product.category.toUpperCase()}
        </div>
        {product.stock <= 3 && product.stock > 0 && (
          <div className="absolute top-2 right-2 bg-gamer-red text-white text-[9px] font-black px-2 py-0.5 rounded animate-pulse">
            LOW STOCK
          </div>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
            <span className="text-zinc-500 font-black uppercase tracking-widest text-xs border border-zinc-800 px-3 py-1">Esgotado</span>
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h4 className="font-bold text-zinc-100 group-hover:text-gamer-accent transition-colors mb-1">
          {product.name}
        </h4>
        
        <p className="text-zinc-500 text-[11px] line-clamp-1 mb-4 flex-1">
          {product.description}
        </p>

        <div className="mt-auto flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-lg font-mono font-bold text-gamer-accent tracking-tighter">
              R$ {product.price.toFixed(2)}
            </span>
          </div>
          
          <button
            onClick={() => onAddToCart(product)}
            disabled={product.stock === 0}
            className={`px-4 py-1.5 rounded text-[10px] font-black uppercase tracking-tighter transition-all ${
              product.stock > 0 
                ? 'bg-zinc-100 text-black hover:bg-gamer-accent hover:scale-105 active:scale-95' 
                : 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
            }`}
          >
            ADICIONAR
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default ProductCard;
