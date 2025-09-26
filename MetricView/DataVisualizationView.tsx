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
import { get_data } from '../datalayer';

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
  customTimeFormat?: (value: number, period: TimePeriod) => string;
}

interface DataVisualizationViewProps {
  navigation: NativeStackNavigationProp<any>;
  route?: any;
  config: DataConfig;
}

// Convert UTC timestamp to local time
const convertUTCToLocal = (utcTimestamp: string | number | Date): Date => {
  let utcDate: Date;
  
  if (typeof utcTimestamp === 'string') {
    // Handle different UTC string formats
    if (utcTimestamp.endsWith('Z') || utcTimestamp.includes('+') || utcTimestamp.includes('UTC')) {
      // Already has timezone info
      utcDate = new Date(utcTimestamp);
    } else {
      // Assume it's UTC and add 'Z' suffix
      utcDate = new Date(utcTimestamp + (utcTimestamp.includes('T') ? 'Z' : ''));
    }
  } else if (typeof utcTimestamp === 'number') {
    // Unix timestamp (milliseconds or seconds)
    utcDate = new Date(utcTimestamp > 1e10 ? utcTimestamp : utcTimestamp * 1000);
  } else {
    // Already a Date object
    utcDate = new Date(utcTimestamp);
  }
  

  if (isNaN(utcDate.getTime())) {
    console.warn('Invalid timestamp received:', utcTimestamp);
    return new Date(); 
  }
  
  return utcDate;
};

// Default time formatting function
const defaultTimeFormat = (value: number, period: TimePeriod): string => {
  const date = new Date(value);
  
  switch(period) {
    case '1h':
      // Show 12-hour format with AM/PM
      const hours = date.getHours();
      const minutes = date.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours % 12 || 12;
      return `${displayHours}:${minutes.toString().padStart(2, '0')} ${ampm}`;
    case '1d':
      // Show 12-hour format with AM/PM
      const dayHours = date.getHours();
      const dayAmpm = dayHours >= 12 ? 'PM' : 'AM';
      const dayDisplayHours = dayHours % 12 || 12;
      return `${dayDisplayHours}:00 ${dayAmpm}`;
    case '1w':
      return `${date.getMonth() + 1}/${date.getDate()}`;
    case '1m':
      return `${date.getMonth() + 1}/${date.getDate()}`;
    case '6m':
      return `${date.getMonth() + 1}/${date.getDate()}`;
    default:
      const defaultHours = date.getHours();
      const defaultMinutes = date.getMinutes();
      const defaultAmpm = defaultHours >= 12 ? 'PM' : 'AM';
      const defaultDisplayHours = defaultHours % 12 || 12;
      return `${defaultDisplayHours}:${defaultMinutes.toString().padStart(2, '0')} ${defaultAmpm}`;
  }
};

