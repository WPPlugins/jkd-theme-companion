import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  KeyRound,
  ArrowDownCircle,
  ScrollText,
  Settings,
  Plug,
  Wrench,
  Stethoscope,
  BookOpen,
  MessageCircle,
  ExternalLink,
  Puzzle,
  Download,
  ArrowLeftRight,
  Layers,
  Bell,
  RotateCcw,
  History,
  Rocket,
  ShoppingBag,
  Map,
  Palette,
  Brush,
  Sparkles,
  Type,
  Image,
  Layout,
  PanelTop,
  PanelBottom,
  Navigation,
  FileText,
  Newspaper,
  Tag,
  Folder,
  Globe,
  Eye,
  Megaphone,
  ShoppingCart,
  Mail,
  Share2,
  Wand2,
  Paintbrush,
  Sliders,
  SlidersHorizontal,
  Box,
  Library,
  LayoutGrid,
  Upload,
  Crown,
  // Dashboard Quick Actions tiles.
  GitCompareArrows,
  RefreshCw,
  ArrowDownUp,
  Settings2,
  Bot,
  // Social-related - common picks for theme footer/header social link icons
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Linkedin,
  Github,
  Dribbble,
  Twitch,
  Rss,
  Phone,
  MapPin,
  Calendar,
  Clock,
  CalendarClock,
  ShieldAlert,
  ShieldX,
  ShieldCheck,
  LifeBuoy,
  Heart,
  Star,
  CheckCircle,
  Info,
  AlertTriangle,
  XCircle,
  Search,
  Menu,
  Archive,
  X,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
  Edit,
  Trash2,
  Copy,
  Save,
  // Alignment / direction icons - used by `choose` controls for
  // alignment / position pickers in both ThemeOptions and CustomFields.
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Volume2,
  Film,
  Loader,
  MousePointer2,
  CircleHelp,
  ChevronsRight,
  ArrowUp,
  FileX,
  Link,
  Files,
} from 'lucide-react';

/**
 * Whitelist of lucide-react icons available across the JkdToolkit admin SPA.
 *
 * Used for admin-chrome icons rendered inside the React app: the sidebar
 * (section/page icons configured via Theme Options registration), `choose`
 * control icons, panel/section icons. It does NOT back the icon_picker control -
 * lucide has no front-end representation, so it is never offered as a pickable
 * pack (see IconPackRegistry::getRenderablePacks()).
 *
 * Tree-shakeable: only the icons listed here are bundled. Extend the import
 * list above when themes need a new symbol.
 */
export const ICON_REGISTRY: Record<string, LucideIcon> = {
  Settings,
  LayoutDashboard,
  KeyRound,
  ArrowDownCircle,
  ScrollText,
  Plug,
  Wrench,
  Stethoscope,
  BookOpen,
  MessageCircle,
  ExternalLink,
  Puzzle,
  Download,
  ArrowLeftRight,
  Layers,
  Bell,
  RotateCcw,
  History,
  Rocket,
  ShoppingBag,
  Map,
  Palette,
  Brush,
  Sparkles,
  Type,
  Image,
  Layout,
  PanelTop,
  PanelBottom,
  Navigation,
  FileText,
  Newspaper,
  Tag,
  Folder,
  Globe,
  Eye,
  Megaphone,
  ShoppingCart,
  Mail,
  Share2,
  Wand2,
  Paintbrush,
  Sliders,
  SlidersHorizontal,
  Box,
  Library,
  LayoutGrid,
  Upload,
  Crown,
  GitCompareArrows,
  RefreshCw,
  ArrowDownUp,
  Settings2,
  Bot,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Linkedin,
  Github,
  Dribbble,
  Twitch,
  Rss,
  Phone,
  MapPin,
  Calendar,
  Clock,
  CalendarClock,
  ShieldAlert,
  ShieldX,
  ShieldCheck,
  LifeBuoy,
  Heart,
  Star,
  CheckCircle,
  Info,
  AlertTriangle,
  XCircle,
  Search,
  Menu,
  Archive,
  X,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
  Edit,
  Trash2,
  Copy,
  Save,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Volume2,
  Film,
  Loader,
  MousePointer2,
  CircleHelp,
  ChevronsRight,
  ArrowUp,
  FileX,
  Link,
  Files,
};

/**
 * Aliases for lucide icons we register under their OLD/canonical name but a theme
 * may reference by lucide's newer name (lucide periodically renames + keeps both).
 * Keyed by the PascalCase form a theme might pass; value is the registry key.
 */
const ICON_ALIASES: Record<string, string> = {
  TriangleAlert: 'AlertTriangle', // lucide renamed AlertTriangle -> TriangleAlert
};

/** Normalize a kebab/snake/spaced icon name to the PascalCase registry key. */
function toPascalCase(name: string): string {
  return name
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/**
 * Resolve an icon name to a lucide component. Accepts BOTH the PascalCase
 * registry key (`FileText`) AND lucide's documented kebab-case name (`file-text`)
 * - themes copy the latter straight off lucide.dev, so we normalize it rather than
 * silently falling back to the gear. Unknown names resolve to `Settings`.
 */
export function resolveIcon(name: string): LucideIcon {
  if (!name) return Settings;
  // Exact match first (already a registry key) - the common, zero-cost path.
  const direct = ICON_REGISTRY[name];
  if (direct) return direct;
  // Otherwise treat it as a kebab/snake name and normalize (file-text -> FileText).
  const pascal = toPascalCase(name);
  return ICON_REGISTRY[pascal] ?? ICON_REGISTRY[ICON_ALIASES[pascal] ?? ''] ?? Settings;
}
