import { X, Trash2, Calendar, MapPin, Phone, User, CreditCard, ShoppingBag, ArrowRight, ArrowLeft, Upload, CheckCircle2, Building2, QrCode, FileText, Clock, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useState, ChangeEvent } from "react";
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
  deliveryType: 'delivery' | 'pickup';
  deliveryDate: string;
  deliverySlot: "09h-12h" | "14h-18h" | "18h-21h";
  paymentMethod: PaymentMethod;
  paymentProof?: string;
  paymentRef?: string;
  notes?: string;
}

const ANGOLA_CITIES = [
  "Luanda",
  "Viana",
  "Belas / Talatona",
  "Cazenga",
  "Kilamba Kiaxi",
  "Cacuaco",
  "Benguela",
  "Huambo",
  "Lubango",
  "Cabinda",
  "Outra Província"
];

export default function Cart({ isOpen, onClose, items, onRemoveItem, onUpdateQuantity, onCheckout, occupiedSlots = [] }: CartProps) {
  const [step, setStep] = useState<'review' | 'delivery' | 'scheduling' | 'payment'>('review');
  const [formData, setFormData] = useState<CheckoutData>({
    name: '',
    phone: '+244 975 933 487',
    neighborhood: '',
    city: 'Luanda',
    deliveryType: 'delivery',
    deliveryDate: new Date().toISOString().split('T')[0],
    deliverySlot: '09h-12h',
    paymentMethod: 'express',
    paymentProof: '',
    paymentRef: '',
    notes: '',
  });

  const [copiedBank, setCopiedBank] = useState(false);

  const isSlotOccupied = (slot: string) => {
    return occupiedSlots.some(s => s.date === formData.deliveryDate && s.slot === slot);
  };

  const total = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const deliveryFee = formData.deliveryType === 'pickup' ? 0 : 2500; // 2.500 Kz para entrega

  const handleProofUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Comprovativo muito pesado! Escolha um ficheiro de até 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, paymentProof: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2000);
  };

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
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[100]"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed right-0 top-0 h-full w-full max-w-lg bg-zinc-950 border-l border-zinc-800 z-[101] flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-gamer-accent/10 border border-gamer-accent/30 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-gamer-accent" />
                </div>
                <div>
                  <h2 className="font-sans text-base font-black tracking-tight uppercase text-white">Carrinho & Checkout</h2>
                  <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                    Etapa {step === 'review' ? '1/4: Itens' : step === 'delivery' ? '2/4: Dados' : step === 'scheduling' ? '3/4: Agendamento' : '4/4: Pagamento'}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors border border-white/5">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stepper Indicator */}
            <div className="grid grid-cols-4 gap-1 px-5 pt-3 bg-zinc-950">
              {(['review', 'delivery', 'scheduling', 'payment'] as const).map((s, idx) => (
                <div key={s} className="space-y-1">
                  <div className={`h-1.5 rounded-full transition-all ${
                    step === s ? 'bg-gamer-accent shadow-lg shadow-gamer-accent/40' :
                    (['review', 'delivery', 'scheduling', 'payment'].indexOf(step) > idx) ? 'bg-green-500' : 'bg-zinc-800'
                  }`} />
                  <span className={`block text-[9px] font-black uppercase text-center ${step === s ? 'text-gamer-accent' : 'text-zinc-600'}`}>
                    {s === 'review' ? 'Carrinho' : s === 'delivery' ? 'Entrega' : s === 'scheduling' ? 'Agenda' : 'Pagar'}
                  </span>
                </div>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-4 py-20">
                  <div className="w-16 h-16 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                    <ShoppingBag className="w-8 h-8 text-zinc-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm uppercase tracking-widest text-zinc-300">Seu carrinho está vazio</h3>
                    <p className="text-xs text-zinc-500 mt-1 max-w-xs">Explore a loja e adicione equipamentos para iniciar o pedido.</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Step 1: Review Items */}
                  {step === 'review' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-black">Produtos Selecionados ({items.length})</label>
                        <span className="text-[10px] text-gamer-accent font-mono font-bold">Entrega Local em Angola</span>
                      </div>
                      
                      {items.map((item) => (
                        <div key={item.productId} className="flex gap-4 p-3.5 bg-zinc-900/60 border border-zinc-800/80 rounded-xl hover:border-zinc-700 transition-all">
                          <div className="flex-1 space-y-1">
                            <h4 className="font-bold text-xs text-zinc-100">{item.name}</h4>
                            <p className="text-gamer-accent font-mono font-black text-xs">
                              {(item.price).toLocaleString('pt-AO')} Kz
                            </p>
                            <div className="flex items-center justify-between pt-2">
                              <div className="flex items-center gap-3 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1">
                                <button onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)} className="text-xs text-zinc-400 hover:text-white font-bold">-</button>
                                <span className="text-xs font-mono font-bold w-5 text-center text-white">{item.quantity}</span>
                                <button onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)} className="text-xs text-zinc-400 hover:text-white font-bold">+</button>
                              </div>
                              <button onClick={() => onRemoveItem(item.productId)} className="text-zinc-600 hover:text-gamer-red p-1 transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Step 2: Customer & Delivery Info */}
                  {step === 'delivery' && (
                    <div className="space-y-5">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-black">Modalidade de Recebimento</label>
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, deliveryType: 'delivery' })}
                            className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all ${
                              formData.deliveryType === 'delivery'
                                ? 'bg-gamer-accent/10 border-gamer-accent text-white'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                            }`}
                          >
                            <MapPin className={`w-5 h-5 ${formData.deliveryType === 'delivery' ? 'text-gamer-accent' : 'text-zinc-500'}`} />
                            <div>
                              <p className="text-xs font-bold uppercase">Entrega em Casa</p>
                              <p className="text-[9px] text-zinc-500">Ao domicílio (+2.500 Kz)</p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, deliveryType: 'pickup' })}
                            className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-all ${
                              formData.deliveryType === 'pickup'
                                ? 'bg-gamer-accent/10 border-gamer-accent text-white'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                            }`}
                          >
                            <Building2 className={`w-5 h-5 ${formData.deliveryType === 'pickup' ? 'text-gamer-accent' : 'text-zinc-500'}`} />
                            <div>
                              <p className="text-xs font-bold uppercase">Levantar na Loja</p>
                              <p className="text-[9px] text-zinc-500">Sem taxa de entrega</p>
                            </div>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3 pt-2">
                        <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-black">Dados de Contacto</label>
                        
                        <div className="relative">
                          <User className="w-4 h-4 text-zinc-500 absolute left-3 top-3.5" />
                          <input
                            type="text"
                            placeholder="Seu Nome Completo"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 pl-10 text-xs focus:border-gamer-accent outline-none text-zinc-100 placeholder:text-zinc-600"
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                          />
                        </div>

                        <div className="relative">
                          <Phone className="w-4 h-4 text-zinc-500 absolute left-3 top-3.5" />
                          <input
                            type="tel"
                            placeholder="Nº WhatsApp (+244 9xx xxx xxx)"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 pl-10 text-xs focus:border-gamer-accent outline-none text-zinc-100"
                            value={formData.phone}
                            onChange={(e) => setFormData({...formData, phone: e.target.value})}
                          />
                        </div>

                        {formData.deliveryType === 'delivery' && (
                          <>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[9px] text-zinc-500 font-bold uppercase block mb-1">Província / Município</label>
                                <select
                                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs focus:border-gamer-accent outline-none text-zinc-100"
                                  value={formData.city}
                                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                                >
                                  {ANGOLA_CITIES.map(c => (
                                    <option key={c} value={c} className="bg-zinc-900 text-white">{c}</option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="text-[9px] text-zinc-500 font-bold uppercase block mb-1">Bairro / Zona</label>
                                <input
                                  type="text"
                                  placeholder="Ex: Maianga, Kilamba, Mutamba..."
                                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs focus:border-gamer-accent outline-none text-zinc-100"
                                  value={formData.neighborhood}
                                  onChange={(e) => setFormData({...formData, neighborhood: e.target.value})}
                                />
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Step 3: Scheduling */}
                  {step === 'scheduling' && (
                    <div className="space-y-5">
                      <div>
                        <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-black mb-2 block">
                          Agendamento da Compra / Entrega
                        </label>
                        <p className="text-xs text-zinc-400 mb-4">
                          Escolha o dia e o horário preferido para rececionar a sua encomenda.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="text-[9px] text-zinc-500 font-bold uppercase block mb-1">Data Agendada</label>
                          <input
                            type="date"
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs focus:border-gamer-accent outline-none text-zinc-100 color-scheme-dark"
                            min={new Date().toISOString().split('T')[0]}
                            value={formData.deliveryDate}
                            onChange={(e) => setFormData({...formData, deliveryDate: e.target.value})}
                          />
                        </div>

                        <div>
                          <label className="text-[9px] text-zinc-500 font-bold uppercase block mb-2">Turno / Horário</label>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { slot: '09h-12h', label: 'Manhã (09h-12h)' },
                              { slot: '14h-18h', label: 'Tarde (14h-18h)' },
                              { slot: '18h-21h', label: 'Noite (18h-21h)' },
                            ].map(({ slot, label }) => {
                              const occupied = isSlotOccupied(slot);
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  disabled={occupied}
                                  onClick={() => setFormData({...formData, deliverySlot: slot as any})}
                                  className={`p-2.5 rounded-xl border text-center text-[10px] font-black transition-all uppercase flex flex-col items-center justify-center ${
                                    occupied 
                                      ? 'bg-zinc-900 border-zinc-800 text-zinc-700 cursor-not-allowed' 
                                      : formData.deliverySlot === slot 
                                      ? 'bg-gamer-accent/20 border-gamer-accent text-gamer-accent shadow-md' 
                                      : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                                  }`}
                                >
                                  <span>{slot}</span>
                                  {occupied ? (
                                    <span className="text-[8px] text-gamer-red font-bold">ESGOTADO</span>
                                  ) : (
                                    <span className="text-[8px] text-zinc-500 lowercase font-normal">{label.split(' ')[0]}</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="text-[9px] text-zinc-500 font-bold uppercase block mb-1">Instruções / Observações de Agendamento</label>
                          <textarea
                            placeholder="Ponto de referência ou detalhes do agendamento..."
                            rows={2}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs focus:border-gamer-accent outline-none text-zinc-100 placeholder:text-zinc-600 resize-none"
                            value={formData.notes}
                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 4: Payment */}
                  {step === 'payment' && (
                    <div className="space-y-5">
                      <div>
                        <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-black mb-1 block">
                          Forma de Pagamento no Site
                        </label>
                        <p className="text-xs text-zinc-400">
                          Selecione o método de pagamento conveniente para Angola.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        {/* Express / IBAN Option */}
                        <div className={`p-4 rounded-xl border transition-all ${
                          formData.paymentMethod === 'express' || formData.paymentMethod === 'iban'
                            ? 'bg-gamer-accent/10 border-gamer-accent' 
                            : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                        }`}>
                          <button
                            type="button"
                            onClick={() => setFormData({...formData, paymentMethod: 'express'})}
                            className="w-full flex items-center justify-between text-left"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${formData.paymentMethod === 'express' || formData.paymentMethod === 'iban' ? 'border-gamer-accent' : 'border-zinc-700'}`}>
                                {(formData.paymentMethod === 'express' || formData.paymentMethod === 'iban') && <div className="w-2 h-2 bg-gamer-accent rounded-full" />}
                              </div>
                              <div>
                                <p className="text-xs font-black text-white uppercase">Multicaixa Express / IBAN (Transferência)</p>
                                <p className="text-[10px] text-zinc-400">Pagamento directo para a conta bancária</p>
                              </div>
                            </div>
                            <CreditCard className="w-4 h-4 text-gamer-accent" />
                          </button>

                          {(formData.paymentMethod === 'express' || formData.paymentMethod === 'iban') && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 pt-4 border-t border-zinc-800 space-y-3">
                              <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-lg space-y-2">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="text-zinc-400 font-bold">Banco:</span>
                                  <span className="text-white font-mono font-bold">BAI (Banco Angolano de Investimentos)</span>
                                </div>
                                <div className="flex justify-between items-center text-xs">
                                  <span className="text-zinc-400 font-bold">Titular:</span>
                                  <span className="text-white font-mono">Arena Gamer Angola</span>
                                </div>
                                <div className="p-2 bg-zinc-900 rounded border border-zinc-800 flex justify-between items-center">
                                  <span className="text-[10px] font-mono text-gamer-accent font-bold">AO06.0040.0000.9759.3348.1018.9</span>
                                  <button
                                    type="button"
                                    onClick={() => copyToClipboard('AO06.0040.0000.9759.3348.1018.9')}
                                    className="text-[9px] bg-zinc-800 hover:bg-zinc-700 px-2 py-1 rounded text-white font-bold uppercase transition-colors"
                                  >
                                    {copiedBank ? 'Copiado!' : 'Copiar IBAN'}
                                  </button>
                                </div>
                              </div>

                              {/* Proof Upload / Ref input */}
                              <div className="space-y-2">
                                <label className="text-[10px] text-zinc-400 font-bold uppercase block">Anexar Comprovativo de Pagamento (Opcional)</label>
                                <div className="flex gap-2">
                                  <label className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-dashed border-zinc-700 rounded-xl p-2.5 text-center cursor-pointer transition-colors flex items-center justify-center gap-2">
                                    <Upload className="w-3.5 h-3.5 text-gamer-accent" />
                                    <span className="text-[10px] font-bold uppercase text-zinc-300">
                                      {formData.paymentProof ? 'Comprovativo Anexado ✓' : 'Carregar Imagem'}
                                    </span>
                                    <input type="file" accept="image/*" onChange={handleProofUpload} className="hidden" />
                                  </label>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </div>

                        {/* Pagamento na Entrega Option */}
                        <div className={`p-4 rounded-xl border transition-all ${
                          formData.paymentMethod === 'cash' 
                            ? 'bg-gamer-accent/10 border-gamer-accent' 
                            : 'bg-zinc-900/60 border-zinc-800 hover:border-zinc-700'
                        }`}>
                          <button
                            type="button"
                            onClick={() => setFormData({...formData, paymentMethod: 'cash'})}
                            className="w-full flex items-center justify-between text-left"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${formData.paymentMethod === 'cash' ? 'border-gamer-accent' : 'border-zinc-700'}`}>
                                {formData.paymentMethod === 'cash' && <div className="w-2 h-2 bg-gamer-accent rounded-full" />}
                              </div>
                              <div>
                                <p className="text-xs font-black text-white uppercase">Pagamento na Entrega (TPA / Cash)</p>
                                <p className="text-[10px] text-zinc-400">Pague com TPA Multicaixa ou dinheiro ao motoboy</p>
                              </div>
                            </div>
                            <Clock className="w-4 h-4 text-zinc-400" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Summary */}
            {items.length > 0 && (
              <div className="p-5 border-t border-zinc-800 bg-zinc-900/80 space-y-4 shrink-0">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-400 uppercase font-black tracking-widest">
                    <span>Subtotal</span>
                    <span className="font-mono text-zinc-200">{total.toLocaleString('pt-AO')} Kz</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-zinc-400 uppercase font-black tracking-widest">
                    <span>Taxa Entrega</span>
                    <span className="font-mono text-zinc-200">
                      {deliveryFee === 0 ? 'GRÁTIS' : `${deliveryFee.toLocaleString('pt-AO')} Kz`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-3 mt-3 border-t border-zinc-800">
                    <span className="font-sans font-black text-sm text-white tracking-widest uppercase">TOTAL A PAGAR</span>
                    <span className="text-xl font-mono font-black text-gamer-accent">
                      {(total + deliveryFee).toLocaleString('pt-AO')} Kz
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  {step !== 'review' && (
                    <button
                      type="button"
                      onClick={prevStep}
                      className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition-colors border border-zinc-700 flex items-center justify-center"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                  {step !== 'payment' ? (
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={
                        (step === 'delivery' && (!formData.name || !formData.phone || (formData.deliveryType === 'delivery' && !formData.neighborhood))) ||
                        (step === 'scheduling' && (!formData.deliveryDate || isSlotOccupied(formData.deliverySlot)))
                      }
                      className={`flex-1 py-3.5 rounded-xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 transition-all shadow-lg ${
                        (step === 'delivery' && (!formData.name || !formData.phone || (formData.deliveryType === 'delivery' && !formData.neighborhood))) ||
                        (step === 'scheduling' && (!formData.deliveryDate || isSlotOccupied(formData.deliverySlot)))
                          ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed opacity-50'
                          : 'bg-gamer-accent text-black hover:brightness-110'
                      }`}
                    >
                      Próximo Passo
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSlotOccupied(formData.deliverySlot)}
                      className={`flex-1 py-3.5 rounded-xl font-black uppercase tracking-tight text-sm transition-all flex items-center justify-center gap-2 shadow-xl ${
                        isSlotOccupied(formData.deliverySlot)
                        ? 'bg-zinc-800 text-zinc-600 cursor-not-allowed'
                        : 'bg-green-500 text-black hover:bg-green-400'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/></svg>
                      Confirmar Pedido no WhatsApp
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
