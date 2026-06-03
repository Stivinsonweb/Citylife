import { useWindowDimensions } from 'react-native';
import { Spacing } from '@/theme';

const CONTENT_MAX_WIDTH = 560;
const WIDE_BREAKPOINT = 600;

export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();
  const isWide = width >= WIDE_BREAKPOINT;
  const horizontalPadding = isWide
    ? Math.max(Spacing.xl, (width - CONTENT_MAX_WIDTH) / 2)
    : Spacing.xl;
  const contentWidth = Math.min(width - horizontalPadding * 2, CONTENT_MAX_WIDTH);

  return {
    width,
    height,
    isWide,
    horizontalPadding,
    contentMaxWidth: CONTENT_MAX_WIDTH,
    contentWidth,
  };
}
