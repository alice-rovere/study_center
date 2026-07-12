---
name: Focus Control
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#3c4a42'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#6c7a71'
  outline-variant: '#bbcabf'
  surface-tint: '#006c49'
  primary: '#006c49'
  on-primary: '#ffffff'
  primary-container: '#10b981'
  on-primary-container: '#00422b'
  inverse-primary: '#4edea3'
  secondary: '#712ae2'
  on-secondary: '#ffffff'
  secondary-container: '#8a4cfc'
  on-secondary-container: '#fffbff'
  tertiary: '#565e74'
  on-tertiary: '#ffffff'
  tertiary-container: '#9ba2bb'
  on-tertiary-container: '#31394d'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#6ffbbe'
  primary-fixed-dim: '#4edea3'
  on-primary-fixed: '#002113'
  on-primary-fixed-variant: '#005236'
  secondary-fixed: '#eaddff'
  secondary-fixed-dim: '#d2bbff'
  on-secondary-fixed: '#25005a'
  on-secondary-fixed-variant: '#5a00c6'
  tertiary-fixed: '#dae2fd'
  tertiary-fixed-dim: '#bec6e0'
  on-tertiary-fixed: '#131b2e'
  on-tertiary-fixed-variant: '#3f465c'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  sidebar-width: 280px
  gutter: 24px
  margin-page: 32px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
  container-max: 1440px
---

## Brand & Style
The brand personality of the design system is focused, high-performance, and intellectually stimulating. Designed for students and researchers, it balances a "deep work" atmosphere with high-energy accents that indicate progress and achievement. 

The design style is **Minimalist / Modern Dashboard**. It utilizes high-contrast interfaces where structural elements are silent and data/content is loud. The interface prioritizes clarity through generous white space, a disciplined grid, and a sophisticated "dark mode" sidebar that visually separates navigation from the active workspace.

## Colors
This design system employs a high-contrast palette to drive focus. 
- **Workspace Surface**: A clean `#f8fafc` background ensures content readability and a fresh feel for long study sessions.
- **Sidebar & Navigation**: A deep `#0f172a` (Dark Slate) provides a solid anchor, creating a distinct mental boundary between "choosing" a task and "executing" it.
- **Vibrant Accents**: 
  - **Emerald Green (#10b981)** is used for positive actions, progress indicators, and "Start" functions.
  - **Electric Purple (#7c3aed)** is reserved for creative tasks, highlights, and secondary calls to action.
- **Text**: Deep slate is used for maximum legibility on light surfaces, while white/muted-gray is used on the dark sidebar.

## Typography
The system uses **Inter** exclusively to maintain a systematic, utilitarian aesthetic that feels contemporary and professional. 

**Headlines** use tight letter-spacing and bold weights to create a sense of importance and structure. **Body text** is optimized for long-form reading with a standard 1.5x line height. **Labels** use a slightly heavier weight to remain legible at small sizes, particularly within data-dense tables or sidebar navigation items. Mobile headers are scaled down significantly to prevent line-breaking issues in narrow columns.

## Layout & Spacing
The layout follows a **Fixed Sidebar / Fluid Workspace** model. 
- **Desktop**: A 12-column grid is used within the workspace. The sidebar is fixed at 280px. Content is centered in a container with a max-width of 1440px.
- **Tablet**: The sidebar collapses into a narrow icon-rail (72px) or hides entirely behind a hamburger menu. Margins reduce to 24px.
- **Mobile**: A single-column fluid layout with 16px horizontal margins.

Spacing follows an 8px base unit. Component internal padding should default to 16px (md) or 24px (lg) to maintain the airy, minimalist feel.

## Elevation & Depth
The design system uses a "Flat Plus" approach. Depth is created through tonal separation and very soft, ambient shadows rather than heavy gradients.

- **Level 0 (Base)**: Workspace background (#f8fafc).
- **Level 1 (Cards)**: Pure white (#ffffff) with a 1px border (#e2e8f0) and a very soft shadow (0 4px 6px -1px rgba(0,0,0,0.05)).
- **Level 2 (Active Elements/Modals)**: Increased shadow spread (0 10px 15px -3px rgba(0,0,0,0.1)) to suggest "hover" or "overlay" states.
- **Slide-out Panels**: These utilize a backdrop blur (12px) on the obscured workspace to maintain context while focusing the user on the new task.

## Shapes
The shape language is modern and friendly, using **2xl rounded corners (1.5rem/24px)** for primary cards and workspace containers. Smaller components like buttons and input fields follow a standard **rounded-lg (1rem/16px)** to maintain a cohesive, soft-geometric aesthetic. This high degree of roundedness contrasts with the sharp, professional typography to create a "Study Center" that feels approachable rather than intimidating.

## Components
- **Buttons**: Primary buttons are solid Emerald Green or Electric Purple with white text. They use a standard height of 48px for high touch/click targets. Secondary buttons use a ghost style with a 1px border.
- **Cards**: All content is housed in white cards with 24px padding and 24px border-radius. Card headers should use `label-md` in uppercase for categorization.
- **Sidebars**: The dark sidebar uses a subtle hover state for nav items (a low-opacity white fill) and a 4px vertical "accent bar" in Emerald Green to indicate the active page.
- **Input Fields**: Focus states are critical; use a 2px Emerald Green ring-offset when a user is typing.
- **Slide-out Panels**: These emerge from the right side of the screen, occupying 400px–600px. They should include a prominent "Close" button and use the same 24px internal padding as cards.
- **Chips**: Used for tags or status. Green background with dark green text for "Completed", Purple background with dark purple text for "In Progress".