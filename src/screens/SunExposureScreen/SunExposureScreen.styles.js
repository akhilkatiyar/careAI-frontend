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
    paddingBottom: 8,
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
    lineHeight: 39,
    fontWeight: '800',
    color: colors.textDark,
    letterSpacing: -0.5,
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
    gap: 12,
  },

  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },

  card: {
    flex: 1,
    minHeight: 212,
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 12,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.9)',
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
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CFC8E6',
    backgroundColor: '#F8F7FD',
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  illustrationArea: {
    width: '100%',
    alignItems: 'flex-start',
    marginTop: 2,
    marginBottom: 12,
  },

  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconCircleSelected: {
    backgroundColor: '#FFFFFF',
  },

  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: colors.textDark,
  },

  cardDescription: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 18,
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
    paddingRight: 6,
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
    marginTop: 16,
    minHeight: 132,
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },

  script: {
    fontFamily: Platform.select({ios: 'Snell Roundhand', android: 'serif'}),
    fontStyle: Platform.OS === 'android' ? 'italic' : 'normal',
    fontSize: 30,
    lineHeight: 34,
    color: '#5B4B9A',
    paddingLeft: 4,
  },

  productImage: {
    position: 'absolute',
    right: -10,
    bottom: -8,
    width: 194,
    height: 148,
    opacity: 0.95,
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
