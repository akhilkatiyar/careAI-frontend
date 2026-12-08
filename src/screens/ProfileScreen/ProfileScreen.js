import React, {useState} from 'react';
import {Alert, Image, Modal, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors} from '../../components/theme/colors';
import styles from './ProfileScreen.styles';

function valueLabel(value) {
  return value ? String(value).replaceAll('_', ' ') : 'Not set';
}

export default function ProfileScreen({user, userData, onBack, onEdit, onHistory, onLogout}) {
  const [logoutOpen, setLogoutOpen] = useState(false);
  const profile = user?.skin_profile || {};
  const name = user?.full_name || 'SkinAI member';

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.iconButton} accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={24} color={colors.textDark} />
          </TouchableOpacity>
          <Text style={styles.title}>My Profile</Text>
          <View style={styles.iconButton} />
        </View>

        <View style={styles.profileHero}>
          <View style={styles.avatar}>
            {user?.profile_image_url ? (
              <Image source={{uri: user.profile_image_url}} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={40} color={colors.primary} />
            )}
          </View>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.email}>{user?.email || 'No email available'}</Text>
          <TouchableOpacity onPress={onEdit} style={styles.editButton}>
            <Ionicons name="create-outline" size={17} color={colors.white} />
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Personal Information</Text>
        <View style={styles.infoCard}>
          <InfoRow label="Full name" value={name} />
          <InfoRow label="Email address" value={user?.email || 'Not set'} />
          <InfoRow label="Gender" value={valueLabel(profile.gender || userData?.gender)} />
          <InfoRow label="Age" value={profile.age || userData?.age ? `${profile.age || userData.age} years` : 'Not set'} />
          <InfoRow label="Skin type" value={valueLabel(profile.skin_type || userData?.skinType)} />
          <InfoRow label="Routine" value={valueLabel(profile.routine || userData?.routine)} />
          <InfoRow label="Sun exposure" value={valueLabel(profile.sun_exposure || userData?.sunExposure)} last />
        </View>

        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.infoCard}>
          <OptionRow icon="create-outline" label="Edit Profile" onPress={onEdit} />
          <OptionRow icon="time-outline" label="Scan History" onPress={onHistory} />
          <OptionRow icon="shield-checkmark-outline" label="Privacy Policy" onPress={() => Alert.alert('Privacy Policy', 'Your account and scan data are used to personalize your SkinAI experience.')} />
          <OptionRow icon="document-text-outline" label="Terms and Conditions" last onPress={() => Alert.alert('Terms and Conditions', 'SkinAI provides cosmetic information for general education, not medical diagnosis.')} />
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={() => setLogoutOpen(true)}>
          <Ionicons name="log-out-outline" size={20} color="#C63D3D" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={logoutOpen} transparent animationType="fade" onRequestClose={() => setLogoutOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Logout</Text>
            <Text style={styles.modalMessage}>Are you sure you want to log out of your account?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setLogoutOpen(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.confirmButton} onPress={() => { setLogoutOpen(false); onLogout?.(); }}>
                <Text style={styles.confirmText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InfoRow({label, value, last}) {
  return <View style={[styles.infoRow, !last && styles.rowBorder]}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>;
}

function OptionRow({icon, label, onPress, last}) {
  return <TouchableOpacity onPress={onPress} style={[styles.optionRow, !last && styles.rowBorder]}><Ionicons name={icon} size={21} color={colors.primary} /><Text style={styles.optionLabel}>{label}</Text><Ionicons name="chevron-forward" size={19} color={colors.textMuted} /></TouchableOpacity>;
}
