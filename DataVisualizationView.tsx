import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  Pressable,
  useColorScheme,
} from 'react-native';
import { CartesianChart, Line, Scatter } from 'victory-native';
import { useFont } from '@shopify/react-native-skia';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { get_data } from './datalayer';

const screenWidth = Dimensions.get('window').width;
const screenHeight = Dimensions.get('window').height;

interface DataPoint extends Record<string, unknown> {
  x: number;
  y: number;
  timestamp: Date;
}

interface ChartData {
  chartData: DataPoint[];
}

type TimePeriod = '1h' | '1d' | '1w' | '1m' | '6m';

interface DataConfig {
  columnName: string;
  title: string;
  unit: string;
  color: string;
  yAxisFormatter?: (value: number) => string;
  customStats?: (data: DataPoint[]) => { label: string; value: string }[];
  customTimeFormat?: (date: Date, period: TimePeriod) => string;
}

interface DataVisualizationViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
  config: DataConfig;
}

// Default time formatting function
const defaultTimeFormat = (date: Date, period: TimePeriod): string => {
  switch(period) {
    case '1h':
      return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    case '1d':
      return `${date.getHours()}:00`;
    case '1w':
      return `${date.getMonth() + 1}/${date.getDate()}`;
    case '1m':
    case '6m':
      return `${date.getMonth() + 1}/${date.getDate()}`;
    default:
      return '';
  }
};

// Default stats calculation
const defaultStats = (data: DataPoint[], unit: string) => {
  if (data.length === 0) return [
    { label: 'Average', value: `-- ${unit}` },
    { label: 'Latest', value: `-- ${unit}` }
  ];

  const average = Math.round(data.reduce((sum, point) => sum + point.y, 0) / data.length);
  const latest = data[data.length - 1].y;

  return [
    { label: 'Average', value: `${average} ${unit}` },
    { label: 'Latest', value: `${latest} ${unit}` }
  ];
};

// Fetch and process data
const fetchData = async (config: DataConfig, period: TimePeriod, userId: string): Promise<ChartData> => {
  try {
    const apiData = await get_data({
      column_name: config.columnName,
      time_range: period,
      user_id: userId,
      limit: 100
    });

    if (!apiData || apiData.length === 0) {
      return { chartData: [] };
    }

    // Parse and convert data
    const chartData: DataPoint[] = apiData
      .map((item: any[]) => {
        if (Array.isArray(item) && item.length >= 2) {
          const value = typeof item[0] === 'number' ? item[0] : parseFloat(item[0]);
          const timestamp = new Date(item[1]);
          
          if (!isNaN(value) && !isNaN(timestamp.getTime())) {
            return { 
              x: timestamp.getTime(),
              y: value, 
              timestamp 
            };
          }
        }
        return null;
      })
      .filter((item): item is DataPoint => item !== null)
      .sort((a, b) => a.x - b.x);

    return { chartData };
  } catch (error) {
    console.error(`Error fetching ${config.columnName} data:`, error);
    return { chartData: [] };
  }
};

