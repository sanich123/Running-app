import type { PropsWithChildren } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { LANGUAGES } from '@const/enums';
import { mockStore } from '@T/utils/mock-store';
import useNavigationGuidance from './use-navigation-guidance';
import type { ActivityLocation } from '@S/card/types';
import type { LocationObject } from 'expo-location';

const mockPrepareInstructions = jest.fn();
const mockReadGuidance = jest.fn();
const mockSaveGuidance = jest.fn();
const mockSpeak = jest.fn();
const mockStopSpeech = jest.fn();

jest.mock('@R/services/activity/activity', () => ({
  usePrepareActivityNavigationInstructionsMutation: () => [mockPrepareInstructions],
}));

jest.mock('@U/activity-track/track-library', () => ({
  readSavedActivityNavigationGuidance: (...args: unknown[]) => mockReadGuidance(...args),
  saveActivityNavigationGuidance: (...args: unknown[]) => mockSaveGuidance(...args),
}));

jest.mock('@U/speech/activity-voice', () => ({
  speakActivityMessage: (...args: unknown[]) => mockSpeak(...args),
  stopActivitySpeech: () => mockStopSpeech(),
}));

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digestStringAsync: jest.fn(async () => 'route-fingerprint'),
}));

function location(latitude: number, longitude: number): ActivityLocation {
  return { coords: { latitude, longitude } };
}

function encodePolyline6(coordinates: [number, number][]) {
  let previousLatitude = 0;
  let previousLongitude = 0;
  return coordinates
    .map(([longitude, latitude]) => {
      const currentLatitude = Math.round(latitude * 1_000_000);
      const currentLongitude = Math.round(longitude * 1_000_000);
      const encodeValue = (value: number) => {
        let result = value < 0 ? ~(value << 1) : value << 1;
        let encoded = '';
        while (result >= 0x20) {
          encoded += String.fromCharCode((0x20 | (result & 0x1f)) + 63);
          result >>= 5;
        }
        encoded += String.fromCharCode(result + 63);
        return encoded;
      };
      const encoded =
        encodeValue(currentLatitude - previousLatitude) + encodeValue(currentLongitude - previousLongitude);
      previousLatitude = currentLatitude;
      previousLongitude = currentLongitude;
      return encoded;
    })
    .join('');
}

function getNavigationProps(route: ActivityLocation[], isMuted = false) {
  return {
    navigationTrackId: 'track-1',
    navigationRoute: route,
    trackSport: 'running',
    currentPosition: {
      coords: {
        latitude: route[0]?.coords.latitude ?? 55.7,
        longitude: route[0]?.coords.longitude ?? 37.6,
        accuracy: 5,
      },
      timestamp: Date.now(),
    } as LocationObject,
    isNavigationActive: true,
    navigationAlertsMuted: isMuted,
    navigationAlertDistanceMeters: 100,
    language: LANGUAGES.russian,
    activityVoiceIdentifier: null,
  };
}

function createWrapper() {
  return ({ children }: PropsWithChildren) => <Provider store={mockStore}>{children}</Provider>;
}

