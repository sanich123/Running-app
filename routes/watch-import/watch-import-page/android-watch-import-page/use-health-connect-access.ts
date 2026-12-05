import { useCallback, useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';
import { errorToast } from '@S/error-toast/error-toast';
import { RunichHealth } from '../../../../modules/runich-health/src/RunichHealth';
import { getHealthConnectConsentKey } from '../../workout-import/helpers';

interface UseHealthConnectAccessOptions {
  accessDenied: string;
  accessError: string;
  consentRequired: string;
  consentStorageError: string;
  userId: string | null;
}

export function useHealthConnectAccess({
  accessDenied,
  accessError,
  consentRequired,
  consentStorageError,
  userId,
}: UseHealthConnectAccessOptions) {
  const [isRequesting, setIsRequesting] = useState(false);
  const [isGranted, setIsGranted] = useState(false);
  const [isConsentLoading, setIsConsentLoading] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const healthAccessCheckIdRef = useRef(0);
  const consentKey = getHealthConnectConsentKey(userId);

  useEffect(() => {
    let isActive = true;
    setIsConsentLoading(true);
    setConsentAccepted(false);
    if (!consentKey) {
      setIsConsentLoading(false);
      return () => {
        isActive = false;
      };
    }
    void SecureStore.getItemAsync(consentKey)
      .then((savedConsent) => {
        if (isActive) setConsentAccepted(savedConsent === 'true');
      })
      .catch((storageError) => {
        if (!isActive) return;
        setError(consentStorageError);
        errorToast('', storageError);
      })
      .finally(() => {
        if (isActive) setIsConsentLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [consentKey, consentStorageError]);

  const refreshHealthAccess = useCallback(async () => {
    const checkId = ++healthAccessCheckIdRef.current;
    try {
      const permissions = await RunichHealth.getPermissions();
      if (checkId === healthAccessCheckIdRef.current) setIsGranted(permissions.granted ?? false);
    } catch {
      // The explicit access action below reports request errors to the user.
    }
  }, []);

  useEffect(() => {
    const initialCheck = setTimeout(() => void refreshHealthAccess(), 0);
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') void refreshHealthAccess();
    });
    return () => {
      clearTimeout(initialCheck);
      subscription.remove();
    };
  }, [refreshHealthAccess]);

  const requestAccess = useCallback(async () => {
    if (!consentAccepted || !consentKey) {
      setError(consentRequired);
      return;
    }
    ++healthAccessCheckIdRef.current;
    setIsRequesting(true);
    setError(null);
    try {
      if (isGranted) return;
      const permissions = await RunichHealth.requestPermissions();
      if (!permissions.granted) {
        setError(accessDenied);
        return;
      }
      setIsGranted(true);
    } catch (requestError) {
      setError(accessError);
      errorToast('', requestError);
    } finally {
      setIsRequesting(false);
    }
  }, [accessDenied, accessError, consentAccepted, consentKey, consentRequired, isGranted]);

  const toggleConsent = useCallback(async () => {
    if (!consentKey || isConsentLoading || isRequesting) return;
    setIsConsentLoading(true);
    setError(null);
    try {
      if (consentAccepted) {
        await SecureStore.deleteItemAsync(consentKey);
        setConsentAccepted(false);
      } else {
        await SecureStore.setItemAsync(consentKey, 'true');
        setConsentAccepted(true);
      }
    } catch (storageError) {
      setError(consentStorageError);
      errorToast('', storageError);
    } finally {
      setIsConsentLoading(false);
    }
  }, [consentAccepted, consentKey, consentStorageError, isConsentLoading, isRequesting]);

  return { consentAccepted, error, isConsentLoading, isGranted, isRequesting, requestAccess, toggleConsent };
}
