import * as SQLite from 'expo-sqlite';
import { Wallet, Transaction, Goal, Budget, Category, CategoryId, Currency, WalletType } from '../types';

const DB_NAME = 'lumina_finance.db';

let db: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async (): Promise<void> => {
  db = await SQLite.openDatabaseAsync(DB_NAME);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS wallets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      balance REAL DEFAULT 0,
      currency TEXT DEFAULT 'USD',
      color TEXT DEFAULT '#FBBF24',
      type TEXT DEFAULT 'fiat',
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL,
      walletId TEXT NOT NULL,
      type TEXT NOT NULL,
      FOREIGN KEY (walletId) REFERENCES wallets(id)
    );

    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      target REAL NOT NULL,
      current REAL DEFAULT 0,
      color TEXT DEFAULT '#C084FC',
      walletId TEXT NOT NULL,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (walletId) REFERENCES wallets(id)
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL UNIQUE,
      budgetLimit REAL NOT NULL,
      spent REAL DEFAULT 0,
      color TEXT DEFAULT '#FBBF24'
    );
  `);

  // Insert default data if empty
  const walletCount = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM wallets');
  if (walletCount && walletCount.count === 0) {
    await seedDefaultData();
  }
};

const seedDefaultData = async (): Promise<void> => {
  if (!db) return;

  // Default wallets
  const wallets: Omit<Wallet, 'id'>[] = [
    { name: 'Efectivo', balance: 1250.00, currency: 'USD', color: '#FBBF24', type: 'fiat', createdAt: new Date().toISOString() },
    { name: 'Binance', balance: 0.45, currency: 'ETH', color: '#C084FC', type: 'crypto', createdAt: new Date().toISOString() },
    { name: 'Cuenta Banco', balance: 4200.50, currency: 'EUR', color: '#A3E635', type: 'fiat', createdAt: new Date().toISOString() },
  ];

  for (const wallet of wallets) {
    await db.runAsync(
      'INSERT INTO wallets (id, name, balance, currency, color, type, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [`w_${Date.now()}_${Math.random()}`, wallet.name, wallet.balance, wallet.currency, wallet.color, wallet.type, wallet.createdAt]
    );
  }

  // Default budgets
  const budgets: { category: CategoryId; limit: number; color: string }[] = [
    { category: 'comida', limit: 400, color: '#F87171' },
    { category: 'ocio', limit: 150, color: '#C084FC' },
  ];

  for (const budget of budgets) {
    await db.runAsync(
      'INSERT INTO budgets (id, category, budgetLimit, spent, color) VALUES (?, ?, ?, ?, ?)',
      [`b_${Date.now()}_${Math.random()}`, budget.category, budget.limit, 0, budget.color]
    );
  }

  // Default goal
  await db.runAsync(
    'INSERT INTO goals (id, name, target, current, color, walletId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ['g1', 'Viaje a Japón', 5000, 1250, '#C084FC', 'w1', new Date().toISOString()]
  );
};

// Wallet operations
export const getWallets = async (): Promise<Wallet[]> => {
  if (!db) return [];
  return await db.getAllAsync<Wallet>('SELECT * FROM wallets ORDER BY createdAt DESC');
};

export const addWallet = async (wallet: Omit<Wallet, 'id'>): Promise<void> => {
  if (!db) return;
  await db.runAsync(
    'INSERT INTO wallets (id, name, balance, currency, color, type, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [`w_${Date.now()}`, wallet.name, wallet.balance, wallet.currency, wallet.color, wallet.type, wallet.createdAt]
  );
};

export const updateWallet = async (wallet: Wallet): Promise<void> => {
  if (!db) return;
  await db.runAsync(
    'UPDATE wallets SET name = ?, balance = ?, currency = ?, color = ?, type = ? WHERE id = ?',
    [wallet.name, wallet.balance, wallet.currency, wallet.color, wallet.type, wallet.id]
  );
};

export const deleteWallet = async (id: string): Promise<void> => {
  if (!db) return;
  await db.runAsync('DELETE FROM transactions WHERE walletId = ?', [id]);
  await db.runAsync('DELETE FROM goals WHERE walletId = ?', [id]);
  await db.runAsync('DELETE FROM wallets WHERE id = ?', [id]);
};

// Transaction operations
export const getTransactions = async (): Promise<Transaction[]> => {
  if (!db) return [];
  return await db.getAllAsync<Transaction>('SELECT * FROM transactions ORDER BY date DESC');
};

export const addTransaction = async (transaction: Omit<Transaction, 'id'>): Promise<void> => {
  if (!db) return;
  await db.runAsync(
    'INSERT INTO transactions (id, description, amount, category, date, walletId, type) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [`t_${Date.now()}`, transaction.description, transaction.amount, transaction.category, transaction.date, transaction.walletId, transaction.type]
  );
};

export const deleteTransaction = async (id: string): Promise<void> => {
  if (!db) return;
  await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
};

// Goal operations
export const getGoals = async (): Promise<Goal[]> => {
  if (!db) return [];
  return await db.getAllAsync<Goal>('SELECT * FROM goals ORDER BY createdAt DESC');
};

export const addGoal = async (goal: Omit<Goal, 'id'>): Promise<void> => {
  if (!db) return;
  await db.runAsync(
    'INSERT INTO goals (id, name, target, current, color, walletId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [`g_${Date.now()}`, goal.name, goal.target, goal.current, goal.color, goal.walletId, goal.createdAt]
  );
};

export const updateGoal = async (goal: Goal): Promise<void> => {
  if (!db) return;
  await db.runAsync(
    'UPDATE goals SET name = ?, target = ?, current = ?, color = ?, walletId = ? WHERE id = ?',
    [goal.name, goal.target, goal.current, goal.color, goal.walletId, goal.id]
  );
};

export const deleteGoal = async (id: string): Promise<void> => {
  if (!db) return;
  await db.runAsync('DELETE FROM goals WHERE id = ?', [id]);
};

// Budget operations
export const getBudgets = async (): Promise<Budget[]> => {
  if (!db) return [];
  const results = await db.getAllAsync<{ id: string; category: CategoryId; budgetLimit: number; spent: number; color: string }>(
    'SELECT * FROM budgets ORDER BY category'
  );
  return results.map(r => ({
    id: r.id,
    category: r.category,
    limit: r.budgetLimit,
    spent: r.spent,
    color: r.color
  }));
};

export const addBudget = async (budget: Omit<Budget, 'id'>): Promise<void> => {
  if (!db) return;
  await db.runAsync(
    'INSERT INTO budgets (id, category, budgetLimit, spent, color) VALUES (?, ?, ?, ?, ?)',
    [`b_${Date.now()}`, budget.category, budget.limit, budget.spent, budget.color]
  );
};

export const updateBudget = async (budget: Budget): Promise<void> => {
  if (!db) return;
  await db.runAsync(
    'UPDATE budgets SET category = ?, budgetLimit = ?, spent = ?, color = ? WHERE id = ?',
    [budget.category, budget.limit, budget.spent, budget.color, budget.id]
  );
};

export const deleteBudget = async (id: string): Promise<void> => {
  if (!db) return;
  await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
};

// Export all data
export const exportData = async (): Promise<{ wallets: Wallet[]; transactions: Transaction[]; goals: Goal[]; budgets: Budget[] }> => {
  const wallets = await getWallets();
  const transactions = await getTransactions();
  const goals = await getGoals();
  const budgets = await getBudgets();
  return { wallets, transactions, goals, budgets };
};