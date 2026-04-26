import { X, Trash2, Calendar, MapPin, Phone, User, CreditCard, ShoppingBag, ArrowRight, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState } from "react";
import { CartItem, PaymentMethod } from "../types";

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemoveItem: (id: string) => void;
  onUpdateQuantity: (id: string, qty: number) => void;
  onCheckout: (data: CheckoutData) => void;
  occupiedSlots?: { date: string; slot: string }[];
}

export interface CheckoutData {
  name: string;
  phone: string;
  neighborhood: string;
  city: string;
  deliveryDate: string;
  deliverySlot: "09h-12h" | "14h-18h";
  paymentMethod: PaymentMethod;
}

export default function Cart({ isOpen, onClose, items, onRemoveItem, onUpdateQuantity, onCheckout, occupiedSlots = [] }: CartProps) {
  const [step, setStep] = useState<'review' | 'delivery' | 'scheduling' | 'payment'>('review');
  const [formData, setFormData] = useState<CheckoutData>({
    name: '',
    phone: '975933487',
    neighborhood: '',
    city: 'Selecione a cidade',
    deliveryDate: '',
    deliverySlot: '09h-12h',
    paymentMethod: 'cash',
  });

  const isSlotOccupied = (slot: string) => {
    return occupiedSlots.some(s => s.date === formData.deliveryDate && s.slot === slot);
  };

  const total = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const deliveryFee = 15;

  const nextStep = () => {
    if (step === 'review') setStep('delivery');
    else if (step === 'delivery') setStep('scheduling');
    else if (step === 'scheduling') setStep('payment');
  };

  const prevStep = () => {
    if (step === 'payment') setStep('scheduling');
    else if (step === 'scheduling') setStep('delivery');
    else if (step === 'delivery') setStep('review');
  };

  const handleSubmit = () => {
    onCheckout(formData);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-zinc-950 border-l border-zinc-800 z-[101] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-gamer-accent" />
                <h2 className="font-sans text-lg font-black tracking-tighter uppercase">Finalizar Pedido</h2>
              </div>
              <button onClick={onClose} className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-colors ring-1 ring-white/5">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 high-density-scrollbar space-y-8">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
                  <ShoppingBag className="w-12 h-12 text-zinc-700" />
                  <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-600">Carrinho Vazio</h3>
                </div>
              ) : (
                <>
                  {step === 'review' && (
                    <div className="space-y-4">
                      <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Resumo dos Itens</label>
                      {items.map((item) => (
                        <div key={item.productId} className="flex gap-4 p-3 bg-zinc-900/50 border border-zinc-800 rounded-lg group">
                          <div className="flex-1">
                            <h4 className="font-bold text-xs mb-1 group-hover:text-gamer-accent transition-colors">{item.name}</h4>
                            <p className="text-gamer-accent font-mono font-bold text-[11px]">R$ {item.price.toFixed(2)}</p>
                            <div className="flex items-center gap-4 mt-2">
                              <div className="flex items-center gap-3 bg-zinc-950 border border-zinc-800 rounded px-2 py-0.5">
                                <button onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)} className="text-[10px] text-zinc-500 hover:text-white">-</button>
                                <span className="text-[11px] font-mono w-4 text-center">{item.quantity}</span>
                                <button onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)} className="text-[10px] text-zinc-500 hover:text-white">+</button>
                              </div>
                              <button onClick={() => onRemoveItem(item.productId)} className="text-zinc-700 hover:text-gamer-red">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {step === 'delivery' && (
                    <div className="space-y-5">
                      <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Informações do Cliente</label>
                      <div className="space-y-3">
                        <input
                          type="text"
                          placeholder="Nome Completo"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:border-gamer-accent outline-none text-zinc-100 placeholder:text-zinc-600"
                          value={formData.name}
                          onChange={(e) => setFormData({...formData, name: e.target.value})}
                        />
                        <input
                          type="tel"
                          placeholder="WhatsApp (9xxxxx-xxxx)"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:border-gamer-accent outline-none text-zinc-100"
                          value={formData.phone}
                          onChange={(e) => setFormData({...formData, phone: e.target.value})}
                        />
                        <input
                          type="text"
                          placeholder="Bairro / Cidade"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:border-gamer-accent outline-none text-zinc-100"
                          value={formData.neighborhood}
                          onChange={(e) => setFormData({...formData, neighborhood: e.target.value})}
                        />
                      </div>
                    </div>
                  )}

                  {step === 'scheduling' && (
                    <div className="space-y-5">
                      <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Agendamento de Entrega</label>
                      <div className="space-y-4">
                        <input
                          type="date"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 text-sm focus:border-gamer-accent outline-none text-zinc-100 color-scheme-dark"
                          min={new Date().toISOString().split('T')[0]}
                          value={formData.deliveryDate}
                          onChange={(e) => setFormData({...formData, deliveryDate: e.target.value})}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          {['09h-12h', '14h-18h'].map((slot) => {
                            const occupied = isSlotOccupied(slot);
                            return (
                              <button
                                key={slot}
                                disabled={occupied}
                                onClick={() => setFormData({...formData, deliverySlot: slot as any})}
                                className={`py-2.5 rounded-lg border text-[11px] font-black tracking-tight transition-all uppercase ${
                                  occupied 
                                    ? 'bg-zinc-900 border-zinc-800 text-zinc-700 cursor-not-allowed grayscale' 
                                    : formData.deliverySlot === slot 
                                    ? 'bg-gamer-accent/10 border-gamer-accent text-gamer-accent' 
                                    : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                                }`}
                              >
                                {slot}
                                {occupied && <span className="block text-[8px] text-gamer-red">OCUPADO</span>}
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-zinc-600 italic">
                          * Horários sujeitos à disponibilidade do motoboy local.
                        </p>
                      </div>
                    </div>
                  )}

                  {step === 'payment' && (
                    <div className="space-y-5">
                      <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Forma de Pagamento</label>
                      <div className="space-y-2">
                        <button
                          onClick={() => setFormData({...formData, paymentMethod: 'cash'})}
                          className={`w-full p-4 rounded-lg border text-left flex items-center gap-3 transition-all ${
                            formData.paymentMethod === 'cash' 
                              ? 'bg-gamer-accent/10 border-gamer-accent' 
                              : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 opacity-60'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${formData.paymentMethod === 'cash' ? 'border-gamer-accent' : 'border-zinc-700'}`}>
                            {formData.paymentMethod === 'cash' && <div className="w-2 h-2 bg-gamer-accent rounded-full" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-100">Pagamento na Entrega</p>
                            <p className="text-[10px] text-zinc-500 uppercase tracking-widest mt-0.5">Cartão ou Dinheiro</p>
                          </div>
                        </button>
                        
                        <button
                          onClick={() => setFormData({...formData, paymentMethod: 'express'})}
                          className={`w-full p-4 rounded-lg border text-left flex items-center gap-3 transition-all ${
                            formData.paymentMethod === 'express' 
                              ? 'bg-gamer-blue/10 border-gamer-blue' 
                              : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700 opacity-60'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${formData.paymentMethod === 'express' ? 'border-gamer-blue' : 'border-zinc-700'}`}>
                            {formData.paymentMethod === 'express' && <div className="w-2 h-2 bg-gamer-blue rounded-full" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-100">Transferência Express</p>
                            <p className="text-[10px] text-zinc-500 uppercase tracking-widest mt-0.5">Pagamento Antecipado</p>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Summary */}
            {items.length > 0 && (
              <div className="p-6 border-t border-zinc-800 bg-zinc-900/50 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-500 uppercase font-black tracking-widest">
                    <span>Subtotal</span>
                    <span className="font-mono text-zinc-300">R$ {total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-zinc-500 uppercase font-black tracking-widest">
                    <span>Taxa</span>
                    <span className="font-mono text-zinc-300">R$ {deliveryFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3 mt-3 border-t border-zinc-800">
                    <span className="font-sans font-black text-lg text-white tracking-widest uppercase">TOTAL</span>
                    <span className="text-xl font-mono font-black text-gamer-accent">R$ {(total + deliveryFee).toFixed(2)}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  {step !== 'review' && (
                    <button
                      onClick={prevStep}
                      className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded-lg transition-colors border border-zinc-700"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                  {step !== 'payment' ? (
                    <button
                      onClick={nextStep}
                      disabled={(step === 'delivery' && (!formData.name || !formData.phone || !formData.neighborhood)) || (step === 'scheduling' && (!formData.deliveryDate || isSlotOccupied(formData.deliverySlot)))}
                      className={`flex-1 py-3.5 rounded-lg font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 transition-all ${
                        ((step === 'delivery' && (!formData.name || !formData.phone || !formData.neighborhood)) || (step === 'scheduling' && (!formData.deliveryDate || isSlotOccupied(formData.deliverySlot))))
                          ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed opacity-50'
                          : 'bg-zinc-100 text-black hover:bg-gamer-accent'
                      }`}
                    >
                      Próximo Passo
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={handleSubmit}
                      disabled={isSlotOccupied(formData.deliverySlot)}
                      className={`flex-1 py-4 rounded-xl font-black uppercase tracking-tighter text-lg transition-all flex items-center justify-center gap-2 shadow-xl ${
                        isSlotOccupied(formData.deliverySlot)
                        ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                        : 'bg-green-500 text-black hover:bg-green-400'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
                      {isSlotOccupied(formData.deliverySlot) ? 'ESGOTADO' : 'COnfirmar WHATSAPP'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Package(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}
