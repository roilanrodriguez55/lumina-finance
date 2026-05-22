// Types for Lumina Finance App

export type Currency = 'USD' | 'EUR' | 'ETH' | 'ARS';
export type WalletType = 'fiat' | 'crypto';
export type TransactionType = 'expense' | 'income' | 'transfer';
export type CategoryId = 'comida' | 'transporte' | 'ocio' | 'shopping' | 'salud' | 'servicios';

export interface Category {
  id: CategoryId;
  name: string;
  color: string;
}

export interface Wallet {
  id: string;
  name: string;
  balance: number;
  currency: Currency;
  color: string;
  type: WalletType;
  createdAt: string;
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  category: CategoryId;
  date: string;
  walletId: string;
  type: TransactionType;
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  current: number;
  color: string;
  walletId: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  category: CategoryId;
  limit: number;
  spent: number;
  color: string;
}

export interface ExchangeRates {
  [key: string]: number;
}

export interface AppData {
  wallets: Wallet[];
  transactions: Transaction[];
  goals: Goal[];
  budgets: Budget[];
}