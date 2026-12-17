import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Globe,
  Hash,
  Info,
  Keyboard,
  Lock,
  LogOut,
  MessageCircle,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  Plug,
  Plus,
  Radio,
  RefreshCw,
  Router,
  Search,
  Send,
  Settings,
  Share2,
  Signal,
  Smartphone,
  Smile,
  SwitchCamera,
  TriangleAlert,
  User,
  Users,
  Video,
  VideoOff,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import type { ReactElement } from 'react';

import { colors, sizes } from '@/shared/theme';
import type { ColorToken } from '@/shared/theme';

/**
 * Every icon of the app, under the name the app uses for it.
 *
 * This is the only file that imports the icon library. To change the library, or
 * one drawing, edit this list. No screen has to change.
 */
const ICONS = {
  alert: TriangleAlert,
  arrowRight: ArrowRight,
  bell: Bell,
  check: Check,
  checkCheck: CheckCheck,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  clock: Clock,
  close: X,
  copy: Copy,
  globe: Globe,
  hash: Hash,
  info: Info,
  keyboard: Keyboard,
  lock: Lock,
  logOut: LogOut,
  messageCircle: MessageCircle,
  mic: Mic,
  micOff: MicOff,
  phone: Phone,
  phoneCall: PhoneCall,
  phoneIncoming: PhoneIncoming,
  phoneMissed: PhoneMissed,
  phoneOff: PhoneOff,
  plug: Plug,
  plus: Plus,
  radio: Radio,
  refresh: RefreshCw,
  router: Router,
  search: Search,
  send: Send,
  settings: Settings,
  share: Share2,
  signal: Signal,
  smartphone: Smartphone,
  smile: Smile,
  speaker: Volume2,
  switchCamera: SwitchCamera,
  user: User,
  users: Users,
  video: Video,
  videoOff: VideoOff,
  wifi: Wifi,
  wifiOff: WifiOff,
} as const satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;
export type IconSize = 'sm' | 'md' | 'lg' | 'xl';

export interface IconProps {
  readonly name: IconName;
  readonly size?: IconSize;
  readonly color?: ColorToken;
}

const ICON_SIZE = {
  sm: sizes.iconSm,
  md: sizes.iconMd,
  lg: sizes.iconLg,
  xl: sizes.iconXl,
} as const satisfies Record<IconSize, number>;

/** One line weight for every icon, so they look like one family. */
const STROKE_WIDTH = 2;

/**
 * An icon is decoration: it is hidden from screen readers. The control that
 * holds it carries the label.
 */
export function Icon({ name, size = 'md', color = 'textPrimary' }: IconProps): ReactElement {
  const Glyph = ICONS[name];

  return (
    <Glyph
      size={ICON_SIZE[size]}
      color={colors[color]}
      strokeWidth={STROKE_WIDTH}
      importantForAccessibility="no"
    />
  );
}
