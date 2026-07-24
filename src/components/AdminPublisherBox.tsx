import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Image, Tag, Plus, CheckCircle2, Lock, Sparkles, Upload, X, ShieldCheck } from 'lucide-react';
import { Category, Product } from '../types';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface AdminPublisherBoxProps {
  isAdmin: boolean;
  onProductCreated?: (product: Product) => void;
  onOpenAdminLogin?: () => void;
}

export const AdminPublisherBox: React.FC<AdminPublisherBoxProps> = ({
  isAdmin,
  onProductCreated,
  onOpenAdminLogin
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<Category>('teclado');
  const [stock, setStock] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('A imagem é muito grande. Escolha uma imagem de até 2MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImagePreview(base64);
        setImageUrl(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      alert('Apenas administradores podem publicar produtos!');
      return;
    }

    if (!name.trim() || !description.trim() || !price || (!imageUrl && !imagePreview)) {
      alert('Por favor, preencha o nome, descrição, preço e forneça uma imagem.');
      return;
    }

    const priceNum = parseFloat(price);
    const stockNum = parseInt(stock, 10) || 5;

    if (isNaN(priceNum) || priceNum <= 0) {
      alert('Por favor, informe um preço válido em Kz.');
      return;
    }

    setIsSubmitting(true);
    try {
      const finalImage = imagePreview || imageUrl;
      const newProductData = {
        name: name.trim(),
        description: description.trim(),
        price: priceNum,
        category,
        image: finalImage,
        stock: stockNum,
        createdAt: Date.now()
      };

      const docRef = await addDoc(collection(db, 'products'), newProductData);
      
      if (onProductCreated) {
        onProductCreated({
          id: docRef.id,
          ...newProductData
        });
      }

      setSuccessMsg(true);
      setTimeout(() => setSuccessMsg(false), 3000);

      // Reset form
      setName('');
      setDescription('');
      setPrice('');
      setImageUrl('');
      setImagePreview(null);
      setIsOpen(false);
    } catch (err) {
      console.error('Erro ao publicar produto:', err);
      alert('Erro ao publicar produto no banco de dados. Verifique a conexão.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0f0f13] border border-zinc-800 rounded-2xl p-4 sm:p-5 mb-8 shadow-2xl relative overflow-hidden">
      {/* Facebook-style Header Bar */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-gamer-accent to-cyan-500 flex items-center justify-center font-black text-black text-xs shadow-lg">
              AG
            </div>
            {isAdmin && (
              <span className="absolute -bottom-1 -right-1 bg-green-500 text-black p-0.5 rounded-full border border-black" title="Admin Autenticado">
                <ShieldCheck className="w-3 h-3" />
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-white tracking-wide">Arena Gamer Angola</span>
              <span className="text-[9px] bg-gamer-accent/10 text-gamer-accent border border-gamer-accent/30 font-bold px-1.5 py-0.5 rounded uppercase">
                Página Oficial
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 font-medium">
              {isAdmin 
                ? 'Painel de Publicação do Administrador' 
                : 'Feed de Destaques & Lançamentos'}
            </p>
          </div>
        </div>

        {isAdmin ? (
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="bg-gamer-accent text-black font-black text-[10px] uppercase tracking-wider px-3 py-2 rounded-xl flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-all shadow-lg"
          >
            {isOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {isOpen ? 'Cancelar' : 'Nova Publicação'}
          </button>
        ) : (
          <button
            onClick={onOpenAdminLogin}
            className="text-[9px] font-black text-zinc-500 hover:text-zinc-300 uppercase tracking-widest flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 transition-colors"
            title="Entrar como Admin para publicar"
          >
            <Lock className="w-3 h-3 text-zinc-500" />
            <span className="hidden sm:inline">Modo Admin</span>
          </button>
        )}
      </div>

      {/* Non-Admin Informational Banner */}
      {!isAdmin && (
        <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-gamer-accent shrink-0" />
            <span>
              Apenas <strong className="text-zinc-200">Administradores</strong> podem publicar novos produtos no feed.
            </span>
          </div>
          <div className="text-[10px] font-bold text-zinc-500 bg-zinc-900 px-2.5 py-1 rounded border border-zinc-800/60 self-start sm:self-auto">
            Usuários: Curtir • Comentar • Compartilhar • Baixar Imagem • Comprar
          </div>
        </div>
      )}

      {/* Admin Quick Prompt Bar when collapsed */}
      {isAdmin && !isOpen && (
        <div 
          onClick={() => setIsOpen(true)}
          className="bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-800 hover:border-gamer-accent/40 transition-all rounded-xl p-3.5 cursor-pointer flex items-center gap-3 group"
        >
          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 group-hover:text-gamer-accent transition-colors">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-zinc-400 group-hover:text-zinc-200">
            O que você deseja publicar para venda na Arena Gamer hoje?
          </span>
        </div>
      )}

      {/* Admin Publication Form Modal / Drawer */}
      <AnimatePresence>
        {isAdmin && isOpen && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="space-y-4 pt-2 overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-1">
                  Nome / Título do Produto *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Teclado Mecânico RGB Pro Switch Blue"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-gamer-accent transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-1">
                    Preço (Kz) *
                  </label>
                  <input
                    type="number"
                    placeholder="85000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-gamer-accent transition-all font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white outline-none focus:border-gamer-accent transition-all"
                  >
                    <option value="teclado">Teclado</option>
                    <option value="mouse">Mouse</option>
                    <option value="controle">Controle</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-1">
                Descrição do Produto *
              </label>
              <textarea
                rows={3}
                placeholder="Escreva os detalhes, especificações técnicas, switch, dpi, garantia e diferenciais..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white outline-none focus:border-gamer-accent transition-all resize-none"
                required
              />
            </div>

            {/* Image Source Selection */}
            <div>
              <label className="block text-[10px] font-black text-zinc-400 uppercase tracking-wider mb-1">
                Imagem do Produto (Upload de Arquivo ou URL) *
              </label>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <label className="cursor-pointer flex-1 bg-zinc-950 border border-dashed border-zinc-700 hover:border-gamer-accent rounded-xl p-3 flex items-center justify-center gap-2 text-xs text-zinc-400 hover:text-white transition-all">
                  <Upload className="w-4 h-4 text-gamer-accent" />
                  <span>Escolher Imagem do Dispositivo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                </label>

                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Ou cole o link URL da imagem (https://...)"
                    value={imageUrl.startsWith('data:') ? '' : imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setImagePreview(e.target.value);
                    }}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-gamer-accent transition-all"
                  />
                </div>
              </div>

              {/* Image Preview Box */}
              {imagePreview && (
                <div className="mt-3 relative w-32 h-32 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 group">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      setImageUrl('');
                    }}
                    className="absolute top-1 right-1 bg-black/80 text-white p-1 rounded-full hover:bg-red-600 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Form Submit */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-gamer-accent hover:bg-cyan-400 text-black font-black text-xs uppercase tracking-wider px-6 py-2.5 rounded-xl shadow-lg hover:scale-105 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Publicando...</span>
                ) : (
                  <>
                    <Tag className="w-4 h-4" />
                    <span>Publicar Produto no Feed</span>
                  </>
                )}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Success Notification */}
      {successMsg && (
        <div className="mt-3 p-3 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>Produto publicado com sucesso no Feed da loja!</span>
        </div>
      )}
    </div>
  );
};

export default AdminPublisherBox;
