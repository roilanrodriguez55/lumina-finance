import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { TransactionItem, Toast } from '../../components';
import { COLORS, CATEGORIES } from '../../utils/theme';
import { CategoryId, TransactionType } from '../../types';

const TRANSACTION_TYPES: { id: TransactionType; label: string; icon: string }[] = [
  { id: 'expense', label: 'Gasto', icon: 'arrow-down' },
  { id: 'income', label: 'Ingreso', icon: 'arrow-up' },
  { id: 'transfer', label: 'Transferencia', icon: 'swap-horizontal' },
];

export const TransactionsScreen: React.FC<{ navigation: any; route: any }> = ({ navigation, route }) => {
  const { transactions, wallets, addTransaction, deleteTransaction, toastMessage } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('todos');
  const [showAddModal, setShowAddModal] = useState(route.params?.addNew || false);
  const [newTransaction, setNewTransaction] = useState({
    description: '',
    amount: '',
    category: 'ocio' as CategoryId,
    type: 'expense' as TransactionType,
    walletId: wallets[0]?.id || '',
    targetWalletId: '',
  });

  const categories = [{ id: 'todos', name: 'Todos', color: COLORS.textSecondary }, ...CATEGORIES];

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];

    if (searchQuery) {
      filtered = filtered.filter(t =>
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedCategory !== 'todos') {
      filtered = filtered.filter(t => t.category === selectedCategory);
    }

    return filtered;
  }, [transactions, searchQuery, selectedCategory]);

  const handleAddTransaction = async () => {
    const amount = parseFloat(newTransaction.amount);
    if (!newTransaction.description.trim()) {
      Alert.alert('Error', 'Ingresa una descripción');
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Ingresa un monto válido');
      return;
    }
    if (!newTransaction.walletId) {
      Alert.alert('Error', 'Selecciona una billetera');
      return;
    }

    await addTransaction({
      description: newTransaction.description.trim(),
      amount: newTransaction.type === 'expense' ? -amount : amount,
      category: newTransaction.category,
      date: new Date().toISOString(),
      walletId: newTransaction.walletId,
      type: newTransaction.type,
    });

    setNewTransaction({
      description: '',
      amount: '',
      category: 'ocio',
      type: 'expense',
      walletId: wallets[0]?.id || '',
      targetWalletId: '',
    });
    setShowAddModal(false);
  };

  const handleDeleteTransaction = (transaction: any) => {
    Alert.alert(
      'Eliminar transacción',
      '¿Estás seguro de eliminar esta transacción?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteTransaction(transaction.id, transaction.amount, transaction.walletId),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {toastMessage && <Toast message={toastMessage} />}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.titleText}>Transacciones</Text>
          <TouchableOpacity onPress={() => setShowAddModal(true)}>
            <Ionicons name="add-circle" size={28} color={COLORS.accentAmber} />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={COLORS.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar transacciones..."
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryFilter}
        >
          {categories.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.categoryChip,
                selectedCategory === cat.id && { backgroundColor: cat.color },
              ]}
              onPress={() => setSelectedCategory(cat.id)}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  selectedCategory === cat.id && { color: COLORS.bg },
                ]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Transactions List */}
        <View style={styles.transactionsList}>
          {filteredTransactions.length > 0 ? (
            filteredTransactions.map(tx => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                onDelete={() => handleDeleteTransaction(tx)}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={64} color={COLORS.textSecondary} />
              <Text style={styles.emptyTitle}>Sin transacciones</Text>
              <Text style={styles.emptyText}>
                {searchQuery ? 'No se encontraron resultados' : 'Agrega tu primera transacción'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Add Transaction Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Transacción</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Transaction Type */}
            <Text style={styles.inputLabel}>TIPO</Text>
            <View style={styles.typeSelector}>
              {TRANSACTION_TYPES.map(t => (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.typeButton,
                    newTransaction.type === t.id && styles.typeButtonActive,
                  ]}
                  onPress={() => setNewTransaction(prev => ({ ...prev, type: t.id }))}
                >
                  <Ionicons
                    name={t.icon as any}
                    size={18}
                    color={newTransaction.type === t.id ? COLORS.bg : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.typeButtonText,
                      newTransaction.type === t.id && styles.typeButtonTextActive,
                    ]}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Descripción</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Café, Sueldo..."
              placeholderTextColor={COLORS.textSecondary}
              value={newTransaction.description}
              onChangeText={text => setNewTransaction(prev => ({ ...prev, description: text }))}
            />

            <Text style={styles.inputLabel}>Monto</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={newTransaction.amount}
              onChangeText={text => setNewTransaction(prev => ({ ...prev, amount: text }))}
            />

            <Text style={styles.inputLabel}>Categoría</Text>
            <View style={styles.optionsRow}>
              {CATEGORIES.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryOption,
                    newTransaction.category === cat.id && {
                      backgroundColor: cat.color,
                      borderColor: cat.color,
                    },
                  ]}
                  onPress={() => setNewTransaction(prev => ({ ...prev, category: cat.id as CategoryId }))}
                >
                  <Text
                    style={[
                      styles.categoryOptionText,
                      newTransaction.category === cat.id && { color: COLORS.bg },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>Billetera</Text>
            <View style={styles.optionsRow}>
              {wallets.map(w => (
                <TouchableOpacity
                  key={w.id}
                  style={[
                    styles.walletOption,
                    newTransaction.walletId === w.id && styles.walletOptionActive,
                  ]}
                  onPress={() => setNewTransaction(prev => ({ ...prev, walletId: w.id }))}
                >
                  <Text
                    style={[
                      styles.walletOptionText,
                      newTransaction.walletId === w.id && styles.walletOptionTextActive,
                    ]}
                  >
                    {w.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleAddTransaction}>
              <Text style={styles.submitButtonText}>Registrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  titleText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  categoryFilter: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
    paddingRight: 24,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  transactionsList: {
    gap: 10,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 8,
    marginTop: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  typeButtonActive: {
    backgroundColor: COLORS.accentAmber,
    borderColor: COLORS.accentAmber,
  },
  typeButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  typeButtonTextActive: {
    color: COLORS.bg,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  categoryOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  walletOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  walletOptionActive: {
    backgroundColor: COLORS.accentGreen,
    borderColor: COLORS.accentGreen,
  },
  walletOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  walletOptionTextActive: {
    color: COLORS.bg,
  },
  submitButton: {
    backgroundColor: COLORS.accentAmber,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginTop: 28,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.bg,
  },
});