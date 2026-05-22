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
import { GlassCard, Toast } from '../../components';
import { COLORS, CATEGORIES, formatCurrency, EXCHANGE_RATES } from '../../utils/theme';
import { CategoryId } from '../../types';

export const BudgetsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { budgets, transactions, wallets, addBudget, deleteBudget, toastMessage } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBudget, setNewBudget] = useState({
    category: 'comida' as CategoryId,
    limit: '',
  });

  const budgetSpentMap = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.forEach(tx => {
      if (tx.amount < 0) {
        const cat = tx.category;
        const wallet = wallets.find(w => w.id === tx.walletId);
        const txAmountInUSD = Math.abs(tx.amount) * (EXCHANGE_RATES[wallet?.currency as keyof typeof EXCHANGE_RATES] || 1);
        map[cat] = (map[cat] || 0) + txAmountInUSD;
      }
    });
    return map;
  }, [transactions, wallets]);

  const handleAddBudget = async () => {
    if (budgets.some(b => b.category === newBudget.category)) {
      Alert.alert('Error', 'Ya existe un presupuesto para esta categoría');
      return;
    }
    const limit = parseFloat(newBudget.limit);
    if (isNaN(limit) || limit <= 0) {
      Alert.alert('Error', 'Ingresa un límite válido');
      return;
    }

    const categoryData = CATEGORIES.find(c => c.id === newBudget.category);
    await addBudget({
      category: newBudget.category,
      limit,
      spent: 0,
      color: categoryData?.color || COLORS.accentAmber,
    });

    setNewBudget({ category: 'comida', limit: '' });
    setShowAddModal(false);
  };

  const handleDeleteBudget = (id: string, categoryName: string) => {
    Alert.alert(
      'Eliminar presupuesto',
      `¿Eliminar el presupuesto de ${categoryName}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => deleteBudget(id) },
      ]
    );
  };

  const getCategoryName = (id: string) => {
    return CATEGORIES.find(c => c.id === id)?.name || id;
  };

  const getCategoryColor = (id: string) => {
    return CATEGORIES.find(c => c.id === id)?.color || COLORS.textSecondary;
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
          <Text style={styles.titleText}>Presupuestos</Text>
          <TouchableOpacity onPress={() => setShowAddModal(true)}>
            <Ionicons name="add-circle" size={28} color={COLORS.accentAmber} />
          </TouchableOpacity>
        </View>

        {/* Summary Card */}
        <GlassCard style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>TOTAL LÍMITE</Text>
              <Text style={styles.summaryValue}>
                {formatCurrency(budgets.reduce((acc, b) => acc + b.limit, 0))}
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>TOTAL GASTADO</Text>
              <Text style={[styles.summaryValue, { color: '#F87171' }]}>
                {formatCurrency(
                  budgets.reduce((acc, b) => acc + (budgetSpentMap[b.category] || 0), 0)
                )}
              </Text>
            </View>
          </View>
        </GlassCard>

        {/* Budgets List */}
        <View style={styles.budgetsList}>
          {budgets.map(budget => {
            const spent = budgetSpentMap[budget.category] || 0;
            const progress = (spent / budget.limit) * 100;
            const isOverBudget = spent > budget.limit;
            const color = getCategoryColor(budget.category);

            return (
              <GlassCard key={budget.id} style={styles.budgetCard}>
                <View style={styles.budgetHeader}>
                  <View style={[styles.budgetIcon, { backgroundColor: `${color}20` }]}>
                    <Ionicons name="wallet" size={22} color={color} />
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteBudget(budget.id, getCategoryName(budget.category))}
                  >
                    <Ionicons name="trash-outline" size={18} color="#F87171" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.budgetCategory}>{getCategoryName(budget.category)}</Text>

                <View style={styles.budgetAmounts}>
                  <Text style={[styles.budgetSpent, { color: isOverBudget ? '#F87171' : COLORS.textPrimary }]}>
                    {formatCurrency(spent)}
                  </Text>
                  <Text style={styles.budgetLimit}>
                    de {formatCurrency(budget.limit)}
                  </Text>
                </View>

                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(progress, 100)}%`,
                          backgroundColor: isOverBudget ? '#F87171' : color,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.progressText, isOverBudget && { color: '#F87171' }]}>
                    {Math.round(progress)}%
                  </Text>
                </View>

                {isOverBudget && (
                  <View style={styles.warningBadge}>
                    <Ionicons name="warning" size={14} color="#F87171" />
                    <Text style={styles.warningText}>
                      Excedido por {formatCurrency(spent - budget.limit)}
                    </Text>
                  </View>
                )}
              </GlassCard>
            );
          })}
        </View>

        {budgets.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="pie-chart-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>Sin presupuestos</Text>
            <Text style={styles.emptyText}>
              Establece límites para tus gastos
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Budget Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nuevo Presupuesto</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Categoría</Text>
            <View style={styles.categoriesGrid}>
              {CATEGORIES.map(cat => {
                const isSelected = newBudget.category === cat.id;
                const isDisabled = budgets.some(b => b.category === cat.id);

                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryOption,
                      { borderColor: cat.color },
                      isSelected && { backgroundColor: cat.color },
                      isDisabled && styles.categoryOptionDisabled,
                    ]}
                    onPress={() => !isDisabled && setNewBudget(prev => ({ ...prev, category: cat.id }))}
                    disabled={isDisabled}
                  >
                    <Text
                      style={[
                        styles.categoryOptionText,
                        isSelected && { color: COLORS.bg },
                        isDisabled && { color: COLORS.textSecondary },
                      ]}
                    >
                      {cat.name}
                    </Text>
                    {isDisabled && (
                      <Text style={styles.categoryExistsText}>(existente)</Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.inputLabel}>Límite mensual (USD)</Text>
            <TextInput
              style={styles.input}
              placeholder="500"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={newBudget.limit}
              onChangeText={text => setNewBudget(prev => ({ ...prev, limit: text }))}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleAddBudget}>
              <Text style={styles.submitButtonText}>Crear Presupuesto</Text>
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
  summaryCard: {
    marginBottom: 24,
  },
  summaryRow: {
    flexDirection: 'row',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 16,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.accentGreen,
  },
  budgetsList: {
    gap: 16,
  },
  budgetCard: {
    padding: 20,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  budgetIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  budgetCategory: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  budgetAmounts: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 16,
  },
  budgetSpent: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  budgetLimit: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    minWidth: 40,
    textAlign: 'right',
  },
  warningBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  warningText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F87171',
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
    marginBottom: 12,
    marginTop: 16,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 2,
    alignItems: 'center',
    minWidth: 100,
  },
  categoryOptionDisabled: {
    opacity: 0.5,
  },
  categoryOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  categoryExistsText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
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