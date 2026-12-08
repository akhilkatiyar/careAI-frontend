import {StyleSheet} from 'react-native';
import {colors} from '../../components/theme/colors';

const styles = StyleSheet.create({
  flex: {flex: 1},

  contentContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
  },

  topBar: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  iconButton: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  heading: {
    marginTop: 22,
    fontSize: 42,
    lineHeight: 48,
    fontWeight: '800',
    color: colors.textDark,
    letterSpacing: -0.8,
  },

  subtitle: {
    marginTop: 10,
    fontSize: 17,
    lineHeight: 24,
    color: colors.textMuted,
  },

  socialButtonsWrap: {
    marginTop: 28,
    gap: 12,
  },

  socialButton: {
    minHeight: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E4E1EE',
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },

  socialButtonText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: colors.textDark,
  },

  socialSpacer: {
    width: 20,
  },

  orRow: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#DCD8E9',
  },

  orText: {
    fontSize: 13,
    letterSpacing: 2,
    color: '#8A86A3',
    fontWeight: '600',
  },

  inputShell: {
    marginTop: 22,
    minHeight: 58,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E4E1EE',
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },

  countryCode: {
    fontSize: 16,
    color: colors.textDark,
    fontWeight: '600',
  },

  inputDivider: {
    width: 1,
    height: 24,
    marginHorizontal: 12,
    backgroundColor: '#D9D5E8',
  },

  input: {
    flex: 1,
    fontSize: 16,
    color: colors.textDark,
  },

  inputShellEmail: {
    marginTop: 22,
    minHeight: 58,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E4E1EE',
    backgroundColor: colors.white,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },

  inputEmail: {
    fontSize: 16,
    color: colors.textDark,
  },

  primaryButtonWrap: {
    marginTop: 14,
  },

  switchWrap: {
    marginTop: 12,
    alignItems: 'center',
  },

  switchText: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: '600',
  },

  termsWrap: {
    marginTop: 'auto',
    paddingTop: 22,
    alignItems: 'center',
  },

  termsText: {
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    color: '#8B88A5',
  },

  termsLink: {
    color: colors.primary,
    fontWeight: '600',
  },
});

export default styles;
