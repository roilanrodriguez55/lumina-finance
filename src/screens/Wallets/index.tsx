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
import { WalletCard, GlassCard, Toast } from '../../components';
import { COLORS, EXCHANGE_RATES, formatCurrency } from '../../utils/theme';
import { Wallet, Currency, WalletType } from '../../types';

const CURRENCIES: Currency[] = ['USD', 'EUR', 'ETH', 'ARS'];
const WALLET_TYPES: WalletType[] = ['fiat', 'crypto'];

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

  const totalBalance = wallets.reduce(
    (acc, w) => acc + w.balance * (EXCHANGE_RATES[w.currency] || 1),
    0
  );

  const handleAddWallet = async () => {
    if (!newWallet.name.trim()) {
      Alert.alert('Error', 'Ingresa un nombre para la billetera');
      return;
    }
    const balance = parseFloat(newWallet.balance) || 0;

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
    setShowAddModal(false);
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
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Billetera</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Nombre</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej: Efectivo, Binance"
              placeholderTextColor={COLORS.textSecondary}
              value={newWallet.name}
              onChangeText={text => setNewWallet(prev => ({ ...prev, name: text }))}
            />

            <Text style={styles.inputLabel}>Saldo inicial</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textSecondary}
              keyboardType="numeric"
              value={newWallet.balance}
              onChangeText={text => setNewWallet(prev => ({ ...prev, balance: text }))}
            />

            <Text style={styles.inputLabel}>Moneda</Text>
            <View style={styles.optionsRow}>
              {CURRENCIES.map(curr => (
                <TouchableOpacity
                  key={curr}
                  style={[
                    styles.optionButton,
                    newWallet.currency === curr && styles.optionButtonActive,
                  ]}
                  onPress={() => setNewWallet(prev => ({ ...prev, currency: curr }))}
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
            </View>

            <Text style={styles.inputLabel}>Tipo</Text>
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

            <TouchableOpacity style={styles.submitButton} onPress={handleAddWallet}>
              <Text style={styles.submitButtonText}>Crear Billetera</Text>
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
    fontSize: 12,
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