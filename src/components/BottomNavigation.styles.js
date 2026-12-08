import {StyleSheet} from 'react-native';

export default StyleSheet.create({
  container: {
    minHeight: 72,
    paddingTop: 7,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#F8F6FC',
    borderTopWidth: 1,
    borderTopColor: '#E5DDF3',
  },
  item: {
    flex: 1,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: '500',
    color: '#9993AB',
  },
  activeLabel: {
    color: '#6B54BC',
    fontWeight: '700',
  },
});
