import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { GlassCard, Toast } from '../../components';
import { COLORS, CATEGORIES, formatCurrency, EXCHANGE_RATES } from '../../utils/theme';

const { width } = Dimensions.get('window');

export const ReportsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { transactions, wallets, toastMessage } = useApp();

  const totalNetWorth = useMemo(() => {
    return wallets.reduce((acc, w) => acc + w.balance * (EXCHANGE_RATES[w.currency] || 1), 0);
  }, [wallets]);

  const income = useMemo(() => {
    return transactions
      .filter(t => t.amount > 0)
      .reduce((acc, t) => acc + t.amount, 0);
  }, [transactions]);

  const expenses = useMemo(() => {
    return transactions
      .filter(t => t.amount < 0)
      .reduce((acc, t) => acc + Math.abs(t.amount), 0);
  }, [transactions]);
  const balance = income - expenses;

  const expensesByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    transactions.forEach(tx => {
      if (tx.amount < 0) {
        const cat = tx.category;
        const wallet = wallets.find(w => w.id === tx.walletId);
        const txAmountInUSD = Math.abs(tx.amount) * (EXCHANGE_RATES[wallet?.currency as keyof typeof EXCHANGE_RATES] || 1);
        map[cat] = (map[cat] || 0) + txAmountInUSD;
      }
    });

    return Object.entries(map)
      .map(([category, amount]) => {
        const catData = CATEGORIES.find(c => c.id === category);
        return {
          category,
          name: catData?.name || category,
          color: catData?.color || COLORS.textSecondary,
          amount,
          percentage: (amount / (expenses || 1)) * 100,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, wallets, expenses]);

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
          <Text style={styles.titleText}>Reportes</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <GlassCard style={styles.summaryCard}>
            <Ionicons name="trending-up" size={24} color={COLORS.accentGreen} />
            <Text style={styles.summaryLabel}>INGRESOS</Text>
            <Text style={[styles.summaryValue, { color: COLORS.accentGreen }]}>
              {formatCurrency(income)}
            </Text>
          </GlassCard>

          <GlassCard style={styles.summaryCard}>
            <Ionicons name="trending-down" size={24} color="#F87171" />
            <Text style={styles.summaryLabel}>GASTOS</Text>
            <Text style={[styles.summaryValue, { color: '#F87171' }]}>
              {formatCurrency(expenses)}
            </Text>
          </GlassCard>
        </View>

        <GlassCard style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>BALANCE NETO</Text>
          <Text style={[styles.balanceValue, { color: balance >= 0 ? COLORS.accentGreen : '#F87171' }]}>
            {formatCurrency(balance)}
          </Text>
          <View style={styles.netWorthRow}>
            <Text style={styles.netWorthLabel}>Patrimonio total</Text>
            <Text style={styles.netWorthValue}>{formatCurrency(totalNetWorth)}</Text>
          </View>
        </GlassCard>

        {/* Expenses by Category */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>GASTOS POR CATEGORÍA</Text>

          {expensesByCategory.length > 0 ? (
            <>
              {/* Bar Chart */}
              <View style={styles.chartContainer}>
                {expensesByCategory.slice(0, 6).map((item, index) => (
                  <View key={item.category} style={styles.chartRow}>
                    <View style={styles.chartLabel}>
                      <View style={[styles.colorDot, { backgroundColor: item.color }]} />
                      <Text style={styles.chartLabelText}>{item.name}</Text>
                    </View>
                    <View style={styles.chartBarContainer}>
                      <View
                        style={[
                          styles.chartBar,
                          { width: `${item.percentage}%`, backgroundColor: item.color },
                        ]}
                      />
                    </View>
                    <Text style={styles.chartAmount}>{formatCurrency(item.amount)}</Text>
                  </View>
                ))}
              </View>

              {/* Category Cards */}
              <View style={styles.categoryCards}>
                {expensesByCategory.map(item => (
                  <View key={item.category} style={styles.categoryCard}>
                    <View style={[styles.categoryColorBar, { backgroundColor: item.color }]} />
                    <View style={styles.categoryInfo}>
                      <Text style={styles.categoryName}>{item.name}</Text>
                      <Text style={styles.categoryPercentage}>
                        {Math.round(item.percentage)}%
                      </Text>
                    </View>
                    <Text style={styles.categoryAmount}>{formatCurrency(item.amount)}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="pie-chart-outline" size={48} color={COLORS.textSecondary} />
              <Text style={styles.emptyText}>Sin datos de gastos</Text>
            </View>
          )}
        </View>

        {/* Transaction Stats */}
        <GlassCard style={styles.statsCard}>
          <Text style={styles.statsTitle}>ESTADÍSTICAS</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{transactions.length}</Text>
              <Text style={styles.statLabel}>Transacciones</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{wallets.length}</Text>
              <Text style={styles.statLabel}>Billeteras</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {transactions.length > 0
                  ? formatCurrency(Math.abs(balance) / transactions.length)
                  : '$0'}
              </Text>
              <Text style={styles.statLabel}>Promedio</Text>
            </View>
          </View>
        </GlassCard>
      </ScrollView>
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
  summaryGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginTop: 12,
    marginBottom: 8,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  balanceCard: {
    alignItems: 'center',
    paddingVertical: 28,
    marginBottom: 24,
  },
  balanceLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 8,
  },
  balanceValue: {
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  netWorthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  netWorthLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  netWorthValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 3,
    marginBottom: 16,
  },
  chartContainer: {
    marginBottom: 20,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  chartLabel: {
    width: 100,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  chartLabelText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  chartBarContainer: {
    flex: 1,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 6,
    overflow: 'hidden',
    marginHorizontal: 12,
  },
  chartBar: {
    height: '100%',
    borderRadius: 6,
  },
  chartAmount: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    minWidth: 70,
    textAlign: 'right',
  },
  categoryCards: {
    gap: 10,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    overflow: 'hidden',
  },
  categoryColorBar: {
    width: 4,
    height: 60,
  },
  categoryInfo: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  categoryPercentage: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  categoryAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    paddingRight: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 12,
  },
  statsCard: {
    padding: 20,
  },
  statsTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});