describe('useNavigationGuidance', () => {
  const route = [
    location(55.7, 37.6),
    location(55.7, 37.6002),
    location(55.7, 37.6004),
    location(55.7002, 37.6004),
    location(55.7004, 37.6004),
  ];
  const matchedShape = encodePolyline6([
    [37.6, 55.7],
    [37.6002, 55.7],
    [37.6004, 55.7],
    [37.6004, 55.7002],
    [37.6004, 55.7004],
  ]);

  beforeEach(() => {
    jest.clearAllMocks();
    mockReadGuidance.mockResolvedValue(null);
    mockSaveGuidance.mockResolvedValue(undefined);
    mockPrepareInstructions.mockReturnValue({
      abort: jest.fn(),
      unwrap: async () => ({
        legs: [
          {
            shape: matchedShape,
            maneuvers: [
              { type: 1, beginShapeIndex: 0, instruction: 'Старт.', voiceInstruction: 'Старт.' },
              {
                type: 10,
                beginShapeIndex: 2,
                instruction: 'Поверните направо.',
                voiceInstruction: 'Через 20 метров поверните направо.',
              },
            ],
          },
        ],
      }),
    });
  });

  it('prepares Valhalla turns, caches them locally and speaks the next turn once', async () => {
    const { result } = await renderHook(() => useNavigationGuidance(getNavigationProps(route)), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.cues[0]?.source).toBe('valhalla'));
    expect(mockPrepareInstructions).toHaveBeenCalledWith({
      shape: route.map(({ coords }) => ({ lat: coords.latitude, lon: coords.longitude })),
      costing: 'pedestrian',
      language: 'ru-RU',
    });
    expect(mockSaveGuidance).toHaveBeenCalledWith(
      'track-1',
      expect.objectContaining({ fingerprint: 'route-fingerprint', costing: 'pedestrian', language: 'ru-RU' }),
    );
    expect(mockSpeak).toHaveBeenCalledWith('Через 20 метров поверните направо.', LANGUAGES.russian, null);
    expect(result.current.nextCue?.instruction).toBe('Поверните направо.');
  });

  it('uses matching local guidance without calling the backend', async () => {
    mockReadGuidance.mockResolvedValue({
      fingerprint: 'route-fingerprint',
      costing: 'pedestrian',
      language: 'ru-RU',
      cues: [
        {
          id: 'cached-turn',
          coordinate: [37.6, 55.7],
          distanceAlongRouteMeters: 20,
          direction: 'right',
          instruction: 'Кэшированное указание.',
          voiceInstruction: 'Кэшированное указание.',
          source: 'valhalla',
        },
      ],
    });
    const { result } = await renderHook(() => useNavigationGuidance(getNavigationProps(route, true)), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.nextCue?.id).toBe('cached-turn'));
    expect(mockPrepareInstructions).not.toHaveBeenCalled();
    expect(mockSpeak).not.toHaveBeenCalled();
    expect(mockStopSpeech).toHaveBeenCalled();
  });

  it('keeps geometric turns available if Valhalla is unavailable', async () => {
    mockPrepareInstructions.mockReturnValue({
      abort: jest.fn(),
      unwrap: async () => Promise.reject(new Error('offline')),
    });
    const { result } = await renderHook(() => useNavigationGuidance(getNavigationProps(route)), {
      wrapper: createWrapper(),
    });

    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.cues).toEqual(
      expect.arrayContaining([expect.objectContaining({ source: 'geometry', direction: 'left' })]),
    );
    await waitFor(() => expect(mockSpeak).toHaveBeenCalledTimes(1));
  });

  it('uses the bicycle profile and gives English geometric cues after a service failure', async () => {
    mockPrepareInstructions.mockReturnValue({
      abort: jest.fn(),
      unwrap: async () => Promise.reject(new Error('offline')),
    });
    const navigationProps = {
      ...getNavigationProps(route),
      trackSport: 'cycling',
      language: LANGUAGES.english,
    };
    const { result } = await renderHook(() => useNavigationGuidance(navigationProps), {
      wrapper: createWrapper(),
    });

    await waitFor(() =>
      expect(result.current.cues[0]).toMatchObject({
        source: 'geometry',
        direction: 'left',
        instruction: 'Turn left along the route.',
      }),
    );
    await waitFor(() => expect(mockSpeak).toHaveBeenCalledTimes(1));
    expect(mockPrepareInstructions).toHaveBeenCalledWith(
      expect.objectContaining({ costing: 'bicycle', language: 'en-US' }),
    );
    expect(mockSpeak.mock.calls[0]?.[0]).toMatch(/^In \d+ meters\./);
  });

  it('does not speak a turn when GPS places the user more than 70 meters from the route', async () => {
    const navigationProps = getNavigationProps(route);
    navigationProps.currentPosition = {
      ...navigationProps.currentPosition,
      coords: { ...navigationProps.currentPosition.coords, longitude: 37.5986 },
    };
    const { result } = await renderHook(() => useNavigationGuidance(navigationProps), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.cues[0]?.source).toBe('valhalla'));
    expect(result.current.nextCue).not.toBeNull();
    expect(mockSpeak).not.toHaveBeenCalled();
  });
});
