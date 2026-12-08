import {StyleSheet} from 'react-native';
import {colors} from '../../components/theme/colors';

export default StyleSheet.create({
  flex: {flex: 1},
  content: {flexGrow: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 22},
  header: {alignItems: 'center'},
  logoMark: {width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primaryLight, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center'},
  brandName: {marginTop: 8, fontSize: 25, fontWeight: '800', letterSpacing: 0.2, color: colors.textDark},
  brandTagline: {marginTop: 3, fontSize: 10, fontWeight: '700', letterSpacing: 2, color: colors.stepLabel},
  heroCard: {marginTop: 22, borderRadius: 28, padding: 20, paddingBottom: 20, backgroundColor: 'rgba(255,255,255,0.86)', borderWidth: 1, borderColor: colors.cardBorder, shadowColor: colors.primary, shadowOffset: {width: 0, height: 8}, shadowOpacity: 0.08, shadowRadius: 18, elevation: 3},
  eyebrow: {fontSize: 10, fontWeight: '800', letterSpacing: 1.8, color: colors.primary},
  title: {marginTop: 9, fontSize: 30, lineHeight: 35, fontWeight: '800', letterSpacing: -0.5, color: colors.textDark},
  subHeading: {marginTop: 9, fontSize: 30, lineHeight: 35, fontWeight: '800', letterSpacing: -0.5, color: colors.primary},
  subtitle: {marginTop: 9, fontSize: 14, lineHeight: 20, color: colors.textMuted},
  heroImageFrame: {width: '100%', aspectRatio: 1.27, marginTop: 16, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.primaryLight},
  heroImage: {position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%'},
  features: {flexDirection: 'row', gap: 9, marginTop: 14},
  featureCard: {flex: 1, minHeight: 96, paddingVertical: 13, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1, borderColor: colors.cardBorder},
  featureIcon: {width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight},
  featureLabel: {marginTop: 8, fontSize: 11, lineHeight: 15, fontWeight: '700', textAlign: 'center', color: colors.textDark},
  actionArea: {marginTop: 20, gap: 13},
  loginPrompt: {fontSize: 13, textAlign: 'center', color: colors.textMuted},
  loginLink: {fontWeight: '800', color: colors.primary},
  footer: {marginTop: 20, fontSize: 12, textAlign: 'center', color: colors.stepLabel},
});
