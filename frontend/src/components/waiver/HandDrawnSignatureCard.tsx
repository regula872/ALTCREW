import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
  LayoutChangeEvent,
} from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius } from '../../theme';

export interface Point {
  x: number;
  y: number;
}

export type Stroke = Point[];

interface HandDrawnSignatureCardProps {
  signerName: string;
  onSignatureChange: (hasSignature: boolean, signatureSvgD: string) => void;
  height?: number;
}

export const HandDrawnSignatureCard: React.FC<HandDrawnSignatureCardProps> = ({
  signerName,
  onSignatureChange,
  height = 160,
}) => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [activeStroke, setActiveStroke] = useState<Stroke>([]);
  const [canvasLayout, setCanvasLayout] = useState<{ width: number; height: number; x: number; y: number }>({
    width: 320,
    height,
    x: 0,
    y: 0,
  });

  const activeStrokeRef = useRef<Stroke>([]);
  const strokesRef = useRef<Stroke[]>([]);
  strokesRef.current = strokes;

  // Converts strokes into SVG Path d-string
  const generateSvgD = (allStrokes: Stroke[]): string => {
    return allStrokes
      .map((stroke) => {
        if (!stroke || stroke.length === 0) return '';
        if (stroke.length === 1) {
          return `M ${stroke[0].x} ${stroke[0].y} L ${stroke[0].x + 0.5} ${stroke[0].y + 0.5}`;
        }
        return `M ${stroke[0].x} ${stroke[0].y} ` + stroke.slice(1).map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      })
      .filter(Boolean)
      .join(' ');
  };

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height: h, x, y } = event.nativeEvent.layout;
    setCanvasLayout({ width, height: h, x, y });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt: GestureResponderEvent) => {
          const { locationX, locationY } = evt.nativeEvent;
          const startPt = { x: Math.max(0, locationX), y: Math.max(0, locationY) };
          activeStrokeRef.current = [startPt];
          setActiveStroke([startPt]);
        },
        onPanResponderMove: (evt: GestureResponderEvent, _gestureState: PanResponderGestureState) => {
          const { locationX, locationY } = evt.nativeEvent;
          if (locationX !== undefined && locationY !== undefined) {
            const nextPt = { x: locationX, y: locationY };
            activeStrokeRef.current = [...activeStrokeRef.current, nextPt];
            setActiveStroke([...activeStrokeRef.current]);
          }
        },
        onPanResponderRelease: () => {
          if (activeStrokeRef.current.length > 0) {
            const updated = [...strokesRef.current, activeStrokeRef.current];
            setStrokes(updated);
            activeStrokeRef.current = [];
            setActiveStroke([]);
            const d = generateSvgD(updated);
            onSignatureChange(updated.length > 0, d);
          }
        },
      }),
    [onSignatureChange]
  );

  const handleClear = () => {
    setStrokes([]);
    setActiveStroke([]);
    activeStrokeRef.current = [];
    onSignatureChange(false, '');
  };

  const handleUndo = () => {
    if (strokes.length > 0) {
      const updated = strokes.slice(0, -1);
      setStrokes(updated);
      const d = generateSvgD(updated);
      onSignatureChange(updated.length > 0, d);
    }
  };

  const handleAutoSign = () => {
    const w = Math.max(canvasLayout.width || 300, 260);
    const midY = height / 2 + 10;
    const syntheticStroke: Stroke = [
      { x: 30, y: midY + 10 },
      { x: 50, y: midY - 20 },
      { x: 70, y: midY + 15 },
      { x: 95, y: midY - 10 },
      { x: 120, y: midY + 5 },
      { x: 150, y: midY - 15 },
      { x: 180, y: midY },
      { x: Math.min(w - 30, 220), y: midY - 5 },
    ];
    const updated = [syntheticStroke];
    setStrokes(updated);
    const d = generateSvgD(updated);
    onSignatureChange(true, d);
  };

  const hasDrawn = strokes.length > 0 || activeStroke.length > 0;

  return (
    <View style={styles.cardContainer}>
      {/* Header bar of Signature Card */}
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <Ionicons name="pencil" size={16} color="#FF5500" />
          <Text style={styles.cardHeaderTitle}>E-SIGNATURE CANVAS</Text>
        </View>

        <View style={styles.headerControls}>
          <TouchableOpacity
            onPress={handleAutoSign}
            style={[styles.ctrlBtn, { borderColor: '#FF5500', backgroundColor: '#FFF5EB' }]}
            activeOpacity={0.7}
          >
            <Ionicons name="create" size={13} color="#FF5500" />
            <Text style={[styles.ctrlBtnText, { color: '#FF5500', fontWeight: '800' }]}>AUTO-SIGN</Text>
          </TouchableOpacity>

          {strokes.length > 1 && (
            <TouchableOpacity onPress={handleUndo} style={styles.ctrlBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-undo" size={14} color="#08090C" />
              <Text style={styles.ctrlBtnText}>UNDO</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={handleClear}
            disabled={!hasDrawn}
            style={[styles.ctrlBtn, !hasDrawn && styles.ctrlBtnDisabled]}
            activeOpacity={0.7}
          >
            <Ionicons name="trash-outline" size={14} color={hasDrawn ? '#EF4444' : '#94A3B8'} />
            <Text style={[styles.ctrlBtnText, !hasDrawn && styles.ctrlBtnTextDisabled]}>CLEAR</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Draw Area with PanResponder */}
      <View
        style={[styles.canvasArea, { height }]}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          {/* Baseline signature guide line */}
          <Line
            x1="20"
            y1={height - 34}
            x2={canvasLayout.width - 20}
            y2={height - 34}
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeDasharray="4,4"
          />

          {/* Render already completed strokes */}
          {strokes.map((stroke, idx) => {
            if (!stroke || stroke.length === 0) return null;
            const d =
              `M ${stroke[0].x} ${stroke[0].y} ` +
              stroke.slice(1).map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
            return (
              <Path
                key={`stroke-${idx}`}
                d={d}
                stroke="#08090C"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            );
          })}

          {/* Render live active stroke while finger is on screen */}
          {activeStroke.length > 0 && (
            <Path
              d={
                `M ${activeStroke[0].x} ${activeStroke[0].y} ` +
                activeStroke.slice(1).map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
              }
              stroke="#FF5500"
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          )}
        </Svg>

        {/* Empty placeholder hint */}
        {!hasDrawn && (
          <View style={styles.placeholderContainer} pointerEvents="none">
            <Ionicons name="finger-print-outline" size={32} color="#94A3B8" style={{ marginBottom: 4 }} />
            <Text style={styles.placeholderMainText}>DRAW YOUR SIGNATURE HERE</Text>
            <Text style={styles.placeholderSubText}>Use your finger directly on this card to sign</Text>
          </View>
        )}

        {/* Bottom Baseline X indicator */}
        <View style={styles.baselineIndicator} pointerEvents="none">
          <Text style={styles.baselineX}>✕</Text>
          <Text style={styles.baselineLabel}>SIGN ABOVE THIS LINE</Text>
        </View>
      </View>

      {/* Footer Info Strip */}
      <View style={styles.cardFooter}>
        <View style={styles.footerRow}>
          <Text style={styles.signerNameLabel}>
            ATHLETE: <Text style={styles.signerNameValue}>{signerName.toUpperCase()}</Text>
          </Text>
          <View style={[styles.statusBadge, hasDrawn ? styles.statusBadgeSigned : styles.statusBadgePending]}>
            <Ionicons
              name={hasDrawn ? 'checkmark-circle' : 'alert-circle'}
              size={12}
              color={hasDrawn ? '#10B981' : '#F59E0B'}
            />
            <Text style={[styles.statusBadgeText, hasDrawn ? styles.statusBadgeTextSigned : styles.statusBadgeTextPending]}>
              {hasDrawn ? 'E-SIGNATURE CAPTURED' : 'SIGNATURE REQUIRED'}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFF2DC',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#08090C',
    overflow: 'hidden',
    marginVertical: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFF2DC',
    borderBottomWidth: 1.5,
    borderColor: '#08090C',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardHeaderTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  headerControls: {
    flexDirection: 'row',
    gap: 8,
  },
  ctrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#08090C',
    gap: 4,
  },
  ctrlBtnDisabled: {
    opacity: 0.4,
    borderColor: '#C7BDAB',
  },
  ctrlBtnText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  ctrlBtnTextDisabled: {
    color: '#94A3B8',
  },
  canvasArea: {
    backgroundColor: '#FFFFFF',
    position: 'relative',
    width: '100%',
  },
  placeholderContainer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  placeholderMainText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#64748B',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  placeholderSubText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
    marginTop: 2,
  },
  baselineIndicator: {
    position: 'absolute',
    bottom: 12,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  baselineX: {
    fontSize: 12,
    fontWeight: '900',
    color: '#94A3B8',
  },
  baselineLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.5,
  },
  cardFooter: {
    backgroundColor: '#FFF2DC',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    borderColor: '#08090C',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  signerNameLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  signerNameValue: {
    fontSize: 11,
    fontWeight: '900',
    color: '#08090C',
    fontFamily: 'sans-serif-condensed',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  statusBadgeSigned: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgePending: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    fontFamily: 'sans-serif-condensed',
    letterSpacing: 0.4,
  },
  statusBadgeTextSigned: {
    color: '#15803D',
  },
  statusBadgeTextPending: {
    color: '#B45309',
  },
});
