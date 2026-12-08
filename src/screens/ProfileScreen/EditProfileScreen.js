import React, {useMemo, useState} from 'react';
import {ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {SafeAreaView} from 'react-native-safe-area-context';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './EditProfileScreen.styles';

const genders = ['male', 'female', 'other'];
const skinTypes = ['oily', 'dry', 'combination', 'normal', 'sensitive', 'acne_prone', 'not_sure'];

export default function EditProfileScreen({user, userData, onBack, onSave, saving = false}) {
  const profile = user?.skin_profile || {};
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [gender, setGender] = useState(profile.gender || userData?.gender || '');
  const [age, setAge] = useState(String(profile.age || userData?.age || ''));
  const [skinType, setSkinType] = useState(profile.skin_type || userData?.skinType || '');
  const [routine, setRoutine] = useState(profile.routine || userData?.routine || 'none');
  const [sunExposure, setSunExposure] = useState(profile.sun_exposure || userData?.sunExposure || 'less_than_30');
  const [savingLocal, setSavingLocal] = useState(false);
  const original = useMemo(() => JSON.stringify({fullName: user?.full_name || '', gender: profile.gender || userData?.gender || '', age: String(profile.age || userData?.age || ''), skinType: profile.skin_type || userData?.skinType || '', routine: profile.routine || userData?.routine || 'none', sunExposure: profile.sun_exposure || userData?.sunExposure || 'less_than_30'}), [user, profile, userData]);
  const current = JSON.stringify({fullName, gender, age, skinType, routine, sunExposure});
  const changed = current !== original;
  const valid = fullName.trim().length > 0 && Number(age) >= 13 && Number(age) <= 110 && Boolean(skinType);
  const busy = saving || savingLocal;

  const submit = async () => {
    if (!valid) { Alert.alert('Check your details', 'Enter a name, an age from 13 to 110, and select a skin type.'); return; }
    setSavingLocal(true);
    try {
      await onSave?.({fullName: fullName.trim(), skinProfile: {gender: gender || null, age: Number(age), skin_type: skinType, routine, sun_exposure: sunExposure}});
      Alert.alert('Profile updated', 'Your preferences have been saved.');
    } catch (err) {
      Alert.alert('Could not save profile', err?.message || 'Please try again.');
    } finally {
      setSavingLocal(false);
    }
  };

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.header}><TouchableOpacity onPress={onBack} style={styles.iconButton}><Ionicons name="arrow-back" size={24} color={colors.textDark} /></TouchableOpacity><Text style={styles.title}>Edit Profile</Text><View style={styles.iconButton} /></View>
      <Text style={styles.helper}>Update your preferences to keep your product insights personalized.</Text>
      <Text style={styles.label}>Full name</Text><TextInput value={fullName} onChangeText={setFullName} placeholder="Your name" placeholderTextColor={colors.textMuted} style={styles.input} />
      <Text style={styles.label}>Email address</Text><TextInput value={user?.email || ''} editable={false} style={[styles.input, styles.readOnly]} />
      <Text style={styles.label}>Gender</Text><ChoiceRow values={genders} value={gender} onChange={setGender} />
      <Text style={styles.label}>Age</Text><TextInput value={age} onChangeText={setAge} keyboardType="number-pad" style={styles.input} />
      <Text style={styles.label}>Skin type</Text><ChoiceRow values={skinTypes} value={skinType} onChange={setSkinType} />
      <Text style={styles.label}>Routine</Text><ChoiceRow values={['none', 'basic', 'regular', 'advanced']} value={routine} onChange={setRoutine} />
      <Text style={styles.label}>Sun exposure</Text><ChoiceRow values={['less_than_30', '30_min_1_hour', '1_3_hours', '3_plus_hours']} value={sunExposure} onChange={setSunExposure} />
      <View style={styles.actions}><TouchableOpacity onPress={onBack} style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></TouchableOpacity><View style={styles.saveWrap}><PrimaryButton label={busy ? 'Saving…' : 'Save Changes'} onPress={submit} disabled={!changed || busy} showIcon={false} /></View></View>
      {busy ? <ActivityIndicator color={colors.primary} style={{marginTop: 12}} /> : null}
    </ScrollView>
  </SafeAreaView>;
}

function ChoiceRow({values, value, onChange}) { return <View style={styles.choices}>{values.map(item => <TouchableOpacity key={item} onPress={() => onChange(item)} style={[styles.choice, value === item && styles.choiceSelected]}><Text style={[styles.choiceText, value === item && styles.choiceTextSelected]}>{item.replaceAll('_', ' ')}</Text></TouchableOpacity>)}</View>; }
