import type { ClassInfo } from '../types/roblox.js';

const classInfoCatalog: Record<string, ClassInfo> = {
  ScreenGui: {
    className: 'ScreenGui',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['StarterGui', 'PlayerGui'],
    summary:
      'Top-level 2D UI container. For live gameplay UI, prefer creating ScreenGui in StarterGui and then nesting a root Frame or CanvasGroup.',
    commonProperties: ['IgnoreGuiInset', 'ResetOnSpawn', 'DisplayOrder', 'Enabled'],
  },
  Frame: {
    className: 'Frame',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['ScreenGui', 'Frame', 'ScrollingFrame', 'CanvasGroup'],
    summary:
      'The core rectangle container for Roblox UI. Most reusable UI components should root themselves in a Frame or CanvasGroup.',
    commonProperties: [
      'Size',
      'Position',
      'AnchorPoint',
      'BackgroundColor3',
      'BackgroundTransparency',
      'Visible',
    ],
  },
  CanvasGroup: {
    className: 'CanvasGroup',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['ScreenGui', 'Frame'],
    summary:
      'A composited UI container useful when you want group-level transparency or effects while keeping child layout intact.',
    commonProperties: ['GroupTransparency', 'Size', 'Position', 'BackgroundTransparency'],
  },
  TextLabel: {
    className: 'TextLabel',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'CanvasGroup', 'ScrollingFrame'],
    summary:
      'Use for static text. For responsive UI, combine AutomaticSize, TextWrapped, and padding constraints instead of fixed offsets.',
    commonProperties: [
      'Text',
      'TextScaled',
      'TextWrapped',
      'FontFace',
      'TextColor3',
      'TextXAlignment',
    ],
  },
  TextButton: {
    className: 'TextButton',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'CanvasGroup', 'ScrollingFrame'],
    summary:
      'Button with text content. Pair it with UICorner, UIStroke, and consistent AutoButtonColor handling for production polish.',
    commonProperties: [
      'Text',
      'AutoButtonColor',
      'TextScaled',
      'BackgroundColor3',
      'Size',
      'AnchorPoint',
    ],
  },
  ImageLabel: {
    className: 'ImageLabel',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'CanvasGroup', 'ScrollingFrame'],
    summary:
      'Non-interactive image container. Prefer SliceCenter or aspect constraints for UI assets that need to scale cleanly.',
    commonProperties: ['Image', 'ScaleType', 'SliceCenter', 'ImageTransparency'],
  },
  ImageButton: {
    className: 'ImageButton',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'CanvasGroup', 'ScrollingFrame'],
    summary:
      'Interactive image-based button. Great for icon-heavy interfaces and inventory slots.',
    commonProperties: ['Image', 'AutoButtonColor', 'HoverImage', 'PressedImage'],
  },
  ScrollingFrame: {
    className: 'ScrollingFrame',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['ScreenGui', 'Frame', 'CanvasGroup'],
    summary:
      'Scrollable content container. Prefer AutomaticCanvasSize with a layout object for dynamic shop and inventory screens.',
    commonProperties: [
      'CanvasSize',
      'AutomaticCanvasSize',
      'ScrollBarThickness',
      'ScrollingDirection',
    ],
  },
  UIListLayout: {
    className: 'UIListLayout',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'ScrollingFrame', 'CanvasGroup'],
    summary:
      'Linear layout helper for vertical or horizontal stacks. This is the default layout primitive for most menus and settings lists.',
    commonProperties: ['FillDirection', 'Padding', 'HorizontalAlignment', 'VerticalAlignment'],
  },
  UIGridLayout: {
    className: 'UIGridLayout',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'ScrollingFrame'],
    summary:
      'Grid layout helper that works well for inventory slots and shop item catalogs.',
    commonProperties: ['CellSize', 'CellPadding', 'FillDirectionMaxCells'],
  },
  UIPadding: {
    className: 'UIPadding',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'ScrollingFrame', 'CanvasGroup'],
    summary:
      'Inset helper for consistent spacing. Prefer UIPadding over hand-setting every child offset.',
    commonProperties: ['PaddingTop', 'PaddingBottom', 'PaddingLeft', 'PaddingRight'],
  },
  UICorner: {
    className: 'UICorner',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'TextButton', 'ImageButton', 'TextLabel'],
    summary:
      'Rounded corners helper for UI. Consistent corner radii are one of the easiest ways to make generated UI feel intentional.',
    commonProperties: ['CornerRadius'],
  },
  UIStroke: {
    className: 'UIStroke',
    category: 'ui',
    creatable: true,
    suggestedParentClasses: ['Frame', 'TextLabel', 'TextButton', 'ImageButton'],
    summary:
      'Outline helper for emphasis and layering in flat UI styles.',
    commonProperties: ['Color', 'Thickness', 'Transparency', 'ApplyStrokeMode'],
  },
  Script: {
    className: 'Script',
    category: 'script',
    creatable: true,
    suggestedParentClasses: ['ServerScriptService', 'Workspace', 'Tool', 'Model'],
    summary:
      'Server-side code container. Prefer putting gameplay systems in ServerScriptService unless the script is tightly coupled to a specific hierarchy object.',
    commonProperties: ['Disabled', 'RunContext', 'Source'],
  },
  LocalScript: {
    className: 'LocalScript',
    category: 'script',
    creatable: true,
    suggestedParentClasses: ['StarterPlayerScripts', 'StarterGui', 'Tool'],
    summary:
      'Client-side code container. For UI work, StarterGui is the usual home.',
    commonProperties: ['Disabled', 'RunContext', 'Source'],
  },
  ModuleScript: {
    className: 'ModuleScript',
    category: 'script',
    creatable: true,
    suggestedParentClasses: ['ReplicatedStorage', 'ServerScriptService', 'StarterPlayerScripts'],
    summary:
      'Reusable code module. Prefer ModuleScripts for shared utilities, service objects, and UI controller logic.',
    commonProperties: ['Source'],
  },
};

export function getCuratedClassInfo(className: string): ClassInfo {
  return (
    classInfoCatalog[className] ?? {
      className,
      category: 'unknown',
      creatable: true,
      suggestedParentClasses: ['Folder', 'Workspace', 'ReplicatedStorage'],
      summary:
        'This class is not in the curated v1 catalog yet, so the response is intentionally conservative.',
      commonProperties: [],
    }
  );
}
