import {StyleSheet} from 'react-native';
import {colors} from '../../components/theme/colors';

export default StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.gradient[0]},
  flex: {flex: 1},
  content: {paddingHorizontal: 20, paddingBottom: 20},
  stepLabel: {marginTop: 22, fontSize: 12, fontWeight: '700', letterSpacing: 2.3, color: colors.stepLabel},
  title: {marginTop: 10, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.5, color: colors.textDark},
  subtitle: {marginTop: 9,width:232, maxWidth: 350, fontSize: 16, lineHeight: 23, color: colors.textMuted},
  bodyArea: {flexDirection: 'row', gap: 12, marginTop: 22, alignItems: 'center'},
  pickerColumn: {flex: 47, height:290, position: 'relative', justifyContent: 'center'},
  pickerFrame: {height: 270, overflow: 'hidden', borderRadius: 22, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: 'rgba(255,255,255,0.42)'},
  picker: {flex: 1},
  pickerContent: {alignItems: 'center'},
  ageItem: {width: '88%', height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center'},
  ageItemSelected: {backgroundColor: colors.primaryLight},
  ageText: {fontSize: 22, lineHeight: 29, fontWeight: '500', color: colors.stepLabel},
  ageTextSelected: {fontSize: 30, lineHeight: 36, fontWeight: '800', color: colors.textDark},
  yearsLabel: {marginLeft: 7, fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.primary},
  arrowButton: {position: 'absolute', zIndex: 2, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight, borderWidth: 1, borderColor: colors.cardBorder},
  arrowUp: {top: -14, alignSelf: 'center'},
  arrowDown: {bottom: -14, alignSelf: 'center'},
  imageFrame: {flex: 53, aspectRatio: 0.69, maxHeight: 302, overflow: 'hidden', borderRadius: 22, backgroundColor: colors.primaryLight},
  productImage: {width: '100%', height: '100%'},
  footer: {paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16, backgroundColor: colors.gradient[0]},
  tagline: {marginTop: 14, fontSize: 14, lineHeight: 20, textAlign: 'center', color: colors.textMuted},
});
