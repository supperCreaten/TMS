import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, s } from '../../theme';

type Props = {
  variant: 'source' | 'track' | 'earn';
};

function OnboardingArtComponent({ variant }: Props) {
  const icon =
    variant === 'source' ? 'cube-outline' : variant === 'track' ? 'navigate-outline' : 'cash-outline';

  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={['#8EB6FF', '#5B8CFF', '#4A74F5']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={styles.blob}
      />
      <View style={[styles.orb, styles.orbLeft]} />
      <View style={[styles.orb, styles.orbRight]} />
      <View style={styles.card}>
        <LinearGradient
          colors={['#FFFFFF', '#EEF3FF']}
          style={styles.cardInner}
        >
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={s(48)} color={colors.primary} />
          </View>
          {variant === 'earn' ? (
            <View style={styles.badge}>
              <Ionicons name="trending-up" size={s(16)} color={colors.success} />
            </View>
          ) : null}
        </LinearGradient>
      </View>
    </View>
  );
}

export const OnboardingArt = memo(OnboardingArtComponent);

const styles = StyleSheet.create({
  wrap: {
    width: s(280),
    height: s(280),
    alignItems: 'center',
    justifyContent: 'center',
  },
  blob: {
    position: 'absolute',
    width: s(240),
    height: s(240),
    borderRadius: s(120),
    opacity: 0.9,
  },
  orb: {
    position: 'absolute',
    width: s(28),
    height: s(28),
    borderRadius: s(14),
    backgroundColor: '#A8C5FF',
  },
  orbLeft: {
    left: s(18),
    top: s(72),
  },
  orbRight: {
    right: s(24),
    bottom: s(64),
    width: s(18),
    height: s(18),
    borderRadius: s(9),
  },
  card: {
    width: s(148),
    height: s(148),
    borderRadius: s(36),
    overflow: 'hidden',
    shadowColor: '#1E3A8A',
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: s(8) },
    elevation: 6,
  },
  cardInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: s(88),
    height: s(88),
    borderRadius: s(28),
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: s(18),
    bottom: s(18),
    width: s(28),
    height: s(28),
    borderRadius: s(14),
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
