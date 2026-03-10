import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { Colors, Shadow } from '../../constants/theme';
import { Button, Card, Input } from '../../components/UI';

export default function AdminTabScreen() {
  const router = useRouter();
  const { token, admin, login, signup, logout, isLoading } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password || (mode === 'signup' && !username)) {
      Alert.alert('Validation', 'Please fill in all fields');
      return;
    }
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await signup(email, username, password);
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Authentication failed');
    }
  };

  // Logged in — show dashboard navigation
  if (token && admin) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Profile card */}
        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {admin.username?.charAt(0).toUpperCase() || 'A'}
            </Text>
          </View>
          <Text style={styles.adminName}>{admin.username}</Text>
          <Text style={styles.adminEmail}>{admin.email}</Text>
          <View style={styles.adminBadge}>
            <Ionicons name="shield-checkmark" size={14} color={Colors.primary} />
            <Text style={styles.adminBadgeText}>Administrator</Text>
          </View>
        </Card>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Dashboard</Text>

        {[
          { label: 'Analytics & Metrics', icon: 'bar-chart', route: '/admin/metrics' as const },
          { label: 'Manage Products', icon: 'cube', route: '/admin/products' as const },
          { label: 'Transactions', icon: 'receipt', route: '/admin/transactions' as const },
        ].map((item) => (
          <TouchableOpacity
            key={item.route}
            style={styles.menuItem}
            onPress={() => router.push(item.route)}
            activeOpacity={0.85}
          >
            <View style={styles.menuIcon}>
              <Ionicons name={item.icon as any} size={22} color={Colors.primary} />
            </View>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={Colors.gray} />
          </TouchableOpacity>
        ))}

        <Button
          title="Logout"
          variant="danger"
          onPress={() => {
            console.log('[Dashboard] Logout button pressed');
            if (Platform.OS === 'web') {
              if (confirm('Are you sure you want to logout?')) {
                console.log('[Dashboard] Logout confirmed (web)');
                logout();
              } else {
                console.log('[Dashboard] Logout cancelled (web)');
              }
            } else {
              Alert.alert('Logout', 'Are you sure you want to logout?', [
                { text: 'Cancel', style: 'cancel', onPress: () => console.log('[Dashboard] Logout cancelled') },
                {
                  text: 'Logout', style: 'destructive', onPress: () => {
                    console.log('[Dashboard] Logout confirmed');
                    logout();
                  }
                },
              ]);
            }
          }}
          style={{ marginTop: 24 }}
          fullWidth
        />
      </ScrollView>
    );
  }

  // Not logged in — show auth form
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.authContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.authHeader}>
          <View style={styles.authLogo}>
            <Ionicons name="shield-checkmark" size={40} color={Colors.white} />
          </View>
          <Text style={styles.authTitle}>Admin Portal</Text>
          <Text style={styles.authSub}>Sign in to manage your SmartCart store</Text>
        </View>

        <Card style={styles.formCard}>
          {/* Toggle */}
          <View style={styles.toggle}>
            {(['login', 'signup'] as const).map((m) => (
              <TouchableOpacity
                key={m}
                style={[styles.toggleBtn, mode === m && styles.toggleActive]}
                onPress={() => setMode(m)}
              >
                <Text style={[styles.toggleText, mode === m && styles.toggleActiveText]}>
                  {m === 'login' ? 'Sign In' : 'Sign Up'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Input label="Email" placeholder="admin@example.com" value={email}
            onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />

          {mode === 'signup' && (
            <Input label="Username" placeholder="admin_user" value={username}
              onChangeText={setUsername} autoCapitalize="none" />
          )}

          <Input
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPw}
            right={
              <TouchableOpacity onPress={() => setShowPw(p => !p)}>
                <Ionicons name={showPw ? 'eye-off' : 'eye'} size={20} color={Colors.gray} />
              </TouchableOpacity>
            }
          />

          <Button
            title={mode === 'login' ? 'Sign In' : 'Create Account'}
            onPress={handleSubmit}
            loading={isLoading}
            fullWidth
            style={{ marginTop: 8 }}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 14, paddingBottom: 40 },
  authContent: { padding: 16, paddingBottom: 40 },
  profileCard: {
    alignItems: 'center', padding: 24, marginBottom: 20,
  },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { color: Colors.white, fontSize: 28, fontWeight: '700' },
  adminName: { fontSize: 20, fontWeight: '700', color: Colors.dark },
  adminEmail: { fontSize: 14, color: Colors.gray, marginTop: 2 },
  adminBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    marginTop: 8, backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  adminBadgeText: { fontSize: 12, color: Colors.primary, fontWeight: '600' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.dark, marginBottom: 10 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.white, borderRadius: 14,
    padding: 14, marginBottom: 8,
    ...Shadow.card,
  },
  menuIcon: {
    width: 42, height: 42, borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: Colors.dark },
  authHeader: { alignItems: 'center', paddingVertical: 32 },
  authLogo: {
    width: 80, height: 80, borderRadius: 24,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, ...Shadow.modal,
  },
  authTitle: { fontSize: 26, fontWeight: '800', color: Colors.dark },
  authSub: { fontSize: 14, color: Colors.gray, marginTop: 4 },
  formCard: { padding: 18 },
  toggle: {
    flexDirection: 'row',
    backgroundColor: Colors.lightGray,
    borderRadius: 10, padding: 4,
    marginBottom: 16,
  },
  toggleBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  toggleActive: { backgroundColor: Colors.white, ...Shadow.card },
  toggleText: { fontSize: 14, color: Colors.gray, fontWeight: '500' },
  toggleActiveText: { color: Colors.primary, fontWeight: '700' },
});
