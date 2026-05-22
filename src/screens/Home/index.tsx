import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { GlassCard, WalletCard, TransactionItem, Toast } from '../../components';
import { COLORS, EXCHANGE_RATES, formatCurrency, CATEGORIES } from '../../utils/theme';

const { width } = Dimensions.get('window');

export const HomeScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { wallets, transactions, goals, budgets, toastMessage, isLoading, refreshData } = useApp();
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const totalNetWorth = useMemo(() => {
    return wallets.reduce((acc, w) => acc + (w.balance * (EXCHANGE_RATES[w.currency] || 1)), 0);
  }, [wallets]);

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

  const totalGoalCurrent = useMemo(() => goals.reduce((acc, g) => acc + g.current, 0), [goals]);
  const totalGoalTarget = useMemo(() => goals.reduce((acc, g) => acc + g.target, 0), [goals]);
  const goalProgress = totalGoalTarget > 0 ? (totalGoalCurrent / totalGoalTarget) * 100 : 0;

  const totalBudgetLimit = useMemo(() => budgets.reduce((acc, b) => acc + b.limit, 0), [budgets]);
  const totalBudgetSpent = useMemo(
    () => budgets.reduce((acc, b) => acc + (budgetSpentMap[b.category] || 0), 0),
    [budgets, budgetSpentMap]
  );
  const budgetProgress = totalBudgetLimit > 0 ? (totalBudgetSpent / totalBudgetLimit) * 100 : 0;

  const recentTransactions = transactions.slice(0, 5);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {toastMessage && <Toast message={toastMessage} />}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.accentAmber}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandText}>LUMINA FINANCE</Text>
            <Text style={styles.titleText}>Resumen Patrimonial</Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => navigation.navigate('Reports')}
            >
              <Ionicons name="pie-chart" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={() => navigation.navigate('Settings')}
            >
              <Ionicons name="settings" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Balance Section */}
        <TouchableOpacity
          style={styles.balanceSection}
          onPress={() => setBalanceVisible(!balanceVisible)}
          activeOpacity={0.9}
        >
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceLabel}>Valor de mercado (USD)</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
          </View>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceAmount} numberOfLines={1} adjustsFontSizeToFit>
              {balanceVisible ? formatCurrency(totalNetWorth) : '••••••'}
            </Text>
            <View style={styles.badge}>
              <Ionicons name="trending-up" size={10} color="#34D399" />
              <Text style={styles.badgeText}>2.4%</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Wallets Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>MIS ACTIVOS</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Wallets')}>
              <Text style={styles.manageText}>GESTIONAR</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.walletsContainer}
          >
            {wallets.map(wallet => (
              <WalletCard
                key={wallet.id}
                wallet={wallet}
                onPress={() => navigation.navigate('Wallets')}
              />
            ))}
            <TouchableOpacity
              style={styles.addWalletButton}
              onPress={() => navigation.navigate('Wallets')}
            >
              <Ionicons name="add" size={28} color={COLORS.accentAmber} />
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Goals and Budgets Grid */}
        <View style={styles.gridRow}>
          {/* Goals Card */}
          <GlassCard style={styles.gridCard}>
            <TouchableOpacity
              style={styles.gridCardContent}
              onPress={() => navigation.navigate('Goals')}
            >
              <View style={styles.gridCardHeader}>
                <Ionicons name="flag" size={20} color="#C084FC" />
                <Text style={styles.gridCardLabel}>AHORRO</Text>
              </View>
              <Text style={styles.gridCardName}>
                {goals.length > 0 ? `${goals.length} metas` : 'Sin metas'}
              </Text>
              <Text style={styles.gridCardValue}>
                {goals.length > 0 ? formatCurrency(totalGoalCurrent) : '$0'}
              </Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(goalProgress, 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {goals.length > 0
                  ? `${formatCurrency(totalGoalCurrent)} de ${formatCurrency(totalGoalTarget)}`
                  : '0%'}
              </Text>
            </TouchableOpacity>
          </GlassCard>

          {/* Budgets Card */}
          <GlassCard style={styles.gridCard}>
            <TouchableOpacity
              style={styles.gridCardContent}
              onPress={() => navigation.navigate('Budgets')}
            >
              <View style={styles.gridCardHeader}>
                <Ionicons name="wallet" size={20} color="#A3E635" />
                <Text style={styles.gridCardLabel}>PRESUPUESTO</Text>
              </View>
              <Text style={styles.gridCardName}>
                {budgets.length > 0 ? `${budgets.length} presupuestos` : 'Sin límites'}
              </Text>
              <Text style={styles.gridCardValue}>
                {budgets.length > 0 ? formatCurrency(totalBudgetSpent) : '$0'}
              </Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(budgetProgress, 100)}%`,
                      backgroundColor: budgetProgress > 100 ? '#F87171' : '#A3E635',
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {budgets.length > 0
                  ? `${formatCurrency(totalBudgetSpent)} de ${formatCurrency(totalBudgetLimit)}`
                  : 'Sin datos'}
              </Text>
            </TouchableOpacity>
          </GlassCard>
        </View>

        {/* Recent Transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>ÚLTIMAS TRANSMISIONES</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Transactions')}>
              <Text style={styles.manageText}>VER TODAS</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.transactionsList}>
            {recentTransactions.length > 0 ? (
              recentTransactions.map(tx => (
                <TransactionItem key={tx.id} transaction={tx} />
              ))
            ) : (
              <Text style={styles.emptyText}>No hay transacciones aún</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 16,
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
    alignItems: 'flex-start',
    marginBottom: 28,
  },
  brandText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 3,
    marginBottom: 4,
  },
  titleText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceSection: {
    marginBottom: 28,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  balanceLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
  },
  balanceAmount: {
    fontSize: 42,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    letterSpacing: -1,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.2)',
    gap: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#34D399',
  },
  section: {
    marginBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 3,
  },
  manageText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.accentAmber,
    letterSpacing: 2,
  },
  walletsContainer: {
    paddingRight: 24,
  },
  addWalletButton: {
    width: 180,
    height: 160,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 28,
  },
  gridCard: {
    flex: 1,
    minHeight: 180,
  },
  gridCardContent: {
    flex: 1,
  },
  gridCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  gridCardLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textSecondary,
    letterSpacing: 2,
  },
  gridCardName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 6,
  },
  gridCardValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 14,
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.accentLavender,
    borderRadius: 4,
  },
  progressText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  transactionsList: {
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: 30,
  },

});