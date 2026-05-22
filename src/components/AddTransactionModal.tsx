import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Animated,
  Easing,
  Dimensions,
  PanResponder,
  ScrollView,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { COLORS, CATEGORIES } from '../utils/theme';
import { CategoryId, TransactionType } from '../types';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const CLOSE_THRESHOLD = 120;

const EXTRA_COLORS = ['#F97316', '#06B6D4', '#EC4899', '#84CC16', '#8B5CF6', '#14B8A6', '#F43F5E', '#0EA5E9'];

const TRANSACTION_TYPES: { id: TransactionType; label: string; icon: string }[] = [
  { id: 'expense', label: 'Gasto', icon: 'arrow-down' },
  { id: 'income', label: 'Ingreso', icon: 'arrow-up' },
  { id: 'transfer', label: 'Transferencia', icon: 'swap-horizontal' },
];

interface FieldErrors {
  description?: string;
  amount?: string;
  sourceWalletId?: string;
  targetWalletId?: string;
}

interface WalletSelectorProps {
  selected: string;
  wallets: { id: string; name: string }[];
  onSelect: (id: string) => void;
  label: string;
}

const WalletSelector: React.FC<WalletSelectorProps> = ({ selected, wallets, onSelect, label }) => (
  <View>
    <Text style={styles.label}>{label}</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.walletRow}>
      {wallets.length === 0 && (
        <Text style={styles.emptyWalletText}>No hay billeteras disponibles</Text>
      )}
        {wallets.map(w => (
          <TouchableOpacity
            key={w.id}
            style={[styles.optionButton, selected === w.id && styles.optionButtonActive]}
            onPress={() => onSelect(w.id)}
          >
            <Text style={[styles.optionText, selected === w.id && styles.optionTextActive]}>
              {w.name}
            </Text>
          </TouchableOpacity>
        ))}
    </ScrollView>
  </View>
);

interface CategoryPickerProps {
  selected: string;
  onSelect: (id: string) => void;
}

