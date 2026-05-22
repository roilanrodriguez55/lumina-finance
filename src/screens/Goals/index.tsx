import React, { useState } from 'react';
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
import { COLORS, formatCurrency } from '../../utils/theme';

const COLORS_OPTIONS = [
  '#C084FC', '#A3E635', '#FBBF24', '#F87171', '#60A5FA', '#F472B6',
];

export const GoalsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { goals, wallets, addGoal, depositToGoal, toastMessage } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<any>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [newGoal, setNewGoal] = useState({
    name: '',
    target: '',
    color: COLORS_OPTIONS[0],
  });

  const handleAddGoal = async () => {
    if (!newGoal.name.trim()) {
      Alert.alert('Error', 'Ingresa un nombre para la meta');
      return;
    }
    const target = parseFloat(newGoal.target);
    if (isNaN(target) || target <= 0) {
      Alert.alert('Error', 'Ingresa un monto objetivo válido');
      return;
    }

    await addGoal({
      name: newGoal.name.trim(),
      target,
      current: 0,
      color: newGoal.color,
      walletId: wallets[0]?.id || '',
      createdAt: new Date().toISOString(),
    });

    setNewGoal({ name: '', target: '', color: COLORS_OPTIONS[0] });
    setShowAddModal(false);
  };

  const handleDeposit = async () => {
    if (!selectedGoal) return;
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Ingresa un monto válido');
      return;
    }

    await depositToGoal(selectedGoal.id, amount, selectedGoal.walletId);
    setDepositAmount('');
    setShowDepositModal(false);
    setSelectedGoal(null);
  };

  const openDepositModal = (goal: any) => {
    setSelectedGoal(goal);
    setShowDepositModal(true);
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
          <Text style={styles.titleText}>Metas de Ahorro</Text>
          <TouchableOpacity onPress={() => setShowAddModal(true)}>
            <Ionicons name="add-circle" size={28} color={COLORS.accentAmber} />
          </TouchableOpacity>
        </View>

        {/* Total Saved */}
        <GlassCard style={styles.totalCard}>
          <View style={styles.totalRow}>
            <View>
              <Text style={styles.totalLabel}>TOTAL AHORRADO</Text>
              <Text style={styles.totalAmount}>
                {formatCurrency(goals.reduce((acc, g) => acc + g.current, 0))}
              </Text>
            </View>
            <View style={styles.targetContainer}>
              <Text style={styles.targetLabel}>OBJETIVO</Text>
              <Text style={styles.targetAmount}>
                {formatCurrency(goals.reduce((acc, g) => acc + g.target, 0))}
              </Text>
            </View>
          </View>
        </GlassCard>

        {/* Goals List */}
        <View style={styles.goalsList}>
          {goals.map(goal => {
            const progress = (goal.current / goal.target) * 100;
            const remaining = goal.target - goal.current;

            return (
              <GlassCard key={goal.id} style={styles.goalCard}>
                <View style={styles.goalHeader}>
                  <View style={[styles.goalIcon, { backgroundColor: `${goal.color}20` }]}>
                    <Ionicons name="flag" size={22} color={goal.color} />
                  </View>
                  <TouchableOpacity
                    style={styles.depositButton}
                    onPress={() => openDepositModal(goal)}
                  >
                    <Ionicons name="add" size={18} color={COLORS.bg} />
                    <Text style={styles.depositButtonText}>Depositar</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.goalName}>{goal.name}</Text>

                <View style={styles.goalAmounts}>
                  <Text style={[styles.goalCurrent, { color: goal.color }]}>
                    {formatCurrency(goal.current)}
                  </Text>
                  <Text style={styles.goalTarget}>
                    de {formatCurrency(goal.target)}
                  </Text>
                </View>

                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.min(progress, 100)}%`, backgroundColor: goal.color },
                      ]}
                    />
                  </View>
                  <Text style={styles.progressText}>{Math.round(progress)}%</Text>
                </View>

                <Text style={styles.remainingText}>
                  {formatCurrency(remaining)} restante
                </Text>
              </GlassCard>
            );
          })}
        </View>

        {goals.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="flag-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>Sin metas</Text>
            <Text style={styles.emptyText}>
              Crea tu primera meta de ahorro
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Goal Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Meta</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Nombre de la meta</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Viaje a Japón"
              placeholderTextColor={COLORS.textSecondary}
              value={newGoal.name}
              onChangeText={text => setNewGoal(prev => ({ ...prev, name: text }))}
            />

            <Text style={styles.inputLabel}>Monto objetivo</Text>
            <TextInput
              style={styles.input}
              placeholder="5000"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={newGoal.target}
              onChangeText={text => setNewGoal(prev => ({ ...prev, target: text }))}
            />

            <Text style={styles.inputLabel}>Color</Text>
            <View style={styles.colorsRow}>
              {COLORS_OPTIONS.map(color => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorOption,
                    { backgroundColor: color },
                    newGoal.color === color && styles.colorOptionSelected,
                  ]}
                  onPress={() => setNewGoal(prev => ({ ...prev, color }))}
                >
                  {newGoal.color === color && (
                    <Ionicons name="checkmark" size={18} color={COLORS.bg} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleAddGoal}>
              <Text style={styles.submitButtonText}>Crear Meta</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Deposit Modal */}
      <Modal
        visible={showDepositModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDepositModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Depositar a Meta</Text>
              <TouchableOpacity onPress={() => setShowDepositModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.depositGoalName}>{selectedGoal?.name}</Text>
            <Text style={styles.depositAvailable}>
              Disponible: {formatCurrency(
                wallets.find(w => w.id === selectedGoal?.walletId)?.balance || 0
              )}
            </Text>

            <Text style={styles.inputLabel}>Monto a depositar</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={depositAmount}
              onChangeText={setDepositAmount}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleDeposit}>
              <Text style={styles.submitButtonText}>Depositar</Text>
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
  totalCard: {
    marginBottom: 24,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  totalAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.accentLavender,
  },
  targetContainer: {
    alignItems: 'flex-end',
  },
  targetLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  targetAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
  },
  goalsList: {
    gap: 16,
  },
  goalCard: {
    padding: 20,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  goalIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  depositButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.accentLavender,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  depositButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.bg,
  },
  goalName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  goalAmounts: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 16,
  },
  goalCurrent: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  goalTarget: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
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
  remainingText: {
    fontSize: 12,
    color: COLORS.textSecondary,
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
    marginBottom: 8,
    marginTop: 16,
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
  colorsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: COLORS.textPrimary,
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
  depositGoalName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.accentLavender,
    marginBottom: 4,
  },
  depositAvailable: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 20,
  },
});