import {Platform, StyleSheet} from 'react-native';
import {colors} from '../../components/theme/colors';

const styles = StyleSheet.create({
  flex: {flex: 1},
  content: {flex: 1, paddingHorizontal: 20, paddingTop: 12},
  contentContainer: {paddingBottom: 8},
  stepLabel: {
    marginTop: 40,
    fontSize: 14,
    letterSpacing: 3,
    color: colors.stepLabel,
  },
  title: {
    marginTop: 12,
    fontSize: 32,
    fontWeight: '800',
    color: colors.textDark,
    letterSpacing: -0.4,
  },
  subtitle: {
    marginTop: 10,
    fontSize: 17,
    lineHeight: 24,
    color: colors.textMuted,
    maxWidth: 320,
  },

  grid: {marginTop: 20, gap: 12},
  gridRow: {flexDirection: 'row', gap: 12},

  card: {
    flex: 1,
    minHeight: 210,
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  cardSelected: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryLight,
  },
  radio: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: '#CFC8E6',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  radioSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  illustrationArea: {width: '100%', alignItems: 'flex-start', marginBottom: 12},
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleSelected: {
    backgroundColor: '#FFFFFF',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 21,
    color: colors.textDark,
  },
  cardDescription: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },

  callout: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  calloutIconWrap: {width: 36, alignItems: 'center', justifyContent: 'center'},
  calloutDivider: {
    width: 1,
    backgroundColor: '#D7CFF0',
    marginHorizontal: 12,
    borderRadius: 1,
  },
  calloutTextArea: {flex: 1, paddingRight: 6},
  calloutTitle: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
    color: colors.textDark,
  },
  calloutDescription: {
    marginTop: 4,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.textMuted,
  },

  decorativeArea: {
    marginTop: 18,
    minHeight: 150,
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  productImage: {
    position: 'absolute',
    right: -10,
    bottom: -6,
    width: 200,
    height: 160,
    opacity: 0.95,
  },
  scriptBlock: {paddingLeft: 6},
  script: {
    fontFamily: Platform.select({ios: 'Snell Roundhand', android: 'serif'}),
    fontStyle: Platform.OS === 'android' ? 'italic' : 'normal',
    fontSize: 30,
    lineHeight: 38,
    color: '#5B4B9A',
  },
  heart: {marginLeft: 150, marginTop: -6},
  smallScript: {
    position: 'absolute',
    left: 6,
    top: 8,
    fontFamily: Platform.select({ios: 'Snell Roundhand', android: 'serif'}),
    fontStyle: Platform.OS === 'android' ? 'italic' : 'normal',
    fontSize: 18,
    lineHeight: 24,
    color: '#6A60A2',
    opacity: 0.9,
  },

  buttonWrap: {paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8},
});

export default styles;

