import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Animated,
  Easing,
  Dimensions,
  PanResponder,
  Pressable,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { WalletCard, GlassCard, Toast } from '../../components';
import { COLORS, EXCHANGE_RATES, formatCurrency } from '../../utils/theme';
import { Wallet, Currency, WalletType } from '../../types';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const CLOSE_THRESHOLD = 120;

const CURRENCIES: Currency[] = ['USD', 'EUR', 'ETH', 'ARS'];
const WALLET_TYPES: WalletType[] = ['fiat', 'crypto'];

interface FieldErrors {
  name?: string;
}

export const WalletsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { wallets, addWallet, deleteWallet, toastMessage } = useApp();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newWallet, setNewWallet] = useState({
    name: '',
    balance: '',
    currency: 'USD' as Currency,
    type: 'fiat' as WalletType,
    color: COLORS.accentAmber,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [fieldBalance, setFieldBalance] = useState('');
  const [customCurrencies, setCustomCurrencies] = useState<string[]>([]);
  const [showCurrencyInput, setShowCurrencyInput] = useState(false);
  const [newCurrencyName, setNewCurrencyName] = useState('');

  const allCurrencies = [...CURRENCIES, ...customCurrencies];

  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const panY = useRef(new Animated.Value(0)).current;
  const isClosing = useRef(false);

  const contentTranslateY = Animated.add(slideAnim, panY);
  const overlayPanOpacity = panY.interpolate({
    inputRange: [0, SCREEN_HEIGHT * 0.3],
    outputRange: [0, -1],
    extrapolate: 'clamp',
  });
  const totalOpacity = Animated.add(overlayOpacity, overlayPanOpacity);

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
      setShowAddModal(false);
    });
  }, [overlayOpacity, panY]);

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
            setShowAddModal(false);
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
    if (showAddModal) {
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
      setShowCurrencyInput(false);
      setNewCurrencyName('');
    }
  }, [showAddModal]);

  const totalBalance = wallets.reduce(
    (acc, w) => acc + w.balance * (EXCHANGE_RATES[w.currency] || 1),
    0
  );

  const clearError = (field: keyof FieldErrors) => {
    setErrors(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleAddCurrency = () => {
    const trimmed = newCurrencyName.trim().toUpperCase();
    if (!trimmed) return;
    if (allCurrencies.includes(trimmed)) return;
    setCustomCurrencies(prev => [...prev, trimmed]);
    setNewCurrencyName('');
    setShowCurrencyInput(false);
  };

  const handleAddWallet = async () => {
    const errs: FieldErrors = {};
    if (!newWallet.name.trim()) errs.name = 'Ingresa un nombre para la billetera';

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const balance = parseFloat(fieldBalance) || 0;

    await addWallet({
      name: newWallet.name.trim(),
      balance,
      currency: newWallet.currency,
      type: newWallet.type,
      color: newWallet.color,
      createdAt: new Date().toISOString(),
    });

    setNewWallet({
      name: '',
      balance: '',
      currency: 'USD',
      type: 'fiat',
      color: COLORS.accentAmber,
    });
    setFieldBalance('');
    setErrors({});
    setShowCurrencyInput(false);
    setNewCurrencyName('');
    dismissWithAnimation();
  };

  const handleDeleteWallet = (wallet: Wallet) => {
    Alert.alert(
      'Eliminar billetera',
      `¿Estás seguro de eliminar "${wallet.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => deleteWallet(wallet.id),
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
          <Text style={styles.titleText}>Mis Billeteras</Text>
          <TouchableOpacity onPress={() => setShowAddModal(true)}>
            <Ionicons name="add-circle" size={28} color={COLORS.accentAmber} />
          </TouchableOpacity>
        </View>

        {/* Total Balance Card */}
        <GlassCard style={styles.totalCard}>
          <Text style={styles.totalLabel}>TOTAL PATRIMONIO</Text>
          <Text style={styles.totalAmount}>{formatCurrency(totalBalance)}</Text>
          <Text style={styles.totalCount}>{wallets.length} cuentas activas</Text>
        </GlassCard>

        {/* Wallets List */}
        <View style={styles.walletsList}>
          {wallets.map(wallet => (
            <View key={wallet.id} style={styles.walletItem}>
              <WalletCard wallet={wallet} style={{ width: '100%' }} />
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteWallet(wallet)}
              >
                <Ionicons name="trash-outline" size={20} color="#F87171" />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {wallets.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>Sin billeteras</Text>
            <Text style={styles.emptyText}>
              Agrega tu primera billetera para comenzar
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Wallet Modal */}
      <Modal
        visible={showAddModal}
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

          <Animated.View style={[styles.modalContent, { transform: [{ translateY: contentTranslateY }] }]}>
            <View {...panResponder.panHandlers} style={styles.dragZone}>
              <View style={styles.dragHandle} />
            </View>

            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Billetera</Text>
              <TouchableOpacity onPress={dismissWithAnimation}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>NOMBRE</Text>
            <View>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                placeholder="Ej: Efectivo, Binance"
                placeholderTextColor={COLORS.textSecondary}
                value={newWallet.name}
                onChangeText={text => { setNewWallet(prev => ({ ...prev, name: text })); clearError('name'); }}
              />
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            <Text style={styles.inputLabel}>MONEDA</Text>
            <View style={styles.optionsRow}>
              {allCurrencies.map(curr => (
                <TouchableOpacity
                  key={curr}
                  style={[
                    styles.optionButton,
                    newWallet.currency === curr && styles.optionButtonActive,
                  ]}
                  onPress={() => setNewWallet(prev => ({ ...prev, currency: curr as Currency }))}
                >
                  <Text
                    style={[
                      styles.optionText,
                      newWallet.currency === curr && styles.optionTextActive,
                    ]}
                  >
                    {curr}
                  </Text>
                </TouchableOpacity>
              ))}
              {!showCurrencyInput && (
                <TouchableOpacity style={styles.addCurrencyButton} onPress={() => setShowCurrencyInput(true)}>
                  <Ionicons name="add" size={18} color={COLORS.accentAmber} />
                </TouchableOpacity>
              )}
            </View>
            {showCurrencyInput && (
              <View style={styles.addCurrencyRow}>
                <TextInput
                  style={styles.addCurrencyInput}
                  placeholder="Ej: GBP, BRL"
                  placeholderTextColor={COLORS.textSecondary}
                  value={newCurrencyName}
                  onChangeText={setNewCurrencyName}
                  onSubmitEditing={handleAddCurrency}
                  autoFocus
                />
                <TouchableOpacity style={styles.addCurrencyConfirm} onPress={handleAddCurrency}>
                  <Ionicons name="checkmark" size={20} color={COLORS.bg} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.addCurrencyCancel} onPress={() => { setShowCurrencyInput(false); setNewCurrencyName(''); }}>
                  <Ionicons name="close" size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.inputLabel}>TIPO</Text>
            <View style={styles.optionsRow}>
              {WALLET_TYPES.map(type => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.optionButton,
                    newWallet.type === type && styles.optionButtonActive,
                  ]}
                  onPress={() => setNewWallet(prev => ({ ...prev, type }))}
                >
                  <Ionicons
                    name={type === 'fiat' ? 'card' : 'logo-bitcoin'}
                    size={18}
                    color={newWallet.type === type ? COLORS.bg : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.optionText,
                      newWallet.type === type && styles.optionTextActive,
                    ]}
                  >
                    {type === 'fiat' ? 'Fiat' : 'Crypto'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.inputLabel}>SALDO INICIAL</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={fieldBalance}
              onChangeText={setFieldBalance}
            />

            <TouchableOpacity style={styles.submitButton} onPress={handleAddWallet}>
              <Text style={styles.submitButtonText}>Crear Billetera</Text>
            </TouchableOpacity>
          </Animated.View>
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
    marginBottom: 28,
  },
  titleText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  totalCard: {
    marginBottom: 28,
    alignItems: 'center',
    paddingVertical: 28,
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 3,
    marginBottom: 8,
  },
  totalAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  totalCount: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  walletsList: {
    flexDirection: 'column',
    gap: 16,
    alignItems: 'center',
  },
  walletItem: {
    width: '100%',
    maxWidth: 500,
    position: 'relative',
  },
  deleteButton: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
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
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlayPressable: {
    ...StyleSheet.absoluteFill,
  },
  overlayBg: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  modalContent: {
    backgroundColor: COLORS.surfaceSolid,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingBottom: 40,
    maxHeight: '80%',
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
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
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
  errorText: {
    color: '#F87171',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
    marginLeft: 4,
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
  addCurrencyButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCurrencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  addCurrencyInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  addCurrencyConfirm: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.accentGreen,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCurrencyCancel: {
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
    marginTop: 20,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.bg,
  },
});