// Default stats calculation
const defaultStats = (data: DataPoint[], unit: string) => {
  if (data.length === 0) return [
    { label: 'Average', value: `-- ${unit}` },
    { label: 'Latest', value: `-- ${unit}` }
  ];

  const average = Math.round(data.reduce((sum, point) => sum + point.y, 0) / data.length);
  const latest = data[data.length - 1].y.toFixed(2);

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
          
          // Convert UTC timestamp to local time
          const utcTimestamp = item[1];
          const localTimestamp = convertUTCToLocal(utcTimestamp);
          
          if (!isNaN(value) && !isNaN(localTimestamp.getTime())) {
            return { 
              x: localTimestamp.getTime(),
              y: value, 
              timestamp: localTimestamp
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

  const userId = route?.params?.userHealthData?.user_data_field?.user_id || 'default_user';

  const timePeriods = [
    { key: '1d' as TimePeriod, label: '1 Day' },
    { key: '1w' as TimePeriod, label: '1 Week' },
    { key: '1m' as TimePeriod, label: '1 Month' },
    { key: '6m' as TimePeriod, label: '6 Months' },
  ];

  const font = useFont(require('../assets/Arial.ttf'), 12);

  // Define responsive styles based on screen dimensions
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      padding: Math.min(screenWidth * 0.05, 20), // 5% of screen width, max 20px
      paddingTop: screenHeight * 0.08,
      paddingBottom: screenHeight * 0.05, // Add bottom padding to prevent cutoff
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: screenHeight * 0.03, 
    },
    backButton: {
      backgroundColor: '#F8F4E3',
      padding: screenWidth * 0.03, 
      borderRadius: Math.max(screenWidth * 0.03, 12), 
      marginRight: screenWidth * 0.04, 
      borderWidth: 2,
      borderColor: '#E5E0D1',
    },
    backButtonText: {
      color: '#4A4A4A',
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
    },
    periodContainer: {
      marginBottom: screenHeight * 0.03, 
    },
    periodButton: {
      backgroundColor: '#F8F4E3',
      paddingHorizontal: screenWidth * 0.04, 
      paddingVertical: screenHeight * 0.015, 
      borderRadius: Math.max(screenWidth * 0.03, 12), 
      marginRight: screenWidth * 0.03, 
      borderWidth: 2,
      borderColor: '#E5E0D1',
    },
    periodButtonActive: {
      backgroundColor: '#ee975d',
      borderColor: '#ee975d',
    },
    periodButtonText: {
      color: '#4A4A4A',
      fontSize: Math.max(screenWidth * 0.04, 14),
      fontWeight: '500',
    },
    periodButtonTextActive: {
      color: '#333',
      fontWeight: '600',
    },
    chartContainer: {
      backgroundColor: '#F8F4E3',
      borderRadius: Math.max(screenWidth * 0.04, 16), 
      padding: Math.min(screenWidth * 0.02, 8), // 2% of screen width, max 8px
      marginBottom: screenHeight * 0.04, // Increase bottom margin
      borderWidth: 2,
      borderColor: '#E5E0D1',
    },
    chartTitle: {
      fontSize: Math.max(screenWidth * 0.05, 18), 
      fontWeight: '600',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.01, 
      textAlign: 'center',
    },
    chartWrapper: {
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
    },
    loadingContainer: {
      height: screenHeight * 0.3, 
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      fontSize: Math.max(screenWidth * 0.045, 16), 
      color: '#4A4A4A',
      fontWeight: '500',
    },
    noDataContainer: {
      height: screenHeight * 0.3, 
      justifyContent: 'center',
      alignItems: 'center',
    },
    noDataTitle: {
      fontSize: Math.max(screenWidth * 0.05, 18), 
      fontWeight: '600',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.02, 
    },
    noDataText: {
      fontSize: Math.max(screenWidth * 0.045, 16), 
      color: '#4A4A4A',
      fontWeight: '500',
      textAlign: 'center',
    },
    statsContainer: {
      backgroundColor: '#F8F4E3',
      borderRadius: Math.max(screenWidth * 0.04, 16), 
      padding: Math.min(screenWidth * 0.04, screenHeight * 0.02), // Responsive padding
      marginBottom: screenHeight * 0.05, // Increase bottom margin
      borderWidth: 2,
      borderColor: '#E5E0D1',
      minHeight: Math.min(screenHeight * 0.08, 80), // Responsive container height
      alignItems: 'center', // Center content horizontally
    },
    statsTitle: {
      fontSize: Math.min(screenWidth * 0.045, screenHeight * 0.018, 16), // Responsive font size
      fontWeight: '600',
      color: '#4A4A4A',
      marginBottom: screenHeight * 0.015, // Reduced margin
      textAlign: 'center',
    },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'center', // Center the cards
      flexWrap: 'nowrap', // Prevent wrapping to maintain 2 columns
      width: '100%',
      gap: screenWidth * 0.04, // Add consistent gap between cards
      alignItems: 'center', // Center align items vertically
    },
    statCard: {
      alignItems: 'center',
      backgroundColor: '#ee975d',
      borderRadius: Math.max(screenWidth * 0.03, 12), 
      padding: Math.min(screenWidth * 0.03, screenHeight * 0.015), // Smaller responsive padding
      width: Math.min(screenWidth * 0.35, 150), // Fixed width for consistent sizing
      height: Math.min(screenHeight * 0.06, 60), // Smaller responsive height
      justifyContent: 'center',
    },
    statLabel: {
      fontSize: Math.min(screenWidth * 0.035, screenHeight * 0.015, 14), // Smaller responsive font size
      color: '#333',
      marginBottom: screenHeight * 0.005, // Minimal margin
      fontWeight: '500',
      textAlign: 'center',
    },
    statValue: {
      fontSize: Math.min(screenWidth * 0.05, screenHeight * 0.02, 18), // Smaller responsive font size
      fontWeight: 'bold',
      color: '#000',
      textAlign: 'center',
    },
    refreshButton: {
      backgroundColor: '#ee975d',
      padding: screenWidth * 0.04, 
      borderRadius: Math.max(screenWidth * 0.03, 12), 
      alignItems: 'center',
      marginBottom: screenHeight * 0.025, 
      borderWidth: 2,
      borderColor: '#E5E0D1',
    },
    refreshButtonText: {
      color: '#333',
      fontSize: Math.max(screenWidth * 0.045, 16), 
      fontWeight: '600',
    },
    dataPointsText: {
      color: '#4A4A4A',
      fontSize: Math.max(screenWidth * 0.04, 14), 
      fontWeight: '500',
      marginTop: screenHeight * 0.02, 
    },
  });

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const fetchedData = await fetchData(config, selectedPeriod, userId);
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

  // Calculate x-axis domain with padding
  const xValues = data.chartData.map(d => d.x);
  const xMin = xValues.length ? Math.min(...xValues) : 0;
  const xMax = xValues.length ? Math.max(...xValues) : 1;
  
  // Expand the x-axis range with more generous padding to prevent cramped ticks
  const xRange = xMax - xMin;
  let expandedXMin, expandedXMax;
  
  if (xRange > 0) {
    // For multiple data points, use 40% padding on each side for better spacing
    const padding = xRange * 0.4;
    expandedXMin = xMin - padding;
    expandedXMax = xMax + padding;
  } else {
    // For single data point, use a fixed 6-hour window (3 hours on each side)
    const sixHours = 6 * 60 * 60 * 1000; // 6 hours in milliseconds
    expandedXMin = xMin - sixHours;
    expandedXMax = xMax + sixHours;
  }

  // Calculate y-axis domain with expanded range to reduce tick density
  const yValues = data.chartData.map(d => d.y);
  const yMin = yValues.length ? Math.min(...yValues) : 0;
  const yMax = yValues.length ? Math.max(...yValues) : 1;
  const yRange = yMax - yMin;
  
  // Expand the y-axis range with fixed padding to reduce tick density
  const fixedYPadding = 2; // Fixed 2 unit padding on each side
  const expandedYMin = yMin - fixedYPadding;
  const expandedYMax = yMax + fixedYPadding;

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
                domain={{ 
                  x: [expandedXMin, expandedXMax],
                  y: [expandedYMin, expandedYMax]
                }}
                axisOptions={{
                  font,
                  lineColor: config.color,
                  labelColor: "#4A4A4A",
                  formatXLabel: (value) => {
                    if (typeof value === 'number') {
                      return formatTime(value, selectedPeriod);
                    }
                    return String(value);
                  },
                  formatYLabel: config.yAxisFormatter || ((value) => String(value)),
                  tickCount: 4
                }}
                padding={{
                  left: Math.max(24, screenWidth * 0.05),
                  right: Math.max(32, screenWidth * 0.08),
                  top: Math.max(16, screenHeight * 0.01),
                  bottom: Math.max(32, screenHeight * 0.03)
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
              {data.chartData.length} data points • {selectedPeriod} • Local time ({Intl.DateTimeFormat().resolvedOptions().timeZone})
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
    </ScrollView>
  );
};

export default DataVisualizationView; 