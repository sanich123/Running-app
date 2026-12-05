import { View, StyleSheet } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { useAppSelector, useAppShallowSelector } from '@R/typed-hooks';
import { useActivitySportParams } from '../activity-params';
import { MAP_METRICS } from './const';
import MetricsItem from './metrics-item/metrics-item';
import {
  formatActivityTrackingDuration,
  getLiveAverageMetric,
  getLiveInstantMetric,
  getLiveLastKmMetric,
  getLiveTopMetric,
} from './utils';

export default function Metrics({ isExpanded = false }: { isExpanded?: boolean }) {
  const { colors } = useTheme();
  const { kilometresSplit, altitude, currentPace, duration, distance, steps } = useAppShallowSelector(
    ({ location }) => ({
      kilometresSplit: location.kilometresSplit,
      altitude: location.altitude,
      currentPace: location.currentPace,
      duration: location.duration,
      distance: location.distance,
      steps: location.steps,
    }),
  );
  const { language } = useAppSelector(({ settings }) => settings);
  const { sport } = useActivitySportParams();
  const primaryTextColor = colors.onSurface;
  const secondaryTextColor = colors.onSurfaceVariant;
  const formattedDuration = formatActivityTrackingDuration(duration);
  const formattedDistance = (distance / 1000).toFixed(2);
  const lastKmSplit = kilometresSplit?.length > 0 ? kilometresSplit[kilometresSplit.length - 1] : undefined;
  const instantMetric = getLiveInstantMetric({ sport, currentPace, language });
  const averageMetric = getLiveAverageMetric({ sport, distance, duration, language });
  const lastKmMetric = getLiveLastKmMetric({ sport, split: lastKmSplit, language });
  const topMetric = getLiveTopMetric({ sport, altitude, steps, language });

  return (
    <View style={styles.layout}>
      <View style={styles.duration}>
        <Text
          testID="activity-duration-metric"
          variant="displaySmall"
          style={[styles.durationValue, { color: primaryTextColor }]}>
          {formattedDuration}
        </Text>
        <Text variant="bodySmall" style={{ color: secondaryTextColor }}>
          {MAP_METRICS[language].time}
        </Text>
      </View>
      <View style={styles.metricRow}>
        <MetricsItem
          isMapVisible
          title={MAP_METRICS[language].distance}
          metric={`${formattedDistance} ${MAP_METRICS[language].km}`}
          isCentral
          titleColor={secondaryTextColor}
          metricColor={primaryTextColor}
        />
        <MetricsItem
          isMapVisible
          title={instantMetric.title}
          metric={instantMetric.metric}
          isCentral
          titleColor={secondaryTextColor}
          metricColor={primaryTextColor}
        />
        <MetricsItem
          isMapVisible
          title={averageMetric.title}
          metric={averageMetric.metric}
          isCentral
          titleColor={secondaryTextColor}
          metricColor={primaryTextColor}
        />
      </View>
      {isExpanded ? (
        <View style={styles.expandedMetricRow}>
          <View style={styles.expandedMetric}>
            <Text variant="bodySmall" style={{ color: secondaryTextColor }}>
              {topMetric.title}
            </Text>
            <Text variant="titleLarge" style={{ color: primaryTextColor }}>
              {topMetric.metric}
            </Text>
          </View>
          <View style={styles.expandedMetric}>
            <Text variant="bodySmall" style={{ color: secondaryTextColor }}>
              {MAP_METRICS[language].lastKm}
            </Text>
            <Text variant="titleLarge" style={{ color: primaryTextColor }}>
              {lastKmMetric}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  layout: { gap: 8 },
  duration: { alignItems: 'center', gap: 2 },
  durationValue: { fontSize: 48, fontVariant: ['tabular-nums'], fontWeight: '700', lineHeight: 52 },
  metricRow: { flexDirection: 'row', height: 74 },
  expandedMetricRow: { flexDirection: 'row', gap: 12 },
  expandedMetric: { alignItems: 'center', flex: 1, gap: 4 },
});
