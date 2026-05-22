import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, CATEGORIES } from '../utils/theme';
import { Transaction } from '../types';

interface TransactionItemProps {
  transaction: Transaction;
  onDelete?: () => void;
}

const getCategoryIcon = (category: string): keyof typeof Ionicons.glyphMap => {
  const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
    comida: 'restaurant',
    transporte: 'car',
    ocio: 'cafe',
    shopping: 'cart',
    salud: 'heart',
    servicios: 'flash',
  };
  return icons[category] || 'help-circle';
};

export const TransactionItem: React.FC<TransactionItemProps> = ({ transaction, onDelete }) => {
  const categoryData = CATEGORIES.find(c => c.id === transaction.category);
  const isExpense = transaction.amount < 0;

  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { backgroundColor: `${categoryData?.color}20` }]}>
        <Ionicons
          name={getCategoryIcon(transaction.category)}
          size={22}
          color={categoryData?.color || COLORS.textPrimary}
        />
      </View>

      <View style={styles.details}>
        <Text style={styles.description}>{transaction.description}</Text>
        <Text style={styles.category}>{categoryData?.name || transaction.category}</Text>
      </View>

      <View style={styles.amountContainer}>
        <Text style={[styles.amount, { color: isExpense ? '#F87171' : COLORS.accentGreen }]}>
          {isExpense ? '-' : '+'}
          {Math.abs(transaction.amount).toLocaleString('es-US', { minimumFractionDigits: 2 })}
        </Text>
        <Text style={styles.date}>
          {new Date(transaction.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
        </Text>
      </View>

      {onDelete && (
        <TouchableOpacity style={styles.deleteButton} onPress={onDelete}>
          <Ionicons name="trash-outline" size={18} color="#F87171" />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 20,
    marginBottom: 10,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  details: {
    flex: 1,
  },
  description: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  category: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  amountContainer: {
    alignItems: 'flex-end',
    marginLeft: 10,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  date: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  deleteButton: {
    marginLeft: 12,
    padding: 6,
  },
});