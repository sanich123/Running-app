import { useEffect, useMemo, useRef, useState } from 'react';
import { LANGUAGES } from '@const/enums';
import { usePrepareActivityNavigationInstructionsMutation } from '@R/services/activity/activity';
import { getNavigationAlertDistanceMeters } from '@R/slices/activity-settings/types';
import {
  createGeometricNavigationCues,
  createNavigationRouteFingerprint,
  createValhallaNavigationCues,
  getNavigationProgressMeters,
  isNavigationGuidanceCache,
} from '@U/activity-track/navigation-guidance';
import { getDistanceToRouteMeters, MAX_CONFIDENT_NAVIGATION_ACCURACY_METERS } from '@U/activity-track/route-proximity';
import { readSavedActivityNavigationGuidance, saveActivityNavigationGuidance } from '@U/activity-track/track-library';
import { getReducedLocations } from '@U/location/location-geometry';
import { speakActivityMessage, stopActivitySpeech } from '@U/speech/activity-voice';
import type { ActivityLocation } from '@S/card/types';
import type { NavigationGuidanceCosting, NavigationGuidanceCue } from '@U/activity-track/navigation-guidance-types';
import type { LocationObject } from 'expo-location';

const MAX_INSTRUCTION_POINTS = 5_000;
const PEDESTRIAN_VOICE_LEAD_METERS = 110;
const BICYCLE_VOICE_LEAD_METERS = 300;
const MAX_TRACK_DISTANCE_FOR_TURN_VOICE_METERS = 70;
const MIN_DISTANCE_BETWEEN_REPLACED_CUES_METERS = 40;

function getNavigationCosting(sport: string | null): NavigationGuidanceCosting {
  const normalizedSport = sport?.trim().toLowerCase();
  return ['bike', 'bicycle', 'cycling', 'cycle', 'ride'].includes(normalizedSport ?? '') ? 'bicycle' : 'pedestrian';
}

function getVoiceText(cue: NavigationGuidanceCue, distanceMeters: number, language: LANGUAGES) {
  if (cue.source === 'valhalla') return cue.voiceInstruction || cue.instruction;

  const roundedDistance = Math.max(10, Math.round(Math.max(0, distanceMeters) / 10) * 10);
  return language === LANGUAGES.english
    ? `In ${roundedDistance} meters. ${cue.voiceInstruction}`
    : `Через ${roundedDistance} метров. ${cue.voiceInstruction}`;
}

