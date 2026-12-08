import React, {useState} from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';

import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import {
  loginWithEmailPassword,
  signupWithEmailPassword,
  socialAuth,
} from '../../services/api';
import styles from './AuthScreen.styles';

function mapOnboarding(userData) {
  if (!userData) return undefined;
  return {
    gender: userData.gender || null,
    age: userData.age || 28,
    skin_type: userData.skinType || 'oily',
    routine: userData.routine || 'none',
    sun_exposure: userData.sunExposure || 'less_than_30',
  };
}

export default function AuthScreen({
  initialMode = 'login',
  userData,
  onBack,
  onSwitchToSignUpFlow,
  onContinue,
}) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isSignUp = mode === 'signup';

  const handleSocialPress = async provider => {
    if (submitting) return;
    setErrorMessage('');
    setSubmitting(true);
    try {
      const result = await socialAuth({
        provider,
        idToken: `dev-${provider}-token`,
        onboarding: isSignUp ? mapOnboarding(userData) : undefined,
      });
      onContinue?.({
        method: provider,
        access: result?.access,
        refresh: result?.refresh,
        user: result?.user,
      });
    } catch (err) {
      setErrorMessage(err?.message || `Unable to complete ${provider} sign-in.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrimaryPress = async () => {
    if (submitting) return;
    setErrorMessage('');

    const trimmedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < (isSignUp ? 6 : 1)) {
      setErrorMessage(
        isSignUp
          ? 'Password must be at least 6 characters.'
          : 'Please enter your password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const onboarding = mapOnboarding(userData);
      const result = isSignUp
        ? await signupWithEmailPassword({
            email: trimmedEmail,
            password,
            onboarding,
          })
        : await loginWithEmailPassword({
            email: trimmedEmail,
            password,
          });

      onContinue?.({
        method: 'email',
        mode,
        email: trimmedEmail,
        access: result?.access,
        refresh: result?.refresh,
        user: result?.user,
      });
    } catch (err) {
      setErrorMessage(
        err?.message ||
          (isSignUp ? 'Could not create account.' : 'Invalid email or password.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleMode = () => {
    setErrorMessage('');
    if (mode === 'login' && onSwitchToSignUpFlow) {
      onSwitchToSignUpFlow();
      return;
    }
    setMode(prev => (prev === 'signup' ? 'login' : 'signup'));
  };

  return (
    <LinearGradient colors={colors.gradient} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.contentContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.topBar}>
              <TouchableOpacity onPress={onBack} hitSlop={10} style={styles.iconButton}>
                <Ionicons name="arrow-back" size={26} color={colors.textDark} />
              </TouchableOpacity>

              <Text style={{fontSize: 18, fontWeight: '800', color: colors.textDark}}>
                GlowMate
              </Text>

              <View style={styles.iconButton} />
            </View>

            <Text style={styles.heading}>
              {isSignUp ? 'Create your\naccount' : 'Welcome back\nto GlowMate'}
            </Text>
            <Text style={styles.subtitle}>
              {isSignUp
                ? `Sign up with email and password to save your profile${
                    userData?.gender ? ` (${userData.gender}, ${userData.age} yrs)` : ''
                  }.`
                : 'Log in with your email and password to scan products.'}
            </Text>

            <View style={styles.inputShellEmail}>
              <TextInput
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Email address"
                placeholderTextColor="#9A97B2"
                style={styles.inputEmail}
              />
            </View>

            <View style={[styles.inputShell, {marginTop: 14}]}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                placeholder={isSignUp ? 'Create password (min 6 chars)' : 'Password'}
                placeholderTextColor="#9A97B2"
                style={styles.input}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(prev => !prev)}
                hitSlop={10}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            {errorMessage ? (
              <Text
                style={{
                  marginTop: 12,
                  color: '#C63D3D',
                  fontSize: 14,
                  fontWeight: '600',
                }}>
                {errorMessage}
              </Text>
            ) : null}

            <View style={styles.primaryButtonWrap}>
              <PrimaryButton
                label={
                  submitting
                    ? 'Please wait…'
                    : isSignUp
                      ? 'Sign Up'
                      : 'Log In'
                }
                onPress={handlePrimaryPress}
                showIcon={false}
              />
            </View>

            <TouchableOpacity onPress={handleToggleMode} style={styles.switchWrap}>
              <Text style={styles.switchText}>
                {isSignUp
                  ? 'Already have an account? Log In'
                  : "Don't have an account? Sign Up"}
              </Text>
            </TouchableOpacity>

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>OR</Text>
              <View style={styles.orLine} />
            </View>

            <View style={styles.socialButtonsWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleSocialPress('google')}
                style={styles.socialButton}>
                <Ionicons name="logo-google" size={20} color="#DB4437" />
                <Text style={styles.socialButtonText}>Continue with Google</Text>
                <View style={styles.socialSpacer} />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleSocialPress('apple')}
                style={styles.socialButton}>
                <Ionicons name="logo-apple" size={20} color={colors.textDark} />
                <Text style={styles.socialButtonText}>Continue with Apple</Text>
                <View style={styles.socialSpacer} />
              </TouchableOpacity>
            </View>

            <View style={styles.termsWrap}>
              <Text style={styles.termsText}>
                By continuing, you agree to our{'\n'}
                <Text style={styles.termsLink}>Terms & Privacy Policy</Text>
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}
