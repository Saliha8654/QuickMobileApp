import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Colors, Shadow } from '../constants/theme';

// ─── Button ─────────────────────────────────────────────────────────────────
interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export function Button({
  title, onPress, variant = 'primary', loading, disabled, style, textStyle, icon, fullWidth,
}: ButtonProps) {
  const bgColors = {
    primary: Colors.primary,
    secondary: Colors.lightGray,
    danger: Colors.danger,
    ghost: 'transparent',
  };
  const txtColors = {
    primary: Colors.white,
    secondary: Colors.dark,
    danger: Colors.white,
    ghost: Colors.primary,
  };

  return (
    <TouchableOpacity
      onPress={() => {
        console.log(`[Button] "${title}" pressed`);
        if (onPress) onPress();
      }}
      disabled={disabled || loading}
      activeOpacity={0.82}
      style={[
        styles.btn,
        { backgroundColor: bgColors[variant] },
        fullWidth && { width: '100%' },
        (disabled || loading) && { opacity: 0.55 },
        variant === 'ghost' && { borderWidth: 1.5, borderColor: Colors.primary },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={txtColors[variant]} size="small" />
      ) : (
        <View style={styles.btnInner}>
          {icon && <View style={{ marginRight: 6 }}>{icon}</View>}
          <Text style={[styles.btnText, { color: txtColors[variant] }, textStyle]}>
            {title}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────────
export function Card({
  children, style,
}: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// ─── Input ───────────────────────────────────────────────────────────────────
interface InputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  style?: StyleProp<ViewStyle>;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  editable?: boolean;
  right?: React.ReactNode;
}

export function Input({
  label, placeholder, value, onChangeText, secureTextEntry,
  keyboardType = 'default', style, multiline, autoCapitalize, editable = true, right,
}: InputProps) {
  return (
    <View style={[styles.inputWrap, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={styles.inputRow}>
        <TextInput
          style={[
            styles.input,
            multiline ? { height: 80, textAlignVertical: 'top' } : null,
            right ? { flex: 1 } : null
          ]}
          placeholder={placeholder}
          placeholderTextColor={Colors.gray}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          multiline={multiline}
          autoCapitalize={autoCapitalize ?? 'sentences'}
          editable={editable}
        />
        {right && <View style={styles.inputRight}>{right}</View>}
      </View>
    </View>
  );
}

// ─── Badge ───────────────────────────────────────────────────────────────────
export function Badge({ count, color = Colors.danger }: { count: number; color?: string }) {
  if (!count) return null;
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

// ─── Section Header ──────────────────────────────────────────────────────────
export function SectionHeader({ title, action, onAction }: {
  title: string; action?: string; onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={onAction}>
          <Text style={styles.sectionAction}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, subtitle }: {
  icon: string; title: string; subtitle?: string;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}
    </View>
  );
}

// ─── Status Chip ─────────────────────────────────────────────────────────────
export function StatusChip({ label, status }: { label: string; status: 'success' | 'error' | 'warning' | 'info' }) {
  const colors = {
    success: { bg: Colors.accentLight, text: Colors.accent },
    error: { bg: Colors.dangerLight, text: Colors.danger },
    warning: { bg: Colors.warningLight, text: Colors.warning },
    info: { bg: Colors.primaryLight, text: Colors.primary },
  };
  return (
    <View style={[styles.chip, { backgroundColor: colors[status].bg }]}>
      <Text style={[styles.chipText, { color: colors[status].text }]}>{label}</Text>
    </View>
  );
}

// ─── Divider ─────────────────────────────────────────────────────────────────
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  btn: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnInner: { flexDirection: 'row', alignItems: 'center' },
  btnText: { fontSize: 15, fontWeight: '600', letterSpacing: 0.2 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    ...Shadow.card,
  },
  inputWrap: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.dark, marginBottom: 6 },
  inputRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.dark,
    backgroundColor: Colors.white,
    flex: 1,
  },
  inputRight: { marginLeft: 8 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.dark },
  sectionAction: { fontSize: 14, color: Colors.primary, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 17, fontWeight: '600', color: Colors.dark, marginBottom: 4 },
  emptySubtitle: { fontSize: 14, color: Colors.gray, textAlign: 'center', paddingHorizontal: 24 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 8 },
});
