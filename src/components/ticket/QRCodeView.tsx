import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, borderRadius } from '../../theme';
import { Ionicons } from '@expo/vector-icons';

interface QRCodeViewProps {
  code: string;
  size?: number;
  ticketId: string;
  isVerified?: boolean;
  isExpired?: boolean;
  expiresAtDisplay?: string;
  showText?: boolean;
}

export const QRCodeView: React.FC<QRCodeViewProps> = ({
  code,
  size = 200,
  ticketId,
  isVerified = false,
  isExpired = false,
  expiresAtDisplay,
  showText = true,
}) => {
  // Deterministic patterned blocks for QR visual aesthetics
  const generateGrid = () => {
    const rows = 13;
    const cols = 13;
    const cells = [];

    // Simple hash for deterministic pattern
    let hash = 0;
    for (let i = 0; i < code.length; i++) {
      hash = (hash << 5) - hash + code.charCodeAt(i);
      hash |= 0;
    }

    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        // Corner alignment boxes (standard QR corners)
        const isTopLeft = r < 4 && c < 4;
        const isTopRight = r < 4 && c >= cols - 4;
        const isBottomLeft = r >= rows - 4 && c < 4;

        if (isTopLeft || isTopRight || isBottomLeft) {
          const isOuter = (r === 0 || r === 3 || c === 0 || c === 3) && isTopLeft;
          const isOuterTR = (r === 0 || r === 3 || c === cols - 1 || c === cols - 4) && isTopRight;
          const isOuterBL = (r === rows - 1 || r === rows - 4 || c === 0 || c === 3) && isBottomLeft;
          const isCenterTL = r === 1 && c === 1 && isTopLeft;
          const isCenterTR = r === 1 && c === cols - 2 && isTopRight;
          const isCenterBL = r === rows - 2 && c === 1 && isBottomLeft;

          row.push(isOuter || isOuterTR || isOuterBL || isCenterTL || isCenterTR || isCenterBL);
        } else {
          // Inner data bits derived from code hash
          const bit = Math.abs((hash ^ (r * 17 + c * 23)) % 3) !== 0;
          row.push(bit);
        }
      }
      cells.push(row);
    }
    return cells;
  };

  const grid = generateGrid();
  const cellSize = Math.floor((size - 24) / 13);
  const activeColor = isExpired ? '#9CA3AF' : isVerified ? colors.primary : '#0B0D11';

  return (
    <View style={[styles.container, !showText && { marginVertical: 0 }]}>
      <View
        style={[
          styles.qrFrame,
          { width: size + 20, height: size + 20 },
          isExpired && styles.qrFrameExpired,
        ]}
      >
        {/* Corner alignment accents */}
        <View style={[styles.corner, styles.cornerTL, isExpired && styles.cornerExpired]} />
        <View style={[styles.corner, styles.cornerTR, isExpired && styles.cornerExpired]} />
        <View style={[styles.corner, styles.cornerBL, isExpired && styles.cornerExpired]} />
        <View style={[styles.corner, styles.cornerBR, isExpired && styles.cornerExpired]} />

        {/* QR Pattern */}
        <View style={[styles.gridContainer, isExpired && { opacity: 0.45 }]}>
          {grid.map((row, rIdx) => (
            <View key={rIdx} style={styles.row}>
              {row.map((active, cIdx) => (
                <View
                  key={cIdx}
                  style={[
                    styles.cell,
                    {
                      width: cellSize,
                      height: cellSize,
                      backgroundColor: active ? activeColor : '#FFFFFF',
                    },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>

        {/* Expired Watermark Stamp Overlay */}
        {isExpired ? (
          <View style={styles.expiredStampBadge}>
            <Ionicons name="time" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={styles.expiredStampText}>EXPIRED</Text>
          </View>
        ) : (
          /* Center AltCrew Badge */
          <View style={styles.centerBadge}>
            <Ionicons
              name={isVerified ? 'checkmark' : 'flash'}
              size={16}
              color={colors.textInverse}
            />
          </View>
        )}
      </View>

      {showText && (
        <>
          <View style={styles.textRow}>
            <Text style={[styles.ticketIdText, isExpired && styles.ticketIdTextExpired]}>
              {ticketId}
            </Text>
            {isExpired && (
              <View style={styles.expiredChip}>
                <Text style={styles.expiredChipText}>EXPIRED</Text>
              </View>
            )}
          </View>
          <Text style={[styles.scanHint, isExpired && styles.scanHintExpired]}>
            {isExpired
              ? `⛔ Pass expired ${expiresAtDisplay ? `(${expiresAtDisplay})` : ''} · Gate entry closed`
              : isVerified
              ? '✓ Validated at Check-in Gate'
              : 'Present this QR at event check-in'}
          </Text>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 14,
  },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.lg,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  qrFrameExpired: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  corner: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderColor: colors.primary,
  },
  cornerExpired: {
    borderColor: '#9CA3AF',
  },
  cornerTL: {
    top: 4,
    left: 4,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  cornerTR: {
    top: 4,
    right: 4,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  cornerBL: {
    bottom: 4,
    left: 4,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  cornerBR: {
    bottom: 4,
    right: 4,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
  gridContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    margin: 0.5,
  },
  centerBadge: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  expiredStampBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  expiredStampText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  textRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  ticketIdText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: 2,
  },
  ticketIdTextExpired: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  expiredChip: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  expiredChipText: {
    color: '#DC2626',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  scanHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  scanHintExpired: {
    color: '#DC2626',
    fontWeight: '700',
  },
});