const CategoryPicker: React.FC<CategoryPickerProps> = ({ selected, onSelect }) => {
  const [customCategories, setCustomCategories] = useState<{ id: string; name: string; color: string }[]>([]);
  const [showInput, setShowInput] = useState(false);
  const [newName, setNewName] = useState('');

  const allCategories = useMemo(() => {
    const defaults = CATEGORIES.map(c => ({ id: c.id, name: c.name, color: c.color }));
    return [...defaults, ...customCategories];
  }, [customCategories]);

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const id = `custom_${Date.now()}`;
    const color = EXTRA_COLORS[customCategories.length % EXTRA_COLORS.length];
    setCustomCategories(prev => [...prev, { id, name: trimmed, color }]);
    setNewName('');
    setShowInput(false);
  };

  return (
    <View>
      <Text style={styles.label}>CATEGORÍA</Text>
      <View style={styles.categoryRow}>
        {allCategories.map(cat => {
          const isSelected = selected === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.optionButton,
                isSelected && styles.optionButtonActive,
              ]}
              onPress={() => onSelect(cat.id)}
            >
              <Text style={[styles.optionText, isSelected && styles.optionTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          );
        })}
        {!showInput && (
          <TouchableOpacity style={styles.addCategoryButton} onPress={() => setShowInput(true)}>
            <Ionicons name="add" size={18} color={COLORS.accentAmber} />
          </TouchableOpacity>
        )}
      </View>
      {showInput && (
        <View style={styles.addCategoryRow}>
          <TextInput
            style={styles.addCategoryInput}
            placeholder="Nueva categoría"
            placeholderTextColor={COLORS.textSecondary}
            value={newName}
            onChangeText={setNewName}
            onSubmitEditing={handleAdd}
            autoFocus
          />
          <TouchableOpacity style={styles.addCategoryConfirm} onPress={handleAdd}>
            <Ionicons name="checkmark" size={20} color={COLORS.bg} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addCategoryCancel} onPress={() => { setShowInput(false); setNewName(''); }}>
            <Ionicons name="close" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

interface AddTransactionModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({ visible, onClose }) => {
  const { wallets, addTransaction, addTransfer, showToast } = useApp();
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const panY = useRef(new Animated.Value(0)).current;
  const isClosing = useRef(false);

  const dismissWithAnimation = React.useCallback(() => {
    if (isClosing.current) return;
    isClosing.current = true;
    Animated.parallel([
      Animated.timing(panY, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      isClosing.current = false;
      onClose();
    });
  }, [onClose, panY, overlayOpacity]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => g.dy > 10 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => panY.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > CLOSE_THRESHOLD || g.vy > 0.5) {
          isClosing.current = true;
          Animated.parallel([
            Animated.timing(panY, {
              toValue: SCREEN_HEIGHT,
              duration: 250,
              easing: Easing.in(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(overlayOpacity, {
              toValue: 0,
              duration: 250,
              useNativeDriver: true,
            }),
          ]).start(() => {
            isClosing.current = false;
            onClose();
          });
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

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [descHeight, setDescHeight] = useState(80);
  const [type, setType] = useState<TransactionType>('expense');
  const [walletId, setWalletId] = useState(wallets[0]?.id || '');
  const [targetWalletId, setTargetWalletId] = useState('');
  const [category, setCategory] = useState('ocio');
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (wallets.length > 0 && !walletId) {
      setWalletId(wallets[0].id);
    }
  }, [wallets]);

  const clearError = (field: keyof FieldErrors) => {
    setErrors(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleAdd = async () => {
    const errs: FieldErrors = {};
    const parsedAmount = parseFloat(amount);

    if (!description.trim()) errs.description = 'Ingresa una descripción';
    if (isNaN(parsedAmount) || parsedAmount <= 0) errs.amount = 'Ingresa un monto válido';
    if (!walletId) errs.sourceWalletId = 'Selecciona una billetera';
    if (type === 'transfer') {
      if (!targetWalletId) errs.targetWalletId = 'Selecciona la billetera destino';
      if (targetWalletId && targetWalletId === walletId) errs.targetWalletId = 'Debe ser distinta a la origen';
    }

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    try {
      const date = new Date().toISOString();

      if (type === 'transfer') {
        await addTransfer({
          sourceWalletId: walletId,
          targetWalletId,
          amount: parsedAmount,
          description: description.trim(),
          category: category as CategoryId,
          date,
        });
      } else {
        await addTransaction({
          description: description.trim(),
          amount: type === 'expense' ? -parsedAmount : parsedAmount,
          category: category as CategoryId,
          date,
          walletId,
          type,
        });
      }

      setAmount('');
      setDescription('');
      setDescHeight(80);
      setErrors({});
      onClose();
    } catch (e) {
      console.error('Error creating transaction:', e);
      showToast('Error al crear la transacción');
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent={true}
      onRequestClose={dismissWithAnimation}
    >
      <View style={styles.modalContainer}>
        <Pressable style={styles.overlayPressable} onPress={dismissWithAnimation}>
          <Animated.View
            pointerEvents="none"
            style={[styles.overlayBg, { opacity: totalOpacity }]}
          />
        </Pressable>

        <Animated.View style={[styles.content, { transform: [{ translateY: contentTranslateY }] }]}>
          <View {...panResponder.panHandlers} style={styles.dragZone}>
            <View style={styles.dragHandle} />
          </View>

          <View style={styles.header}>
            <Text style={styles.title}>Nueva Transacción</Text>
            <TouchableOpacity onPress={dismissWithAnimation}>
              <Ionicons name="close" size={24} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={styles.scrollFormContent}>
            <Text style={styles.label}>TIPO</Text>
            <View style={styles.typeRow}>
              {TRANSACTION_TYPES.map(t => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.typeButton, type === t.id && styles.typeButtonActive]}
                  onPress={() => { setType(t.id); clearError('sourceWalletId'); clearError('targetWalletId'); }}
                >
                  <Ionicons
                    name={t.icon as any}
                    size={20}
                    color={type === t.id ? COLORS.bg : COLORS.textSecondary}
                  />
                  <Text style={[styles.typeButtonText, type === t.id && styles.typeButtonTextActive]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>MONTO</Text>
            <View>
              <TextInput
                style={[styles.input, styles.amountInput, errors.amount && styles.inputError]}
                placeholder="0.00"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="numeric"
                value={amount}
                onChangeText={v => { setAmount(v); clearError('amount'); }}
              />
              {errors.amount && <Text style={styles.errorText}>{errors.amount}</Text>}
            </View>

            <Text style={styles.label}>DESCRIPCIÓN</Text>
            <View>
              <TextInput
                style={[styles.input, styles.descInput, { height: Math.max(80, descHeight) }, errors.description && styles.inputError]}
                placeholder="Ej: Café, Sueldo..."
                placeholderTextColor={COLORS.textSecondary}
                multiline
                textAlignVertical="top"
                value={description}
                onChangeText={v => { setDescription(v); clearError('description'); }}
                onContentSizeChange={e => setDescHeight(Math.min(e.nativeEvent.contentSize.height, 120))}
              />
              {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
            </View>

            <WalletSelector
              selected={walletId}
              wallets={wallets}
              onSelect={id => { setWalletId(id); clearError('sourceWalletId'); clearError('targetWalletId'); }}
              label={type === 'transfer' ? 'DESDE' : 'BILLETERA'}
            />
            {errors.sourceWalletId && <Text style={styles.errorText}>{errors.sourceWalletId}</Text>}

            {type === 'transfer' && (
              <>
                <WalletSelector
                  selected={targetWalletId}
                  wallets={wallets.filter(w => w.id !== walletId)}
                  onSelect={id => { setTargetWalletId(id); clearError('targetWalletId'); }}
                  label="HACIA"
                />
                {errors.targetWalletId && <Text style={styles.errorText}>{errors.targetWalletId}</Text>}
              </>
            )}

            <CategoryPicker selected={category} onSelect={setCategory} />

            <TouchableOpacity style={styles.submitButton} onPress={handleAdd}>
              <Text style={styles.submitButtonText}>Registrar</Text>
            </TouchableOpacity>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlayPressable: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  overlayBg: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  content: {
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '90%',
    zIndex: 2,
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
    marginBottom: 20,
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
    marginTop: 14,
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
  inputError: {
    borderColor: '#F87171',
  },
  amountInput: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingVertical: 20,
  },
  descInput: {
    paddingTop: 16,
  },
  errorText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
    marginLeft: 4,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 10,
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
  walletRow: {
    flexDirection: 'row',
    gap: 10,
    paddingRight: 24,
  },
  scrollFormContent: {
    paddingBottom: 20,
  },
  emptyWalletText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  optionButtonActive: {
    backgroundColor: COLORS.accentAmber,
    borderColor: COLORS.accentAmber,
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  optionTextActive: {
    color: COLORS.bg,
  },
  addCategoryButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  addCategoryInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  addCategoryConfirm: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.accentGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCategoryCancel: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    backgroundColor: COLORS.accentAmber,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    marginTop: 24,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.bg,
  },
});
