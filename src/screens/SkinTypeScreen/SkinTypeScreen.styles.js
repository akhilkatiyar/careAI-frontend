import {Platform, StyleSheet} from 'react-native';
import {colors} from '../../components/theme/colors';

const styles = StyleSheet.create({
  flex: {flex: 1},

  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },

  contentContainer: {
    paddingBottom: 10,
  },

  stepLabel: {
    marginTop: 26,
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
    maxWidth: 330,
    fontSize: 16,
    lineHeight: 23,
    color: colors.textMuted,
  },

  grid: {
    marginTop: 18,
    gap: 10,
  },

  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },

  card: {
    flex: 1,
    minHeight: 172,
    paddingHorizontal: 10,
    paddingTop: 14,
    paddingBottom: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardSelected: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryLight,
  },

  radio: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#D2CBE8',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F7FD',
  },

  radioSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },

  illustrationArea: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },

  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F1EEFB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconCircleSelected: {
    backgroundColor: '#FFFFFF',
  },

  iconCircleQuestion: {
    backgroundColor: '#ECE4FB',
  },

  cardTitle: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    color: colors.textDark,
  },

  cardDescription: {
    marginTop: 6,
    textAlign: 'center',
    fontSize: 12.5,
    lineHeight: 17,
    color: '#7A7795',
  },

  callout: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },

  calloutIconWrap: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  calloutDivider: {
    width: 1,
    backgroundColor: '#D7CFF0',
    marginHorizontal: 12,
    borderRadius: 1,
  },

  calloutTextArea: {
    flex: 1,
    paddingRight: 4,
  },

  calloutTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    color: colors.textDark,
  },

  calloutDescription: {
    marginTop: 4,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.textMuted,
  },

  decorativeArea: {
    marginTop: 14,
    minHeight: 130,
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },

  script: {
    fontFamily: Platform.select({ios: 'Snell Roundhand', android: 'serif'}),
    fontStyle: Platform.OS === 'android' ? 'italic' : 'normal',
    fontSize: 30,
    lineHeight: 36,
    color: '#5B4B9A',
    paddingLeft: 4,
  },

  productImage: {
    position: 'absolute',
    right: -16,
    bottom: -8,
    width: 196,
    height: 145,
    opacity: 0.96,
  },

  buttonWrap: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },

  footerTaglineRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  footerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D8D2EA',
    maxWidth: 90,
  },

  footerTagline: {
    fontSize: 12,
    letterSpacing: 2,
    color: '#7D7996',
    fontWeight: '600',
  },
});

export default styles;

