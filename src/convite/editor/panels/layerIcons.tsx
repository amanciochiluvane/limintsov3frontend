// Ícone de cada tipo de elemento (camadas, inspetor).
import type { IconType } from 'react-icons';
import {
  LuCalendar, LuCalendarCheck, LuFlower2, LuGalleryHorizontal, LuGift, LuImage, LuLayoutPanelTop, LuListOrdered, LuMapPin,
  LuMessageSquareHeart, LuMinus, LuMousePointerClick, LuMoveVertical, LuQuote, LuShapes, LuSparkles, LuSquareDashed, LuStar,
  LuTimer, LuType, LuVideo,
} from 'react-icons/lu';
import type { Node } from '../../documento/schema';

const ICONS: Record<Node['type'], IconType> = {
  section: LuLayoutPanelTop, container: LuSquareDashed, text: LuType, image: LuImage, decoration: LuFlower2, shape: LuShapes,
  button: LuMousePointerClick, divider: LuMinus, spacer: LuMoveVertical, countdown: LuTimer, map: LuMapPin, rsvp: LuCalendarCheck,
  video: LuVideo, gallery: LuGalleryHorizontal, icon: LuStar, lottie: LuSparkles, guestbook: LuMessageSquareHeart,
  program: LuListOrdered, gifts: LuGift, statements: LuQuote, calendar: LuCalendar,
};

export function LayerIcon({ type, size = 14 }: { type: Node['type']; size?: number }) {
  const Icon = ICONS[type] ?? LuSquareDashed;
  return <Icon size={size} aria-hidden />;
}
