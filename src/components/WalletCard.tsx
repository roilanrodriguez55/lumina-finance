import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EXCHANGE_RATES, formatCurrency, COLORS } from '../utils/theme';
import { Wallet } from '../types';

interface WalletCardProps {
  wallet: Wallet;
  onPress?: () => void;
  style?: ViewStyle;
}

export const WalletCard: React.FC<WalletCardProps> = ({ wallet, onPress, style }) => {
  const isCrypto = wallet.type === 'crypto';
  const usdValue = wallet.balance * (EXCHANGE_RATES[wallet.currency] || 1);

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: `${wallet.color}15` }, style]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons
            name={isCrypto ? 'logo-bitcoin' : 'card'}
            size={22}
            color={wallet.color}
          />
        </View>
        <Text style={styles.type}>{wallet.type.toUpperCase()}</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.name}>{wallet.name}</Text>
        <Text style={styles.balance}>
          {wallet.currency} {wallet.balance.toLocaleString()}
        </Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.usdValue}>
          ≈ {formatCurrency(usdValue)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 180,
    height: 160,
    borderRadius: 32,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'space-between',
    marginRight: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  type: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
  },
  content: {
    marginVertical: 12,
  },
  name: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 6,
  },
  balance: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  footer: {
    opacity: 0.5,
  },
  usdValue: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
  },
});