export default function useNavigationGuidance({
  navigationTrackId,
  navigationRoute,
  trackSport,
  currentPosition,
  isNavigationActive,
  navigationAlertsMuted,
  navigationAlertDistanceMeters,
  language,
  activityVoiceIdentifier,
}: {
  navigationTrackId: string | null;
  navigationRoute: ActivityLocation[] | null;
  trackSport: string | null;
  currentPosition: LocationObject | null;
  isNavigationActive: boolean;
  navigationAlertsMuted: boolean;
  navigationAlertDistanceMeters: number;
  language: LANGUAGES;
  activityVoiceIdentifier: string | null;
}) {
  const [prepareInstructions] = usePrepareActivityNavigationInstructionsMutation();
  const [preparedGuidance, setPreparedGuidance] = useState<{
    trackId: string;
    route: ActivityLocation[];
    costing: NavigationGuidanceCosting;
    language: 'ru-RU' | 'en-US';
    cues: NavigationGuidanceCue[];
    isReady: boolean;
  } | null>(null);
  const lastSpokenCue = useRef<{ id: string; distanceAlongRouteMeters: number } | null>(null);
  const guidanceLanguage = language === LANGUAGES.english ? 'en-US' : 'ru-RU';
  const navigationCosting = getNavigationCosting(trackSport);
  const geometricCues = useMemo(
    () =>
      navigationRoute && navigationRoute.length >= 2
        ? createGeometricNavigationCues(navigationRoute, guidanceLanguage)
        : [],
    [guidanceLanguage, navigationRoute],
  );
  const isPreparedGuidanceCurrent =
    preparedGuidance !== null &&
    preparedGuidance.trackId === navigationTrackId &&
    preparedGuidance.route === navigationRoute &&
    preparedGuidance.costing === navigationCosting &&
    preparedGuidance.language === guidanceLanguage;
  const cues = isPreparedGuidanceCurrent ? preparedGuidance.cues : geometricCues;
  const isGuidanceReady = isPreparedGuidanceCurrent && preparedGuidance.isReady;

  useEffect(() => {
    lastSpokenCue.current = null;
  }, [navigationTrackId]);

  useEffect(() => {
    if (!navigationTrackId || !navigationRoute || navigationRoute.length < 2) return;

    let isCurrent = true;
    let abortRequest: (() => void) | null = null;

    void (async () => {
      const fingerprint = await createNavigationRouteFingerprint(navigationRoute);
      if (!isCurrent) return;

      const cachedGuidance = await readSavedActivityNavigationGuidance(navigationTrackId);
      if (!isCurrent) return;
      if (isNavigationGuidanceCache(cachedGuidance, fingerprint, navigationCosting, guidanceLanguage)) {
        setPreparedGuidance({
          trackId: navigationTrackId,
          route: navigationRoute,
          costing: navigationCosting,
          language: guidanceLanguage,
          cues: cachedGuidance.cues,
          isReady: true,
        });
        return;
      }

      const simplifiedRoute = getReducedLocations(navigationRoute, MAX_INSTRUCTION_POINTS);
      const request = prepareInstructions({
        shape: simplifiedRoute.map(({ coords }) => ({ lat: coords.latitude, lon: coords.longitude })),
        costing: navigationCosting,
        language: guidanceLanguage,
      });
      abortRequest = () => request.abort();
      const response = await request.unwrap();
      if (!isCurrent) return;

      const valhallaCues = createValhallaNavigationCues(response.legs, navigationRoute);
      setPreparedGuidance({
        trackId: navigationTrackId,
        route: navigationRoute,
        costing: navigationCosting,
        language: guidanceLanguage,
        cues: valhallaCues.length ? valhallaCues : geometricCues,
        isReady: true,
      });
      if (!valhallaCues.length) return;
      void saveActivityNavigationGuidance(navigationTrackId, {
        fingerprint,
        costing: navigationCosting,
        language: guidanceLanguage,
        cues: valhallaCues,
      }).catch(() => undefined);
    })().catch(() => {
      if (!isCurrent) return;
      setPreparedGuidance({
        trackId: navigationTrackId,
        route: navigationRoute,
        costing: navigationCosting,
        language: guidanceLanguage,
        cues: geometricCues,
        isReady: true,
      });
    });

    return () => {
      isCurrent = false;
      abortRequest?.();
    };
  }, [geometricCues, guidanceLanguage, navigationCosting, navigationRoute, navigationTrackId, prepareInstructions]);

  const navigationProgressMeters = useMemo(() => {
    const accuracy = currentPosition?.coords.accuracy;
    if (
      !navigationRoute ||
      !currentPosition ||
      navigationRoute.length < 2 ||
      typeof accuracy !== 'number' ||
      !Number.isFinite(accuracy) ||
      accuracy > MAX_CONFIDENT_NAVIGATION_ACCURACY_METERS
    ) {
      return null;
    }
    return getNavigationProgressMeters(currentPosition, navigationRoute);
  }, [currentPosition, navigationRoute]);

  const nextCue =
    cues.find(
      ({ distanceAlongRouteMeters }) =>
        navigationProgressMeters === null || distanceAlongRouteMeters - navigationProgressMeters >= -20,
    ) ?? null;
  const distanceToNextCueMeters =
    nextCue && navigationProgressMeters !== null
      ? Math.max(0, nextCue.distanceAlongRouteMeters - navigationProgressMeters)
      : null;

  useEffect(() => {
    if (!isNavigationActive || navigationAlertsMuted) {
      stopActivitySpeech();
      return;
    }
    if (
      !isGuidanceReady ||
      !navigationTrackId ||
      !navigationRoute ||
      !currentPosition ||
      !nextCue ||
      distanceToNextCueMeters === null
    ) {
      return;
    }

    const { accuracy } = currentPosition.coords;
    if (
      typeof accuracy !== 'number' ||
      !Number.isFinite(accuracy) ||
      accuracy > MAX_CONFIDENT_NAVIGATION_ACCURACY_METERS
    ) {
      return;
    }
    const distanceFromRoute = getDistanceToRouteMeters(currentPosition, navigationRoute);
    if (
      distanceFromRoute === null ||
      distanceFromRoute > MAX_TRACK_DISTANCE_FOR_TURN_VOICE_METERS ||
      distanceFromRoute > getNavigationAlertDistanceMeters(navigationAlertDistanceMeters)
    ) {
      return;
    }

    const voiceLeadDistance =
      navigationCosting === 'bicycle' ? BICYCLE_VOICE_LEAD_METERS : PEDESTRIAN_VOICE_LEAD_METERS;
    if (distanceToNextCueMeters > voiceLeadDistance) return;
    const previousCue = lastSpokenCue.current;
    if (
      previousCue?.id === nextCue.id ||
      (previousCue &&
        Math.abs(previousCue.distanceAlongRouteMeters - nextCue.distanceAlongRouteMeters) <
          MIN_DISTANCE_BETWEEN_REPLACED_CUES_METERS)
    ) {
      return;
    }

    lastSpokenCue.current = { id: nextCue.id, distanceAlongRouteMeters: nextCue.distanceAlongRouteMeters };
    speakActivityMessage(getVoiceText(nextCue, distanceToNextCueMeters, language), language, activityVoiceIdentifier);
  }, [
    activityVoiceIdentifier,
    currentPosition,
    distanceToNextCueMeters,
    isGuidanceReady,
    isNavigationActive,
    language,
    navigationAlertDistanceMeters,
    navigationAlertsMuted,
    navigationCosting,
    navigationRoute,
    navigationTrackId,
    nextCue,
  ]);

  return {
    cues,
    nextCue,
    distanceToNextCueMeters,
    progressMeters: navigationProgressMeters,
  };
}
