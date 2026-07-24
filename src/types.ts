export type OrderStatus = 'pending' | 'confirmado' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cash' | 'express' | 'iban' | 'mcx_ref';
export type Category = 'teclado' | 'mouse' | 'controle';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  image: string;
  stock: number;
  createdAt: number;
}

export interface Order {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
  customerName: string;
  phone: string;
  location: {
    neighborhood: string;
    city: string;
  };
  neighborhood?: string;
  city?: string;
  deliveryType?: 'delivery' | 'pickup';
  deliveryDate: string; // YYYY-MM-DD
  deliverySlot: string; // "09h-12h" | "14h-18h" | "18h-21h"
  paymentMethod: PaymentMethod;
  paymentProof?: string; // Image base64 or receipt URL
  paymentRef?: string;   // Multicaixa or Transaction Reference
  notes?: string;        // Schedule / Delivery instructions
  status: OrderStatus;
  driverCoords?: { lat: number; lng: number };
  deliveryFee: number;
  createdAt: number;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface DeliverySlot {
  date: string;
  slot: "09h-12h" | "14h-18h" | "18h-21h";
  isOccupied: boolean;
  orderId?: string;
}

export interface Publication {
  id: string;
  title: string;
  content: string;
  type: 'news' | 'promo' | 'alert';
  image?: string;
  price?: number;
  active: boolean;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  email: string;
  avatar?: string;
  role: 'user' | 'admin';
}

export interface CommentItem {
  id: string;
  targetId: string;
  userName: string;
  userAvatar?: string;
  text: string;
  createdAt: number;
}

export interface LikeItem {
  id: string;
  targetId: string;
  userId: string;
  createdAt: number;
}
