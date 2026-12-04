import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  Modal,
  ScrollView,
  Platform,
} from 'react-native';
import { useTheme } from '../lib/ThemeContext';
import { radius } from '../theme';

export function Card({ children, style }) {
  const { theme, shadow } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderRadius: radius.lg,
          padding: 16,
          borderWidth: 1,
          borderColor: theme.border,
          ...shadow.card,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled,
  loading,
  icon,
  style,
  textStyle,
}) {
  const { theme } = useTheme();

  const bg =
    variant === 'primary'
      ? theme.primary
      : variant === 'ghost'
      ? 'transparent'
      : variant === 'danger'
      ? theme.danger
      : variant === 'soft'
      ? theme.primarySoft
      : theme.surface;

  const fg =
    variant === 'primary' || variant === 'danger'
      ? '#FFFFFF'
      : variant === 'soft'
      ? theme.primary
      : theme.text;

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        {
          borderRadius: radius.md,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          backgroundColor: bg,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          paddingVertical: size === 'sm' ? 9 : size === 'lg' ? 16 : 13,
          paddingHorizontal: size === 'sm' ? 14 : 20,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <Text
          style={[
            {
              color: fg,
              fontWeight: '700',
              fontSize: size === 'sm' ? 13 : 15,
              letterSpacing: 0.2,
            },
            textStyle,
          ]}
        >
          {icon ? `${icon}  ` : ''}
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  style,
  autoFocus,
  secureTextEntry,
  maxLength,
}) {
  const { theme } = useTheme();
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? (
        <Text
          style={{
            fontSize: 12,
            fontWeight: '700',
            color: theme.textMuted,
            marginBottom: 7,
            letterSpacing: 0.3,
          }}
        >
          {label}
        </Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textFaint}
        keyboardType={keyboardType}
        multiline={multiline}
        autoFocus={autoFocus}
        secureTextEntry={secureTextEntry}
        maxLength={maxLength}
        style={{
          backgroundColor: theme.surfaceAlt,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: theme.border,
          paddingHorizontal: 14,
          paddingVertical: Platform.OS === 'ios' ? 14 : 11,
          fontSize: 15,
          color: theme.text,
          ...(multiline ? { height: 84, textAlignVertical: 'top', paddingTop: 12 } : {}),
        }}
      />
    </View>
  );
}

export function Badge({ text, tone = 'neutral' }) {
  const { theme } = useTheme();
  const map = {
    neutral: { bg: theme.surfaceAlt, fg: theme.textMuted },
    success: { bg: theme.successSoft, fg: theme.success },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
    warning: { bg: theme.warningSoft, fg: theme.warning },
    primary: { bg: theme.primarySoft, fg: theme.primary },
  };
  const c = map[tone] || map.neutral;
  return (
    <View style={{ backgroundColor: c.bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill }}>
      <Text style={{ color: c.fg, fontSize: 11, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}

export function EmptyState({ icon, title, subtitle, action }) {
  const { theme } = useTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 28 }}>
      <Text style={{ fontSize: 44, marginBottom: 10 }}>{icon}</Text>
      <Text style={{ fontSize: 16, fontWeight: '700', color: theme.text, textAlign: 'center' }}>{title}</Text>
      {subtitle ? (
        <Text style={{ fontSize: 13, color: theme.textMuted, textAlign: 'center', marginTop: 6, lineHeight: 19 }}>
          {subtitle}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: 18 }}>{action}</View> : null}
    </View>
  );
}

export function Sheet({ visible, onClose, title, children, footer }) {
  const { theme } = useTheme();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingHorizontal: 20,
            paddingTop: 10,
            paddingBottom: Platform.OS === 'ios' ? 34 : 20,
          }}
        >
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: theme.border,
              alignSelf: 'center',
              marginBottom: 12,
            }}
          />
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.text }}>{title}</Text>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: theme.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 18, color: theme.textMuted, fontWeight: '700' }}>✕</Text>
            </Pressable>
          </View>
          <ScrollView
            style={{ maxHeight: 520 }}
            contentContainerStyle={{ paddingBottom: 8 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingTop: 12 }}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  );
}

export function Divider({ style }) {
  const { theme } = useTheme();
  return <View style={[{ height: 1, backgroundColor: theme.border }, style]} />;
}

export function Stat({ label, value, tone }) {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1 }}>
      <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600', letterSpacing: 0.4 }}>
        {String(label).toUpperCase()}
      </Text>
      <Text
        style={{ fontSize: 19, fontWeight: '800', color: tone || theme.text, marginTop: 4 }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </View>
  );
}

export function Segmented({ options, value, onChange }) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: theme.surfaceAlt,
        borderRadius: radius.md,
        padding: 4,
      }}
    >
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={{
              flex: 1,
              paddingVertical: 8,
              alignItems: 'center',
              borderRadius: radius.sm,
              backgroundColor: active ? theme.surface : 'transparent',
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '700',
                color: active ? theme.primary : theme.textMuted,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const styles = StyleSheet.create({});
