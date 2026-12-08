import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, BackHandler, Platform, View} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import WelcomeScreen from './src/screens/WelcomeScreen/WelcomeScreen';
import GenderScreen from './src/screens/GenderScreen/GenderScreen';
import AgeScreen from './src/screens/AgeScreen/AgeScreen';
import AuthScreen from './src/screens/AuthScreen/AuthScreen';
import ProductScannerIntro from './src/screens/ProductScanner/ProductScannerIntro';
import ProductCamera from './src/screens/ProductScanner/ProductCamera';
import BarcodeScanner from './src/screens/ProductScanner/BarcodeScanner';
import ProductPreview from './src/screens/ProductScanner/ProductPreview';
import IngredientAnalysisLoading from './src/screens/ProductScanner/IngredientAnalysisLoading';
import IngredientReport from './src/screens/ProductScanner/IngredientReport';
import ProfileScreen from './src/screens/ProfileScreen/ProfileScreen';
import EditProfileScreen from './src/screens/ProfileScreen/EditProfileScreen';
import ScanHistoryScreen from './src/screens/ScanHistoryScreen/ScanHistoryScreen';
import BottomNavigation from './src/components/BottomNavigation';
import {colors} from './src/components/theme/colors';
import {fetchAccountProfile, getMe, refreshAuthToken, updateAccountProfile} from './src/services/api';
import {
  clearAuthSession,
  getInitialOnboardingCompleteSync,
  getInitialSessionSync,
  loadOnboardingComplete,
  loadAuthSession,
  saveOnboardingComplete,
  saveAuthSession,
} from './src/services/sessionStorage';

function extractProfileData(user, prev) {
  const profile = user?.skin_profile;
  if (!profile) return prev;
  return {
    ...prev,
    gender: profile.gender ?? prev.gender,
    age: profile.age ?? prev.age,
    skinType: profile.skin_type ?? prev.skinType,
    routine: profile.routine ?? prev.routine,
    sunExposure: profile.sun_exposure ?? prev.sunExposure,
  };
}

