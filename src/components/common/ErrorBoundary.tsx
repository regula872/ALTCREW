import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

/**
 * Production-Grade Global Error Boundary
 * Traps unhandled component lifecycle & render crashes, preventing white-screen app exits.
 * Displays a branded retro-athletic recovery view with tactile retry capabilities.
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    // Production telemetry / crash reporting point
    console.error('[ERROR_BOUNDARY] Uncaught UI render crash caught:', error, errorInfo?.componentStack);
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
    this.props.onReset?.();
  };

  toggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }));
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <SafeAreaView style={styles.container}>
          <ScrollView contentContainerStyle={styles.scrollContent} bounces={false}>
            {/* Header / Brand Icon */}
            <View style={styles.iconCircle}>
              <Ionicons name="warning-outline" size={48} color="#08090C" />
            </View>

            {/* Error Announcement */}
            <Text style={styles.tagline}>SESSION PAUSED</Text>
            <Text style={styles.title}>OFF TRACK.</Text>
            <Text style={styles.subtitle}>
              We ran into an unexpected obstacle while rendering this screen. Your session data and credentials remain securely preserved.
            </Text>

            {/* Action Buttons */}
            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={this.handleReset}
                activeOpacity={0.85}
              >
                <Ionicons name="reload" size={16} color="#FFF2DC" style={{ marginRight: 6 }} />
                <Text style={styles.retryBtnText}>RETRY & RECOVER</Text>
              </TouchableOpacity>
            </View>

            {/* Developer Diagnostic Details (Collapsible) */}
            <TouchableOpacity
              onPress={this.toggleDetails}
              style={styles.detailsToggle}
              activeOpacity={0.7}
            >
              <Text style={styles.detailsToggleText}>
                {this.state.showDetails ? 'HIDE DIAGNOSTIC DETAILS ▲' : 'VIEW TECHNICAL DETAILS ▼'}
              </Text>
            </TouchableOpacity>

            {this.state.showDetails && (
              <View style={styles.detailsBox}>
                <Text style={styles.errorName}>{this.state.error?.toString()}</Text>
                {this.state.errorInfo?.componentStack && (
                  <Text style={styles.stackTrace}>
                    {this.state.errorInfo.componentStack.trim()}
                  </Text>
                )}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF2DC',
  },
  scrollContent: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100%',
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FF5500',
    borderWidth: 2.5,
    borderColor: '#08090C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#08090C',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FF5500',
    letterSpacing: 1.5,
    fontFamily: 'sans-serif-condensed',
    marginBottom: 4,
  },
  title: {
    fontSize: 44,
    fontWeight: '900',
    color: '#08090C',
    letterSpacing: -1,
    fontFamily: 'sans-serif-condensed',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 320,
    marginBottom: 28,
  },
  btnRow: {
    width: '100%',
    maxWidth: 280,
    gap: 12,
    marginBottom: 24,
  },
  retryBtn: {
    backgroundColor: '#08090C',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#08090C',
    shadowColor: '#08090C',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 0,
    elevation: 2,
  },
  retryBtnText: {
    color: '#FFF2DC',
    fontSize: 13,
    fontWeight: '900',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.8,
  },
  detailsToggle: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  detailsToggleText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
    fontFamily: 'sans-serif-condensed',
  },
  detailsBox: {
    marginTop: 14,
    width: '100%',
    backgroundColor: '#08090C',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#08090C',
  },
  errorName: {
    color: '#FF7347',
    fontSize: 12,
    fontWeight: '800',
    fontFamily: 'monospace',
    marginBottom: 6,
  },
  stackTrace: {
    color: '#94A3B8',
    fontSize: 10,
    fontFamily: 'monospace',
    lineHeight: 14,
  },
});
