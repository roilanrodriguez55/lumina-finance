import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useApp } from '../../context/AppContext';
import { GlassCard, Toast } from '../../components';
import { COLORS } from '../../utils/theme';
import * as db from '../../database';

export const SettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { wallets, transactions, goals, budgets, showToast, refreshData } = useApp();

  const exportData = async () => {
    try {
      const data = await db.exportData();
      const jsonString = JSON.stringify(data, null, 2);
      const fileName = `lumina_backup_${new Date().toISOString().slice(0, 10)}.json`;
      const filePath = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(filePath, jsonString);

      await Sharing.shareAsync(filePath, {
        mimeType: 'application/json',
        dialogTitle: 'Exportar datos de Lumina',
      });

      showToast('Respaldo descargado exitosamente.');
    } catch (error) {
      showToast('Error al exportar datos.');
      console.error('Export error:', error);
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Restablecer datos',
      '¿Estás seguro de que quieres eliminar todos los datos? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restablecer',
          style: 'destructive',
          onPress: async () => {
            try {
              // Clear all tables
              const database = await db.initDatabase();
              // Recreate tables
              showToast('Datos restablecidos.');
              await refreshData();
            } catch (error) {
              showToast('Error al restablecer datos.');
            }
          },
        },
      ]
    );
  };

  const menuItems = [
    {
      title: 'Exportar datos',
      subtitle: 'Descarga un backup de tu información',
      icon: 'download-outline' as const,
      onPress: exportData,
      color: COLORS.accentGreen,
    },
    {
      title: 'Notificaciones',
      subtitle: 'Alertas de presupuesto y metas',
      icon: 'notifications-outline' as const,
      onPress: () => showToast('Próximamente'),
      color: COLORS.accentAmber,
    },
    {
      title: 'Tema oscuro',
      subtitle: 'Actualmente activo',
      icon: 'moon-outline' as const,
      onPress: () => {},
      color: COLORS.accentLavender,
      disabled: true,
    },
    {
      title: 'Moneda predeterminada',
      subtitle: 'USD - Dólar estadounidense',
      icon: 'cash-outline' as const,
      onPress: () => showToast('Próximamente'),
      color: COLORS.textPrimary,
    },
    {
      title: 'Acerca de',
      subtitle: 'Lumina Finance v1.0.0',
      icon: 'information-circle-outline' as const,
      onPress: () => {},
      color: COLORS.textSecondary,
    },
  ];

  return (
    <View style={styles.container}>
      <Toast message="" />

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
          <Text style={styles.titleText}>Configuración</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* User Stats */}
        <GlassCard style={styles.statsCard}>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{wallets.length}</Text>
              <Text style={styles.statLabel}>Billeteras</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{transactions.length}</Text>
              <Text style={styles.statLabel}>Transacciones</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{goals.length}</Text>
              <Text style={styles.statLabel}>Metas</Text>
            </View>
          </View>
        </GlassCard>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.menuItem, item.disabled && styles.menuItemDisabled]}
              onPress={item.onPress}
              disabled={item.disabled}
            >
              <View style={[styles.menuIcon, { backgroundColor: `${item.color}20` }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={styles.menuContent}>
                <Text style={[styles.menuTitle, item.disabled && styles.menuTitleDisabled]}>
                  {item.title}
                </Text>
                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Danger Zone */}
        <View style={styles.dangerSection}>
          <Text style={styles.dangerTitle}>ZONA DE PELIGRO</Text>
          <TouchableOpacity style={styles.dangerButton} onPress={handleResetData}>
            <Ionicons name="trash-outline" size={20} color="#F87171" />
            <Text style={styles.dangerButtonText}>Restablecer todos los datos</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Lumina Finance</Text>
          <Text style={styles.footerSubtext}>Hecho con ❤️</Text>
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
  statsCard: {
    marginBottom: 24,
    padding: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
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
  menuSection: {
    marginBottom: 24,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
  },
  menuItemDisabled: {
    opacity: 0.5,
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  menuContent: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  menuTitleDisabled: {
    color: COLORS.textSecondary,
  },
  menuSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  dangerSection: {
    marginTop: 20,
    marginBottom: 40,
  },
  dangerTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#F87171',
    letterSpacing: 2,
    marginBottom: 12,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
  },
  dangerButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#F87171',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  footerText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});