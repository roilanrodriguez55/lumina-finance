import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Wallet, Transaction, Goal, Budget, CategoryId, Currency, WalletType } from '../types';
import * as db from '../database';

interface AppContextType {
  // Data
  wallets: Wallet[];
  transactions: Transaction[];
  goals: Goal[];
  budgets: Budget[];

  // Loading state
  isLoading: boolean;

  // Toast
  toastMessage: string | null;
  showToast: (message: string) => void;

  // Global Add Transaction Modal
  showAddTransactionModal: boolean;
  openAddTransactionModal: () => void;
  closeAddTransactionModal: () => void;

  // Actions
  addTransaction: (data: Omit<Transaction, 'id'>) => Promise<void>;
  addTransfer: (data: {
    sourceWalletId: string;
    targetWalletId: string;
    amount: number;
    description: string;
    category: CategoryId;
    date: string;
  }) => Promise<void>;
  deleteTransaction: (id: string, amount: number, walletId: string) => Promise<void>;
  addWallet: (wallet: Omit<Wallet, 'id'>) => Promise<void>;
  deleteWallet: (id: string) => Promise<void>;
  updateWalletBalance: (walletId: string, amount: number) => Promise<void>;
  addGoal: (goal: Omit<Goal, 'id'>) => Promise<void>;
  depositToGoal: (goalId: string, amount: number, walletId: string) => Promise<void>;
  addBudget: (budget: Omit<Budget, 'id'>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);

  const openAddTransactionModal = () => setShowAddTransactionModal(true);
  const closeAddTransactionModal = () => setShowAddTransactionModal(false);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const refreshData = async () => {
    try {
      const [w, t, g, b] = await Promise.all([
        db.getWallets(),
        db.getTransactions(),
        db.getGoals(),
        db.getBudgets(),
      ]);
      setWallets(w);
      setTransactions(t);
      setGoals(g);
      setBudgets(b);
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  };

  useEffect(() => {
    const init = async () => {
      await db.initDatabase();
      await refreshData();
      setIsLoading(false);
    };
    init();
  }, []);

  const addTransaction = async (data: Omit<Transaction, 'id'>) => {
    await db.addTransaction(data);

    // Update wallet balance
    const wallet = wallets.find(w => w.id === data.walletId);
    if (wallet) {
      const newBalance = wallet.balance + data.amount;
      await db.updateWallet({ ...wallet, balance: newBalance });
    }

    await refreshData();
    showToast('Transacción registrada.');
  };

  const addTransfer = async (data: {
    sourceWalletId: string;
    targetWalletId: string;
    amount: number;
    description: string;
    category: CategoryId;
    date: string;
  }) => {
    const sourceWallet = wallets.find(w => w.id === data.sourceWalletId);
    const targetWallet = wallets.find(w => w.id === data.targetWalletId);
    if (!sourceWallet || !targetWallet) return;

    await db.addTransaction({
      description: `Transferencia → ${targetWallet.name}: ${data.description}`,
      amount: -data.amount,
      category: data.category,
      date: data.date,
      walletId: data.sourceWalletId,
      type: 'transfer',
    });

    await db.addTransaction({
      description: `Transferencia ← ${sourceWallet.name}: ${data.description}`,
      amount: data.amount,
      category: data.category,
      date: data.date,
      walletId: data.targetWalletId,
      type: 'transfer',
    });

    await db.updateWallet({ ...sourceWallet, balance: sourceWallet.balance - data.amount });
    await db.updateWallet({ ...targetWallet, balance: targetWallet.balance + data.amount });

    await refreshData();
    showToast('Transferencia realizada.');
  };

  const deleteTransaction = async (id: string, amount: number, walletId: string) => {
    await db.deleteTransaction(id);

    // Reverse wallet balance
    const wallet = wallets.find(w => w.id === walletId);
    if (wallet) {
      const newBalance = wallet.balance - amount;
      await db.updateWallet({ ...wallet, balance: newBalance });
    }

    await refreshData();
    showToast('Transacción eliminada.');
  };

  const addWallet = async (wallet: Omit<Wallet, 'id'>) => {
    await db.addWallet(wallet);
    await refreshData();
    showToast('Nueva cuenta guardada.');
  };

  const deleteWallet = async (id: string) => {
    if (wallets.length <= 1) {
      showToast('No puedes eliminar tu única billetera activa.');
      return;
    }
    try {
      await db.deleteWallet(id);
      await refreshData();
    } catch (error) {
      console.error('Error deleting wallet:', error);
    }
  };

  const updateWalletBalance = async (walletId: string, amount: number) => {
    const wallet = wallets.find(w => w.id === walletId);
    if (wallet) {
      await db.updateWallet({ ...wallet, balance: wallet.balance + amount });
      await refreshData();
    }
  };

  const addGoal = async (goal: Omit<Goal, 'id'>) => {
    await db.addGoal(goal);
    await refreshData();
    showToast('Meta de ahorro creada.');
  };

  const depositToGoal = async (goalId: string, amount: number, walletId: string) => {
    const wallet = wallets.find(w => w.id === walletId);
    if (!wallet || wallet.balance < amount) {
      showToast('Saldo insuficiente en la cuenta.');
      return;
    }

    // Update wallet
    await db.updateWallet({ ...wallet, balance: wallet.balance - amount });

    // Update goal
    const goal = goals.find(g => g.id === goalId);
    if (goal) {
      await db.updateGoal({ ...goal, current: goal.current + amount });
    }

    // Add transaction
    await db.addTransaction({
      description: `Ahorro: meta ${goal?.name}`,
      amount: -amount,
      category: 'servicios',
      date: new Date().toISOString(),
      walletId,
      type: 'expense',
    });

    await refreshData();
    showToast('Fondos transferidos.');
  };

  const addBudget = async (budget: Omit<Budget, 'id'>) => {
    if (budgets.some(b => b.category === budget.category)) {
      showToast('Ya existe un presupuesto para esta categoría.');
      return;
    }
    await db.addBudget(budget);
    await refreshData();
    showToast('Límite establecido.');
  };

  const deleteBudget = async (id: string) => {
    await db.deleteBudget(id);
    await refreshData();
    showToast('Límite eliminado.');
  };

  return (
    <AppContext.Provider
      value={{
        wallets,
        transactions,
        goals,
        budgets,
        isLoading,
        toastMessage,
        showToast,
        showAddTransactionModal,
        openAddTransactionModal,
        closeAddTransactionModal,
        addTransaction,
        addTransfer,
        deleteTransaction,
        addWallet,
        deleteWallet,
        updateWalletBalance,
        addGoal,
        depositToGoal,
        addBudget,
        deleteBudget,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};