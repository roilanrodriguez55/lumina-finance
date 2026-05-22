import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ScrollView,
  Animated,
  Easing,
  Dimensions,
  PanResponder,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, CATEGORIES } from '../utils/theme';
import { CategoryId, TransactionType } from '../types';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const CLOSE_THRESHOLD = 120;

const TRANSACTION_TYPES: { id: TransactionType; label: string; icon: string }[] = [
  { id: 'expense', label: 'Gasto', icon: 'arrow-down' },
  { id: 'income', label: 'Ingreso', icon: 'arrow-up' },
  { id: 'transfer', label: 'Transferencia', icon: 'swap-horizontal' },
];

interface AddTransactionModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({ visible, onClose }) => {
  const { wallets, addTransaction } = useApp();
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const panY = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 10 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => panY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > CLOSE_THRESHOLD || g.vy > 0.5) {
          Animated.timing(panY, {
            toValue: SCREEN_HEIGHT,
            duration: 250,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }).start(onClose);
        } else {
          Animated.spring(panY, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 8,
          }).start();
        }
      },
    })
  ).current;

  useEffect(() => {
    if (visible) {
      panY.setValue(0);
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      overlayOpacity.setValue(0);
      slideAnim.setValue(SCREEN_HEIGHT);
      panY.setValue(0);
    }
  }, [visible]);

  const contentTranslateY = Animated.add(slideAnim, panY);
  const overlayPanOpacity = panY.interpolate({
    inputRange: [0, SCREEN_HEIGHT * 0.3],
    outputRange: [0, -1],
    extrapolate: 'clamp',
  });
  const totalOpacity = Animated.add(overlayOpacity, overlayPanOpacity);

  const [newTransaction, setNewTransaction] = useState({
    description: '',
    amount: '',
    category: 'ocio' as CategoryId,
    type: 'expense' as TransactionType,
    walletId: wallets[0]?.id || '',
    targetWalletId: '',
  });

  const handleAdd = async () => {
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
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={true}
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.overlay, { opacity: totalOpacity }]}>
        <Animated.View style={[styles.content, { transform: [{ translateY: contentTranslateY }] }]}>
          <View {...panResponder.panHandlers} style={styles.dragZone}>
            <View style={styles.dragHandle} />
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Nueva Transacción</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>TIPO</Text>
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

            <Text style={styles.label}>Descripción</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Café, Sueldo..."
              placeholderTextColor={COLORS.textSecondary}
              value={newTransaction.description}
              onChangeText={text => setNewTransaction(prev => ({ ...prev, description: text }))}
            />

            <Text style={styles.label}>Monto</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={newTransaction.amount}
              onChangeText={text => setNewTransaction(prev => ({ ...prev, amount: text }))}
            />

            <Text style={styles.label}>Categoría</Text>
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

            <Text style={styles.label}>Billetera</Text>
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

            <TouchableOpacity style={styles.submitButton} onPress={handleAdd}>
              <Text style={styles.submitButtonText}>Registrar</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  dragZone: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  label: {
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
