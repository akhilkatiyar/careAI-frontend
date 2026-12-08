import {StyleSheet} from 'react-native';
import {colors} from '../../components/theme/colors';

export default StyleSheet.create({
  flex: {flex: 1},
  content: {paddingHorizontal: 20, paddingBottom: 20},
  stepLabel: {marginTop: 22, fontSize: 12, fontWeight: '700', letterSpacing: 2.3, color: colors.stepLabel},
  title: {marginTop: 10, maxWidth: 370, fontSize: 31, lineHeight: 37, fontWeight: '800', color: colors.textDark},
  subtitle: {marginTop: 10, fontSize: 15, lineHeight: 22, color: colors.textMuted},
  cardsRow: {flexDirection: 'row', gap: 9, marginTop: 22},
  promoCard: {minHeight: 235, marginTop: 22, padding: 16, flexDirection: 'row', overflow: 'hidden', borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.75)', borderWidth: 1, borderColor: colors.cardBorder},
  promoCopy: {width: '48%', zIndex: 1},
  promoTitle: {fontSize: 22, lineHeight: 26, fontWeight: '800', color: colors.primary},
  promoDivider: {width: 54, height: 2, marginTop: 12, marginBottom: 14, borderRadius: 2, backgroundColor: colors.primary},
  careFeatures: {width: '100%', flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'stretch'},
  careFeature: {flex: 1, minWidth: 0, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center'},
  careFeatureBorder: {borderLeftWidth: 1, borderLeftColor: colors.cardBorder},
  careLabel: {marginTop: 6, fontSize: 10, lineHeight: 13, fontWeight: '700', color: colors.textDark, textAlign: 'center'},
  promoImageFrame: {width: '52%', aspectRatio: 1351 / 1164, alignSelf: 'center', borderRadius: 18},
  promoImage: {width: '100%', height: '100%'},
  buttonWrap: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16},
});