const DataVisualizationView: React.FC<DataVisualizationViewProps> = ({ navigation, route, config }) => {
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('1d');
  const [data, setData] = useState<ChartData>({ chartData: [] });
  const [isLoading, setIsLoading] = useState(false);

  const isDarkMode = useColorScheme() === 'dark';
  const userId = route?.params?.userHealthData?.user_data_field?.user_id || 'default_user';

  const timePeriods = [
    { key: '1h' as TimePeriod, label: '1 Hour' },
    { key: '1d' as TimePeriod, label: '1 Day' },
    { key: '1w' as TimePeriod, label: '1 Week' },
    { key: '1m' as TimePeriod, label: '1 Month' },
    { key: '6m' as TimePeriod, label: '6 Months' },
  ];

  // Load the Arial font
  const font = useFont(require('./assets/Arial.ttf'), 12);

  // Load data when component mounts or period changes
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const fetchedData = await fetchData(config, selectedPeriod, userId);
      console.log(fetchedData);
      setData(fetchedData);
      setIsLoading(false);
    };
    
    loadData();
  }, [selectedPeriod, userId, config.columnName]);

  // Calculate stats using custom function or default
  const stats = config.customStats 
    ? config.customStats(data.chartData)
    : defaultStats(data.chartData, config.unit);

  // Time formatting function
  const formatTime = config.customTimeFormat || defaultTimeFormat;

  return (
    <ScrollView style={[styles.container, { backgroundColor: '#F2F2E0' }]}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>
      </View>

      {/* Time Period Selector */}
      <View style={styles.periodContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {timePeriods.map(period => (
            <Pressable
              key={period.key}
              style={[
                styles.periodButton,
                selectedPeriod === period.key && styles.periodButtonActive
              ]}
              onPress={() => setSelectedPeriod(period.key)}
            >
              <Text style={[
                styles.periodButtonText,
                selectedPeriod === period.key && styles.periodButtonTextActive
              ]}>
                {period.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Chart */}
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>{config.title}</Text>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading {config.title.toLowerCase()} data...</Text>
          </View>
        ) : data.chartData.length > 0 ? (
          <View style={styles.chartWrapper}>
            <View style={{ height: screenHeight * 0.3, width: screenWidth * 0.8, alignSelf: 'center' }}>
              <CartesianChart
                data={data.chartData}
                xKey="x"
                yKeys={["y"]}
                axisOptions={{
                  font,
                  tickCount: 5,
                  lineColor: config.color,
                  labelColor: "#4A4A4A",
                  formatXLabel: (value) => {
                    if (typeof value === 'number') {
                      const date = new Date(value);
                      return formatTime(date, selectedPeriod);
                    }
                    return String(value);
                  },
                  formatYLabel: config.yAxisFormatter || ((value) => `${Math.round(Number(value))}`)
                }}
              >
                {({ points }) => (
                  <>
                    <Line
                      points={points.y}
                      color={config.color}
                      strokeWidth={3}
                    />
                    <Scatter
                      points={points.y}
                      radius={4}
                      color={config.color}
                    />
                  </>
                )}
              </CartesianChart>
            </View>
            <Text style={styles.dataPointsText}>
              {data.chartData.length} data points • {selectedPeriod}
            </Text>
          </View>
        ) : (
          <View style={styles.noDataContainer}>
            <Text style={styles.noDataTitle}>No {config.title} Data</Text>
            <Text style={styles.noDataText}>
              No {config.title.toLowerCase()} data available for the selected time period ({selectedPeriod}).
            </Text>
          </View>
        )}
      </View>

      {/* Current Stats */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>Current Statistics</Text>
        <View style={styles.statsRow}>
          {stats.map((stat, index) => (
            <View key={index} style={styles.statCard}>
              <Text style={styles.statLabel}>{stat.label}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Refresh Button */}
      <Pressable 
        style={styles.refreshButton} 
        onPress={() => {
          setIsLoading(true);
          fetchData(config, selectedPeriod, userId).then(fetchedData => {
            setData(fetchedData);
            setIsLoading(false);
          });
        }}
      >
        <Text style={styles.refreshButtonText}>Refresh Data</Text>
      </Pressable>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#F8F4E3',
    padding: 12,
    borderRadius: 12,
    marginRight: 16,
    borderWidth: 2,
    borderColor: '#E5E0D1',
  },
  backButtonText: {
    color: '#4A4A4A',
    fontSize: 16,
    fontWeight: '500',
  },
  periodContainer: {
    marginBottom: 24,
  },
  periodButton: {
    backgroundColor: '#F8F4E3',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#E5E0D1',
  },
  periodButtonActive: {
    backgroundColor: '#97bfb4',
    borderColor: '#97bfb4',
  },
  periodButtonText: {
    color: '#4A4A4A',
    fontSize: 16,
    fontWeight: '500',
  },
  periodButtonTextActive: {
    color: '#333',
    fontWeight: '600',
  },
  chartContainer: {
    backgroundColor: '#F8F4E3',
    borderRadius: 16,
    padding: 8,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#E5E0D1',
  },
  chartTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4A4A4A',
    marginBottom: 8,
    textAlign: 'center',
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  loadingContainer: {
    height: 320,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#4A4A4A',
    fontWeight: '500',
  },
  noDataContainer: {
    height: 320,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDataTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4A4A4A',
    marginBottom: 16,
  },
  noDataText: {
    fontSize: 18,
    color: '#4A4A4A',
    fontWeight: '500',
    textAlign: 'center',
  },
  statsContainer: {
    backgroundColor: '#F8F4E3',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#E5E0D1',
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#4A4A4A',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
  },
  statCard: {
    alignItems: 'center',
    backgroundColor: '#97bfb4',
    borderRadius: 12,
    padding: 16,
    minWidth: 120,
    margin: 4,
  },
  statLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  refreshButton: {
    backgroundColor: '#97bfb4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#E5E0D1',
  },
  refreshButtonText: {
    color: '#333',
    fontSize: 18,
    fontWeight: '600',
  },
  dataPointsText: {
    color: '#4A4A4A',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 16,
  },
});

export default DataVisualizationView; 