export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cash' | 'express';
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
  deliveryDate: string; // YYYY-MM-DD
  deliverySlot: string; // "09h-12h" | "14h-18h"
  paymentMethod: PaymentMethod;
  status: OrderStatus;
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
  slot: "09h-12h" | "14h-18h";
  isOccupied: boolean;
  orderId?: string;
}