export default function App() {
  const [initialSyncSession] = useState(() => getInitialSessionSync());
  const [onboardingComplete, setOnboardingComplete] = useState(() => getInitialOnboardingCompleteSync());
  const [restoringSession, setRestoringSession] = useState(
    () => Platform.OS !== 'web' && !initialSyncSession
  );
  const [screenHistory, setScreenHistory] = useState(() => [initialSyncSession?.token ? 'scannerIntro' : 'welcome']);
  const currentScreen = screenHistory[screenHistory.length - 1];
  const [authMode, setAuthMode] = useState('login');
  const [cameraStep, setCameraStep] = useState('ingredients');
  const [cameraSource, setCameraSource] = useState('camera');
  const [capturedPhotos, setCapturedPhotos] = useState({
    ingredientsImage: null,
    barcodeImage: null,
    barcode: '',
  });
  const [analysisReport, setAnalysisReport] = useState(null);
  const [reportOrigin, setReportOrigin] = useState('scan');
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [authSession, setAuthSession] = useState(() => ({
    token: initialSyncSession?.token ?? null,
    refresh: initialSyncSession?.refresh ?? null,
    user: initialSyncSession?.user ?? null,
  }));

  const navigateTo = useCallback(nextScreen => {
    setScreenHistory(prev => (prev[prev.length - 1] === nextScreen ? prev : [...prev, nextScreen]));
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({screen: nextScreen}, '', window.location.href);
    }
  }, []);

  const replaceScreen = useCallback(nextScreen => {
    setScreenHistory([nextScreen]);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.replaceState({screen: nextScreen}, '', window.location.href);
    }
  }, []);

  const goBack = useCallback(fallback => {
    setScreenHistory(prev => (prev.length > 1 ? prev.slice(0, -1) : [fallback]));
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const handlePopState = () => setScreenHistory(prev => (prev.length > 1 ? prev.slice(0, -1) : prev));
      window.history.replaceState({screen: currentScreen}, '', window.location.href);
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }
    if (Platform.OS === 'android') {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (screenHistory.length <= 1) return false;
        setScreenHistory(prev => prev.slice(0, -1));
        return true;
      });
      return () => subscription.remove();
    }
    return undefined;
  }, []);

  const [userData, setUserData] = useState(() =>
    extractProfileData(initialSyncSession?.user, {
      gender: 'male',
      age: 28,
      skinType: 'oily',
      routine: 'none',
      sunExposure: 'less_than_30',
    })
  );

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const completed = await loadOnboardingComplete();
      if (!active) return;
      setOnboardingComplete(completed);
      const saved = initialSyncSession || (await loadAuthSession());
      if (!active) return;

      if (!saved?.token) {
        setRestoringSession(false);
        return;
      }

      // A persisted authenticated session proves onboarding completed before this
      // flag was introduced, so preserve the returning-user flow on upgrade.
      setOnboardingComplete(true);
      await saveOnboardingComplete(true);

      setAuthSession({
        token: saved.token,
        refresh: saved.refresh ?? null,
        user: saved.user ?? null,
      });
      setUserData(prev => extractProfileData(saved.user, prev));
      setScreenHistory(prev => (prev[prev.length - 1] === 'welcome' ? ['scannerIntro'] : prev));
      setRestoringSession(false);

      // Verify / refresh token in the background
      try {
        const freshUser = await getMe(saved.token);
        if (!active) return;
        const updated = {
          token: saved.token,
          refresh: saved.refresh ?? null,
          user: freshUser,
        };
        setAuthSession(updated);
        setUserData(prev => extractProfileData(freshUser, prev));
        await saveAuthSession(updated);
      } catch (err) {
        if (!active) return;
        if (err?.status === 401 && saved.refresh) {
          try {
            const refreshed = await refreshAuthToken(saved.refresh);
            const freshUser = await getMe(refreshed.access);
            if (!active) return;
            const updated = {
              token: refreshed.access,
              refresh: refreshed.refresh || saved.refresh,
              user: freshUser,
            };
            setAuthSession(updated);
            setUserData(prev => extractProfileData(freshUser, prev));
            await saveAuthSession(updated);
          } catch {
            if (!active) return;
            await clearAuthSession();
            setAuthSession({token: null, refresh: null, user: null});
            replaceScreen('welcome');
          }
        } else if (err?.status === 401) {
          await clearAuthSession();
          setAuthSession({token: null, refresh: null, user: null});
          replaceScreen('welcome');
        }
      }
    }

    hydrateSession();
    return () => {
      active = false;
    };
  }, [initialSyncSession]);

  // Welcome -> Sign Up (Gender -> Age -> Email & Password) or Login
  const handleStartSignUp = () => {
    setAuthMode('signup');
    replaceScreen('gender');
  };

  const handleStartLogin = () => {
    setAuthMode('login');
    replaceScreen('auth');
  };

  const handleGetStarted = () => {
    if (onboardingComplete) {
      setAuthMode('login');
      replaceScreen('auth');
      return;
    }
    handleStartSignUp();
  };

  // Sign Up Step 1: Save gender -> AgeScreen
  const handleGenderNext = gender => {
    setUserData(prev => ({
      ...prev,
      gender: gender ?? prev.gender,
    }));
    navigateTo('age');
  };

  // Sign Up Step 2: Save age -> AuthScreen (signup mode)
  const handleAgeNext = age => {
    setUserData(prev => ({
      ...prev,
      age: age ?? prev.age,
    }));
    setAuthMode('signup');
    navigateTo('auth');
  };

  const handleAuthBack = () => {
    if (authMode === 'signup') {
      goBack('age');
    } else {
      replaceScreen('welcome');
    }
  };

  const isAuthenticated = Boolean(authSession.token);

  const handleAuthContinue = authData => {
    if (!authData?.access) {
      return;
    }
    const nextSession = {
      token: authData.access,
      refresh: authData.refresh ?? null,
      user: authData.user ?? null,
    };
    setUserData(prev => extractProfileData(authData.user, prev));
    setAuthSession(nextSession);
    saveAuthSession(nextSession);
    saveOnboardingComplete(true);
    setOnboardingComplete(true);
    replaceScreen('scannerIntro');
  };

  const handleLogout = async () => {
    await clearAuthSession();
    setAuthSession({token: null, refresh: null, user: null});
    setUserData({gender: null, age: null, skinType: null, routine: null, sunExposure: null});
    setCapturedPhotos({ingredientsImage: null, barcodeImage: null, barcode: ''});
    setAnalysisReport(null);
    setReportOrigin('scan');
    setAuthMode('login');
    replaceScreen('welcome');
  };

  const handleUsePhotos = photos => {
    setReportOrigin('scan');
    setCapturedPhotos(photos);
    setAnalysisReport(null);
    navigateTo('analysisLoading');
  };

  const handleStartNewScan = source => {
    setReportOrigin('scan');
    setCameraStep('ingredients');
    setCameraSource(source || 'camera');
    setCapturedPhotos({ingredientsImage: null, barcodeImage: null, barcode: ''});
    setAnalysisReport(null);
    navigateTo('camera');
  };

  const handleStartBarcodeScan = () => {
    setReportOrigin('scan');
    setCapturedPhotos({ingredientsImage: null, barcodeImage: null, barcode: ''});
    setAnalysisReport(null);
    navigateTo('barcodeScanner');
  };

  const handleOpenProfile = async () => {
    if (authSession.token) {
      try {
        const freshUser = await fetchAccountProfile(authSession.token);
        const updated = {...authSession, user: freshUser};
        setAuthSession(updated);
        setUserData(prev => extractProfileData(freshUser, prev));
        await saveAuthSession(updated);
      } catch (err) {
        if (err?.status === 401) {
          handleLogout();
          return;
        }
      }
    }
    navigateTo('profile');
  };

  const handleSaveProfile = async profileData => {
    if (!authSession.token) return;
    try {
      const updatedUser = await updateAccountProfile(authSession.token, profileData);
      const updatedSession = {...authSession, user: updatedUser};
      setAuthSession(updatedSession);
      setUserData(prev => extractProfileData(updatedUser, prev));
      await saveAuthSession(updatedSession);
      replaceScreen('profile');
    } catch (err) {
      throw err;
    }
  };

  const handleOpenHistoryItem = item => {
    setReportOrigin('history');
    if (item?.report) {
      setAnalysisReport({
        ...item.report,
        scan: item,
        productImage: item.ingredients_image_url ?? item.report.productImage ?? null,
        barcodeImage: item.barcode_image_url ?? item.report.barcodeImage ?? null,
      });
    } else {
      setAnalysisReport({
        productName: item.extracted_product_name || 'Scanned Product',
        brand: item.extracted_brand || '',
        category: item.extracted_category || 'Skincare',
        beneficialIngredients: [],
        cautionIngredients: [],
        summary: item.message || 'Confirm ingredients to generate your report.',
        scan: item,
        needsVerification: item.status === 'needs_verification',
        needsBackLabel: item.status === 'pending_back_label',
        unclearImage: item.status === 'unclear_image',
        productImage: item.ingredients_image_url ?? null,
        barcodeImage: item.barcode_image_url ?? null,
      });
    }
    setCapturedPhotos({
      ingredientsImage: item.ingredients_image_url ? {uri: item.ingredients_image_url} : null,
      barcodeImage: item.barcode_image_url ? {uri: item.barcode_image_url} : null,
    });
    navigateTo('report');
  };

  const activeTab =
    currentScreen === 'profile' || currentScreen === 'editProfile'
      ? 'profile'
      : currentScreen === 'scanHistory' || (currentScreen === 'report' && reportOrigin === 'history')
        ? 'history'
        : currentScreen === 'camera' || currentScreen === 'barcodeScanner' || currentScreen === 'preview' || currentScreen === 'analysisLoading' || currentScreen === 'report'
          ? 'scan'
          : 'home';

  const handleBottomNavigation = tab => {
    if (!isAuthenticated) return;
    if (tab === 'home') {
      if (currentScreen !== 'scannerIntro') replaceScreen('scannerIntro');
      return;
    }
    if (tab === 'history') {
      if (currentScreen !== 'scanHistory') replaceScreen('scanHistory');
      return;
    }
    if (tab === 'profile') {
      if (currentScreen !== 'profile' && currentScreen !== 'editProfile') handleOpenProfile();
      return;
    }
    if (tab === 'scan' && !['camera', 'barcodeScanner', 'preview', 'analysisLoading'].includes(currentScreen)) {
      handleStartNewScan('camera');
    }
  };

  if (restoringSession) {
    return (
      <SafeAreaProvider>
        <View
          style={{
            flex: 1,
            backgroundColor: '#FAF9FF',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />

      {currentScreen === 'welcome' && (
        <WelcomeScreen
          onSignUp={handleStartSignUp}
          onLogin={handleStartLogin}
          onGetStarted={handleGetStarted}
        />
      )}

      {currentScreen === 'gender' && (
        <GenderScreen
          onBack={() => goBack('welcome')}
          onNext={handleGenderNext}
        />
      )}

      {currentScreen === 'age' && (
        <AgeScreen
          gender={userData.gender}
          onNext={handleAgeNext}
          onBack={() => goBack('gender')}
        />
      )}

      {currentScreen === 'auth' && (
        <AuthScreen
          key={authMode}
          initialMode={authMode}
          userData={userData}
          onBack={handleAuthBack}
          onSwitchToSignUpFlow={handleStartSignUp}
          onContinue={handleAuthContinue}
        />
      )}

      {isAuthenticated && (
        <View style={{flex: 1}}>
      {currentScreen === 'profile' && (
        <ProfileScreen
          user={authSession.user}
          userData={userData}
          onBack={() => goBack('scannerIntro')}
          onEdit={() => navigateTo('editProfile')}
          onHistory={() => navigateTo('scanHistory')}
          onLogout={handleLogout}
        />
      )}

      {currentScreen === 'editProfile' && (
        <EditProfileScreen
          user={authSession.user}
          userData={userData}
          onBack={() => goBack('profile')}
          onSave={handleSaveProfile}
        />
      )}

      {currentScreen === 'scannerIntro' && (
        <ProductScannerIntro
          authToken={authSession.token}
          historyRefreshKey={historyRefreshKey}
          onScanBarcode={handleStartBarcodeScan}
          onOpenHistoryItem={handleOpenHistoryItem}
          onShowAllHistory={() => navigateTo('scanHistory')}
          onHistoryChanged={() => setHistoryRefreshKey(value => value + 1)}
          onScan={handleStartNewScan}
        />
      )}

      {currentScreen === 'scanHistory' && (
        <ScanHistoryScreen
          authToken={authSession.token}
          onBack={() => goBack('scannerIntro')}
          onOpenHistoryItem={handleOpenHistoryItem}
          onDeleted={() => setHistoryRefreshKey(value => value + 1)}
        />
      )}

      {currentScreen === 'camera' && (
        <ProductCamera
          key={cameraStep}
          initialStep={cameraStep}
          initialPhotos={capturedPhotos}
          initialSource={cameraSource}
          onBack={() => goBack('scannerIntro')}
          onCaptured={photos => {
            setCapturedPhotos(photos);
            if (cameraStep === 'ingredients' && photos?.ingredientsImage) {
              navigateTo('barcodeScanner');
            } else {
              navigateTo('preview');
            }
          }}
        />
      )}

      {currentScreen === 'barcodeScanner' && (
        <BarcodeScanner
          ingredientsImage={capturedPhotos.ingredientsImage}
          initialBarcode={capturedPhotos.barcode}
          onBack={() => goBack('camera')}
          onComplete={({ingredientsImage, barcode}) => {
            setCapturedPhotos({ingredientsImage, barcodeImage: null, barcode: barcode || ''});
            navigateTo('preview');
          }}
        />
      )}

      {currentScreen === 'preview' && (
        <ProductPreview
          photos={capturedPhotos}
          onRetakeIngredients={() => {
            setCameraStep('ingredients');
            navigateTo('camera');
          }}
          onRetakeBarcode={() => {
            navigateTo('barcodeScanner');
          }}
          onUsePhotos={handleUsePhotos}
        />
      )}

      {currentScreen === 'analysisLoading' && (
        <IngredientAnalysisLoading
          photos={capturedPhotos}
          userData={userData}
          authToken={authSession.token}
          onAuthRequired={handleLogout}
          onRetry={() => goBack('preview')}
          onComplete={report => {
            setReportOrigin('scan');
            setAnalysisReport(report);
            setHistoryRefreshKey(value => value + 1);
            navigateTo('report');
          }}
        />
      )}

      {currentScreen === 'report' && (
        <IngredientReport
          photos={capturedPhotos}
          initialReport={analysisReport}
          userData={userData}
          authToken={authSession.token}
          onRetake={() => {
            handleStartNewScan('camera');
          }}
          onNewScan={handleStartNewScan}
          onBack={() => {
            setHistoryRefreshKey(prev => prev + 1);
            goBack('scannerIntro');
          }}
        />
      )}
          <BottomNavigation activeTab={activeTab} onNavigate={handleBottomNavigation} />
        </View>
      )}

      {!isAuthenticated &&
        ['scannerIntro', 'camera', 'preview', 'analysisLoading', 'report'].includes(
          currentScreen
        ) && (
          <WelcomeScreen
            onSignUp={handleStartSignUp}
            onLogin={handleStartLogin}
            onGetStarted={handleGetStarted}
          />
        )}
    </SafeAreaProvider>
  );
}
