# HackathonGemma UI Design System and Study Room Build Specification

**Document purpose:** Provide implementation agents with a precise, shared visual and interaction specification for the HackathonGemma interface, with particular emphasis on **Issue #4 — Study Room**, its desktop workspace, and its simplified mobile companion.

**Status:** Canonical design specification derived from the approved mockups.

**Rule:** The exact tokens and component rules in this document are the implementation source of truth. Do not sample arbitrary colours directly from the generated mockup images, because image generation introduces small pixel-level variations.

---

## 1. Product Experience

The interface should feel like a calm personal learning environment rather than a productivity dashboard that pressures the user.

The product combines:

- a quiet study workspace;
- a nature-based visual language;
- gentle progress feedback;
- a companion character;
- flexible notes and learning content;
- AI-generated structure from Gemma;
- clear desktop/mobile separation.

The central emotional idea is:

> The learner is not racing a clock. They are slowly moving forward, and the environment becomes greener as they continue.

The interface must communicate progress without guilt, urgency, streak pressure, warning colours, or a visible countdown.

---

## 2. Non-Negotiable Design Principles

### 2.1 Calm over urgency

Do not use:

- countdown timers in the Study Room header;
- large numerical duration labels;
- red overdue indicators;
- pulsing warning states;
- aggressive productivity language;
- messages implying failure or wasted time.

Use:

- gradual movement;
- soft colour transitions;
- reassuring copy;
- non-destructive session controls;
- natural metaphors such as grass, leaves, branches, and growth.

### 2.2 Progress must be visible but not coercive

The bunny and boulder are the primary study-progress indicator.

The user should understand that progress is occurring by seeing:

- the bunny and boulder move;
- completed grass turn green;
- unfinished grass remain gray;
- seedlings and small environmental details become coloured.

Do not show a percentage, stopwatch, countdown, or session duration beside this element.

### 2.3 Functional content stays clear

The nature theme is decorative and motivational, but it must never obscure:

- document headings;
- video chapters;
- note tools;
- buttons;
- active tabs;
- panel boundaries;
- canvas interactions.

### 2.4 Desktop and mobile have different responsibilities

The desktop version is the complete Study Room.

The mobile version is a lightweight companion used to:

- start a study session;
- view the bunny’s visual progress;
- access help;
- access simple settings;
- optionally open the full Study Room on a desktop device.

Do not compress the full desktop workspace into the mobile viewport.

### 2.5 User control is always explicit

Users can toggle workspace panels on or off.

When a panel is disabled:

- its content disappears;
- the remaining workspace expands;
- no empty placeholder column remains;
- the preference should persist for that user.

---

# 3. Visual Identity

## 3.1 Overall visual character

The approved style is:

- warm;
- quiet;
- airy;
- lightly illustrated;
- nature-led;
- editorial rather than corporate;
- soft but still structurally precise.

The interface should not look:

- highly saturated;
- neon;
- glassmorphic;
- futuristic;
- game-like in a competitive sense;
- dark by default;
- densely packed.

### Surface philosophy

Most of the interface is built from white or warm-white surfaces separated with:

- very light neutral borders;
- subtle shadows;
- rounded corners;
- generous internal spacing.

The UI should appear almost paper-like, with the central canvas feeling similar to a notebook page.

---

# 4. Canonical Colour System

## 4.1 Core colour tokens

Use the following values as the canonical implementation palette.

```css
:root {
  /* Application backgrounds */
  --color-bg-app: #FAF9F6;
  --color-bg-warm: #F7F1ED;
  --color-bg-canvas: #FFFDFC;

  /* Surfaces */
  --color-surface: #FFFFFF;
  --color-surface-soft: #F7F6F1;
  --color-surface-warm: #F6F0EB;
  --color-surface-green: #EEF4E8;
  --color-surface-green-light: #F4F8F0;

  /* Text */
  --color-text-primary: #213A31;
  --color-text-body: #353A36;
  --color-text-secondary: #747772;
  --color-text-muted: #9A9C97;
  --color-text-disabled: #B8BAB6;
  --color-text-on-primary: #FFFFFF;

  /* Brand greens */
  --color-green-primary: #6F8058;
  --color-green-primary-hover: #60704D;
  --color-green-strong: #5C913B;
  --color-green-progress: #6FA33F;
  --color-green-leaf: #88AD58;
  --color-green-light: #C8DDAE;
  --color-green-pale: #EAF2E2;

  /* Borders and dividers */
  --color-border: #E6E2DC;
  --color-border-strong: #D6D1C9;
  --color-divider: #ECE9E4;

  /* Inactive progress environment */
  --color-progress-inactive: #CACCC8;
  --color-progress-inactive-light: #E0E1DE;
  --color-grass-inactive: #C4C7C2;

  /* Boulder and illustration neutrals */
  --color-stone-dark: #777673;
  --color-stone-mid: #9D9C99;
  --color-stone-light: #C2C0BC;
  --color-rabbit-fur: #F5EBDD;
  --color-rabbit-outline: #9C806F;
  --color-rabbit-ear: #E8B6A6;

  /* Supporting pastel notes */
  --color-note-green: #EEF3D9;
  --color-note-lavender: #EEE7F7;
  --color-note-blue: #E8F2FA;
  --color-note-yellow: #FFF3C9;
  --color-accent-amber: #E9B741;

  /* Functional states */
  --color-focus-ring: #7DA45F;
  --color-success: #5C913B;
  --color-warning: #B68A3A;
  --color-danger: #A85B55;
}
```

---

## 4.2 Colour hierarchy

### Primary dark green

`#213A31`

Use for:

- desktop page titles;
- panel titles;
- important labels;
- active navigation text;
- major mobile headings;
- high-emphasis body copy.

This colour replaces pure black for most interface text. It gives the interface a softer, natural character while preserving strong readability.

Do not use it for every line of body text. Standard paragraphs should use `--color-text-body`.

### Moss green

`#6F8058`

Use for:

- the main mobile **Start Study Session** button;
- large primary call-to-action backgrounds;
- calm high-emphasis controls;
- mobile active navigation;
- desktop recommendation links.

This is the calmest primary action colour.

### Leaf green

`#5C913B` and `#6FA33F`

Use for:

- progress completion;
- active switches;
- active tabs;
- completed grass;
- generated-tree completion borders;
- checkmarks;
- small action icons;
- button accents in dense desktop interfaces.

This brighter green should occupy less visual area than moss green.

### Pale green

`#EAF2E2` and `#EEF4E8`

Use for:

- selected tabs;
- selected navigation items;
- highlighted chapter rows;
- active tree cards;
- subtle AI-generated content backgrounds;
- soft status chips.

Never use saturated green as a full-page background.

### Warm white and blush

`#FAF9F6`, `#F7F1ED`, and `#F6F0EB`

Use to prevent the interface from appearing sterile.

The mobile screen may use more of the warm/blush background. The desktop workspace should lean closer to neutral white because it contains more information.

### Gray progress colour

`#CACCC8`

Use for all unfinished progress-environment elements:

- grass after the boulder;
- future seedlings;
- uncompleted track markers;
- inactive tree levels;
- future progress branches.

The colour transition is semantic:

- **green = already completed**;
- **gray = not completed yet**.

Never invert this relationship.

---

## 4.3 Recommended colour distribution

Across an average screen:

- 68–76% warm white, white, or canvas background;
- 12–18% surface cards and subtle neutral panels;
- 6–10% pale green;
- 2–5% strong green;
- less than 2% other pastel accents.

The interface should remain mostly neutral. Green is meaningful because it is used selectively.

---

## 4.4 Accessibility rules

- Standard body text must reach at least WCAG AA contrast.
- Do not place white body text on pale green.
- Use `#213A31` or `#353A36` on pale green surfaces.
- Active and inactive states must differ through both colour and shape/iconography.
- Completed nodes use a green ring **and** a checkmark.
- Selected tabs use a background fill **and** stronger text.
- Focused controls must display a visible `2px` focus ring using `#7DA45F`.
- Do not rely on the green/gray difference alone for screen-reader or colour-blind users.

---

# 5. Typography

## 5.1 Font families

Use a two-family system.

```css
--font-display: "Fraunces", "Georgia", serif;
--font-ui: "Inter", "Roboto", "Helvetica Neue", Arial, sans-serif;
--font-handwritten: "Caveat", "Segoe Print", cursive;
```

### Display font

Use `Fraunces` for:

- desktop page titles;
- major panel headings;
- tree names when shown as editorial titles;
- large section headings.

The font should use a restrained weight. Avoid heavily decorative italics.

### UI font

Use `Inter` for:

- body copy;
- buttons;
- tabs;
- toolbars;
- input fields;
- timestamps;
- navigation labels;
- mobile headings;
- help text.

### Handwritten font

Use `Caveat` only for:

- canvas demonstration content;
- handwritten sticky-note content;
- decorative notebook examples.

Do not use it for navigation, controls, settings, or system-generated critical information.

---

## 5.2 Type scale

### Desktop

| Token | Size | Weight | Line height | Use |
|---|---:|---:|---:|---|
| Display XL | 36px | 600 | 44px | Main page title |
| Display L | 28px | 600 | 36px | Major modal or section title |
| Heading M | 20px | 600 | 28px | Panel title |
| Heading S | 16px | 600 | 24px | Card title |
| Body M | 15px | 400 | 22px | Standard body |
| Body S | 13px | 400 | 19px | Supporting text |
| Label M | 14px | 500 | 20px | Tabs and controls |
| Label S | 12px | 500 | 16px | Metadata and chips |

### Mobile

| Token | Size | Weight | Line height | Use |
|---|---:|---:|---|
| Hero title | 34px | 700 | 41px | Study Room title |
| Hero subtitle | 20px | 400 | 28px | “Focus. Learn. Grow.” |
| Section title | 28px | 700 | 35px | “Your focus, your progress.” |
| Body L | 18px | 400 | 28px | Main explanatory copy |
| Button | 18px | 600 | 24px | Primary CTA |
| Body M | 15px | 400 | 23px | Desktop recommendation |
| Nav label | 13px | 500 | 18px | Bottom navigation |

---

## 5.3 Text rules

- Use sentence case.
- Avoid all-uppercase labels.
- Keep button text action-oriented.
- Keep explanatory copy short.
- Use full stops in paragraphs but not in tab names or button labels.
- Avoid motivational clichés and productivity guilt.

Preferred language:

- “Keep going, one step at a time.”
- “Your focus, your progress.”
- “Continue when you are ready.”
- “Study Room is best experienced on desktop.”

Avoid:

- “Hurry!”
- “Only 10 minutes left!”
- “Do not break your streak.”
- “You are falling behind.”
- “Productivity score.”

---

# 6. Spacing and Geometry

## 6.1 Base spacing unit

Use a `4px` base unit.

```css
--space-1: 4px;
--space-2: 8px;
--space-3: 12px;
--space-4: 16px;
--space-5: 20px;
--space-6: 24px;
--space-8: 32px;
--space-10: 40px;
--space-12: 48px;
--space-16: 64px;
```

Do not introduce arbitrary 7px, 11px, 19px, or 27px gaps unless required for optical alignment.

---

## 6.2 Corner radii

```css
--radius-xs: 8px;
--radius-sm: 12px;
--radius-md: 16px;
--radius-lg: 20px;
--radius-xl: 28px;
--radius-pill: 999px;
```

Use:

- `8px` for small chips;
- `12px` for inputs and list rows;
- `16px` for tool groups;
- `20px` for desktop panels;
- `28px` for major mobile cards;
- pill shape for switches, segmented controls, and circular icon backgrounds.

---

## 6.3 Borders

Default card border:

```css
border: 1px solid var(--color-border);
```

Selected or active border:

```css
border: 1.5px solid var(--color-green-light);
```

Drop zone:

```css
border: 1.5px dashed #AFC89A;
```

Do not use thick dark outlines around entire panels.

---

## 6.4 Shadows

The approved style uses restrained elevation.

```css
--shadow-xs: 0 1px 3px rgba(32, 45, 38, 0.05);
--shadow-sm: 0 4px 12px rgba(32, 45, 38, 0.06);
--shadow-md: 0 10px 24px rgba(32, 45, 38, 0.08);
```

Use:

- `shadow-xs` on list rows and small controls;
- `shadow-sm` on panels and cards;
- `shadow-md` only on floating overlays and large mobile CTAs.

Never use hard black shadows.

---

# 7. Iconography and Illustration

## 7.1 Interface icons

Use a consistent rounded outline icon set, such as:

- Lucide;
- Material Symbols Rounded;
- Phosphor Regular.

Rules:

- standard stroke width: `1.75px`;
- common icon size: `20px`;
- toolbar icon size: `18px`;
- mobile icon-button icon size: `26px`;
- bottom navigation icon size: `26px`;
- use rounded line endings;
- do not mix filled icons and outline icons in the same navigation set.

Active bottom-navigation items may use a filled version if all active items follow the same rule.

---

## 7.2 Bunny illustration

The bunny is a companion, not a mascot that constantly demands attention.

Visual characteristics:

- cream/off-white fur;
- soft brown outline;
- pale pink inner ears;
- neutral, determined expression;
- small body relative to the boulder;
- gentle watercolour or polished children’s-book illustration style;
- no exaggerated cartoon motion lines;
- no angry, stressed, or exhausted expression.

The bunny should appear to be steadily pushing, not struggling in distress.

---

## 7.3 Boulder illustration

- medium neutral gray;
- faceted or lightly textured surface;
- soft shading;
- no sharp black outline;
- visually heavy enough to communicate effort;
- proportionally larger than the bunny;
- rotates subtly when progress changes.

---

## 7.4 Grass progress track

The progress path is a horizontal strip of grass.

State behaviour:

1. The full track begins gray.
2. The completed region becomes green.
3. The boundary between green and gray aligns with the centre or leading edge of the boulder.
4. The bunny and boulder move to the right as study time accumulates.
5. The grass after the boulder remains gray.
6. Milestone plants after the boulder remain gray.
7. Plants become green only when reached.

The transition should resemble the tree-level completion logic:

- uncompleted level: gray;
- completed level: green.

---

# 8. Desktop Study Room Specification

## 8.1 Supported viewport

Primary design target:

- width: `1440px–1728px`;
- minimum supported desktop width: `1180px`;
- recommended height: `820px+`.

Below `1180px`, switch to tablet behaviour or display a simplified panel arrangement. Do not squeeze all three panels into narrow columns.

---

## 8.2 Desktop page structure

```text
┌──────────────────────────────────────────────────────────────┐
│ Header: title | bunny progress track | workspace controls   │
├──────────────┬────────────────────────────┬───────────────────┤
│ Left panels  │ Shared canvas              │ Video panel       │
│              │                            │                   │
│ Gemma        │                            │ Video player      │
│ Headers      │                            │ Chapters / notes  │
│              │                            │                   │
│ Video Stamps │                            │                   │
└──────────────┴────────────────────────────┴───────────────────┘
```

Recommended grid:

```css
.study-room-grid {
  display: grid;
  grid-template-columns:
    minmax(280px, 0.90fr)
    minmax(600px, 2.10fr)
    minmax(360px, 1.25fr);
  gap: 16px;
}
```

Typical proportion:

- left: 21–23%;
- centre: 47–50%;
- right: 27–30%.

Outer page padding:

- `24px` on large desktop;
- `20px` between `1180px` and `1439px`.

---

## 8.3 Desktop header

Recommended height: `104–116px`.

### Left region

Contains:

- **Study Room** title;
- small leaf mark;
- subtitle: “Keep going, one step at a time.”

Alignment:

- flush with the left content margin;
- title baseline visually aligned with the upper half of the mascot track;
- no back button unless the page is presented as a nested route.

### Centre region

Contains:

- bunny;
- boulder;
- grass progress path.

The centre progress illustration should occupy the largest horizontal region of the header.

Recommended width:

- minimum `520px`;
- preferred `720–820px`;
- maximum `900px`.

### Right region

Contains:

- **Toggle Panels** control;
- optional participant or shared-room count;
- profile control.

Do not place a visible timer here.

### Important timing distinction

The Study Room must not display a session timer or study duration.

Video playback timecodes and chapter timestamps may remain visible because they are used to navigate learning content. They must not be styled like study-session progress.

---

## 8.4 Bunny progress logic

The visual progress value must be stored separately from its presentation.

Suggested model:

```ts
type StudyProgress = {
  accumulatedStudySeconds: number;
  plannedTaskSeconds?: number;
  visualStage: number;
  isSessionActive: boolean;
};
```

### When a task has a planned duration

```ts
progressRatio = clamp(
  accumulatedStudySeconds / plannedTaskSeconds,
  0,
  1
);
```

### When no duration was defined

Use hidden internal stages rather than a visible countdown.

For example:

- each internal focus milestone advances the bunny;
- the track can be segmented into five or seven environmental stages;
- no numeric stage count is shown to the user;
- when the final stage is reached, start a new visual journey or preserve the completed path.

Do not invent a visible one-hour goal unless the user explicitly sets one.

### Motion

- update progress continuously or in small intervals;
- animate position with `ease-out`;
- standard transition: `600–900ms`;
- do not snap the bunny abruptly;
- the boulder rotates proportionally to horizontal movement;
- use a subtle bunny walking cycle;
- avoid constant large looping animation when the user is idle.

---

## 8.5 Panel containers

All major panels use:

```css
.panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xs);
}
```

Panel header:

- height: `52–60px`;
- horizontal padding: `20px`;
- title on left;
- toggle and overflow controls on right;
- divider under header only when needed.

---

## 8.6 Gemma Headers panel

Purpose:

- show headings extracted automatically from uploaded learning materials;
- show user-created nodes or headings;
- let the user navigate the study structure.

### Tabs

Two tabs:

- **From File**
- **User Nodes**

Selected tab:

- pale green fill;
- dark green text;
- medium weight.

Unselected tab:

- transparent or warm-white background;
- body text colour.

### Sections

From File:

- Introduction;
- Key Concepts;
- Examples;
- Summary;
- additional headings derived by Gemma.

User Nodes:

- My Questions;
- Key Takeaways;
- custom user headings.

### Row specification

- height: `40–46px`;
- radius: `10–12px`;
- icon left;
- title centre;
- chevron right;
- `8px` vertical gap;
- light border;
- no heavy shadow.

Nested content expands below the row.

---

## 8.7 Video Stamps panel

Purpose:

- list chapter-like moments in the video;
- allow direct seeking;
- let the user add or edit stamps;
- connect video moments to notes or tree nodes.

Row structure:

```text
[time chip] [title] [bookmark icon]
```

Time chip:

- pale green background;
- strong green text;
- compact pill or rounded rectangle.

Examples:

- 02:14 — Core idea explained
- 07:38 — Example problem
- 12:20 — Important definition
- 18:05 — Recap & key takeaways

These are content timestamps, not study-session timers.

Primary action:

- **Add Stamp**
- outline or pale surface button;
- plus icon;
- located at the bottom of the panel.

---

## 8.8 Shared Canvas

The canvas is the centre of the desktop experience.

### Canvas surface

- white or `#FFFDFC`;
- very faint dot grid;
- no harsh graph-paper lines;
- internal padding: `24–32px`;
- minimum height: `620px`;
- fills available vertical space.

### Toolbar

Tools:

- Select;
- Text;
- Pen;
- Highlighter;
- Sticky Note;
- Split View;
- Undo;
- Redo.

Toolbar groups should be separate rounded containers rather than one heavy full-width bar.

Tool states:

- default: white;
- hover: soft neutral;
- active: pale green;
- disabled: muted gray.

### Supported content blocks

- text notes;
- freehand drawings;
- arrows and connectors;
- highlights;
- sticky notes;
- images;
- browser-link cards;
- video references;
- Gemma-generated summaries;
- dragged tree nodes.

### Browser-link card

A dragged page should become a card containing:

- thumbnail;
- page title;
- source name;
- short description;
- domain;
- external-link icon;
- close/remove control.

Do not embed a full browser window by default. Use a safe preview card unless the user enters split-view browsing.

### Split View

Split View may divide the centre area between:

- canvas and video;
- canvas and browser;
- canvas and document;
- two canvas pages.

When enabled, the divider must be draggable.

---

## 8.9 Video panel

Contains:

1. panel header;
2. video player;
3. Chapters / Notes tabs;
4. chapter list;
5. Add Chapter action.

### Video player

- `16:9`;
- radius: `12–14px`;
- no decorative border;
- standard playback controls;
- may display video duration and current playback position.

### Chapters tab

Selected tab:

- dark/strong green text;
- green underline;
- underline thickness: `2px`.

Selected chapter row:

- pale green background;
- optional play icon;
- visible timestamp;
- title;
- short description;
- bookmark and overflow controls.

### Notes tab

Contains notes associated with the current timestamp.

Do not overload the video panel with general Study Room settings.

---

## 8.10 Panel toggling and resizing

Every major panel can be toggled.

Recommended toggles:

- Gemma Headers;
- Video Stamps;
- Shared Canvas;
- Video.

When a panel is turned off:

- animate opacity for `150–200ms`;
- animate grid change for `250–350ms`;
- expand remaining panels;
- preserve the user’s panel preference.

Resizable dividers:

- width: `8–12px` hit area;
- visible handle: small dotted grip;
- cursor: column resize;
- minimum panel widths must be enforced.

---

# 9. Mobile Study Room Companion

## 9.1 Mobile purpose

The mobile screen is intentionally not a reduced desktop workspace.

It should help the user:

- begin a session;
- see the bunny’s journey;
- remain accompanied;
- access lightweight help and settings;
- continue on a desktop when they need notes, video, documents, and canvas tools.

---

## 9.2 Mobile page structure

```text
┌────────────────────────────┐
│ Status bar                 │
│ Help                  Gear │
│                            │
│       Study Room           │
│     Focus. Learn. Grow.    │
│                            │
│ Bunny + boulder progress   │
│ Green completed grass      │
│ Gray future grass          │
│                            │
│ Your focus, your progress. │
│ Supporting text            │
│                            │
│ Start Study Session        │
│                            │
│ Desktop recommendation     │
│                            │
│ Bottom navigation          │
└────────────────────────────┘
```

---

## 9.3 Mobile spacing

Primary design width: `390–430px`.

Horizontal content margin:

- `24px` standard;
- `20px` minimum on narrow devices.

Safe-area padding:

- respect top system inset;
- respect bottom home-indicator inset.

Hero title begins approximately `120–160px` below the top safe area, depending on device height.

The bunny scene should receive the largest visual area.

---

## 9.4 Top controls

Left:

- circular Help icon button.

Right:

- circular Settings icon button.

Button size:

- `48–56px`.

Visual treatment:

- warm-neutral circular surface;
- no dark outline;
- subtle shadow;
- `24–28px` icon.

Help opens a bottom sheet containing:

- what the bunny represents;
- how progress works;
- confirmation that no visible timer is used;
- how to open the full desktop Study Room.

---

## 9.5 Mobile hero

Title:

- **Study Room**
- UI font;
- bold;
- dark forest green.

Subtitle:

- “Focus. Learn. Grow.”
- medium gray;
- no punctuation beyond the three short phrases.

A small leaf or branch mark may appear beside the title.

Do not display:

- task duration;
- elapsed time;
- percentage;
- streak;
- points.

---

## 9.6 Mobile bunny scene

The scene contains:

- clouds as very light background decoration;
- bunny;
- boulder;
- horizontal grass path;
- green completed region;
- gray future region.

The scene should remain readable when the user has text scaling enabled.

The boulder should visually sit at the boundary between completed and future grass.

The bunny and boulder may advance while the session is active, but movement should be slow and calm.

---

## 9.7 Primary mobile CTA

Idle state:

- label: **Start Study Session**
- leaf icon;
- moss-green background;
- white text;
- height: `60–64px`;
- radius: `16–18px`.

Active state:

- label: **Finish Study Session**
- use the same moss-green family or a calm neutral outline;
- do not change to red;
- tapping opens a confirmation bottom sheet.

Optional paused state:

- label: **Continue Study Session**
- no numeric duration.

Do not place multiple competing primary buttons on this screen.

---

## 9.8 Desktop recommendation card

Purpose:

- clearly explain that the desktop experience contains the full workspace;
- provide a direct handoff.

Card content:

- monitor icon;
- “Study Room is best experienced on desktop for the full learning experience.”
- link/action: **Open on PC**

Possible handoff methods:

- account-synced session;
- QR code;
- deep link;
- send link to email;
- nearby-device handoff.

Card treatment:

- warm-white surface;
- thin warm border;
- `20–24px` radius;
- no high-emphasis colour fill.

The recommendation is supportive, not a blocker. The user can still run the simple mobile session.

---

## 9.9 Bottom navigation

Recommended items:

- Home;
- Forest;
- Stats;
- Profile.

Use the same order across all mobile screens.

Active item:

- green icon;
- green label;
- optional very pale green background.

Inactive item:

- neutral gray.

Bottom bar:

- white;
- rounded upper corners;
- subtle top border or shadow;
- minimum tap area: `48px × 48px`.

---

# 10. Buttons and Controls

## 10.1 Primary button

```css
.button-primary {
  min-height: 48px;
  padding: 0 20px;
  border: 0;
  border-radius: 14px;
  background: var(--color-green-primary);
  color: var(--color-text-on-primary);
  font: 600 15px/20px var(--font-ui);
  box-shadow: var(--shadow-sm);
}
```

Hover:

- use `--color-green-primary-hover`;
- raise by no more than `1px`.

Pressed:

- remove elevation;
- scale to `0.99`.

Disabled:

- gray-green surface;
- muted white text;
- no shadow.

---

## 10.2 Secondary button

- white surface;
- neutral border;
- green icon/text;
- no strong shadow.

Use for:

- Edit Prompt;
- Browse Files;
- Add Stamp;
- Add Chapter;
- Open on PC.

---

## 10.3 Icon button

Desktop:

- `36–40px`.

Mobile:

- `48–56px`.

States:

- hover surface;
- pressed surface;
- focus ring;
- tooltip on desktop;
- accessible label on all platforms.

---

## 10.4 Switch

Dimensions:

- desktop: approximately `38px × 22px`;
- mobile: approximately `44px × 26px`.

On:

- green track;
- white thumb.

Off:

- neutral-gray track;
- white thumb.

Do not use a textual “On/Off” label inside the switch.

---

## 10.5 Segmented control

Used for:

- From File / User Nodes;
- Chapters / Notes;
- Auto from File / Manual & Prompt.

Container:

- warm neutral or white;
- thin border;
- radius `12px`.

Selected segment:

- pale green fill;
- stronger text;
- no heavy shadow.

---

# 11. Tree and Progress Consistency

The Study Room grass and Tree Map must use the same progress grammar.

## 11.1 Shared semantic states

| State | Tree | Study Room |
|---|---|---|
| Not reached | Gray leaves and level | Gray grass and seedlings |
| In progress | Partial green area | Green path up to boulder |
| Completed | Green leaves and checked node | Green grass segment |
| Final completion | Green glow and leaf animation | End-of-path environmental flourish |

### Rule

All progress visualisations must move from neutral gray to natural green.

Do not introduce blue progress bars for tree or study progress.

---

## 11.2 Completion animation

When a major tree or study milestone is completed:

- completed natural elements brighten;
- glow is subtle and green;
- leaves or small particles may fall;
- duration: `1.2–2.0s`;
- animation must not block interaction;
- avoid confetti;
- respect reduced-motion preferences.

---

# 12. Motion System

## 12.1 Standard durations

```css
--motion-fast: 150ms;
--motion-standard: 250ms;
--motion-slow: 600ms;
--motion-progress: 900ms;
```

Use:

- `150ms` for hover/focus;
- `250ms` for tabs and panel appearance;
- `300–350ms` for layout resizing;
- `600–900ms` for bunny movement;
- `1200–2000ms` for milestone celebrations.

---

## 12.2 Easing

```css
--ease-standard: cubic-bezier(0.2, 0, 0, 1);
--ease-gentle: cubic-bezier(0.22, 1, 0.36, 1);
```

No elastic bounce for standard UI.

A tiny natural bounce may be used for a completed leaf/checkmark, but it must remain subtle.

---

## 12.3 Reduced motion

When `prefers-reduced-motion` is enabled:

- move bunny directly to the new position with a short fade;
- stop the walking loop;
- do not rotate the boulder continuously;
- replace falling leaves with a static completed state;
- keep colour-state changes.

---

# 13. Responsive Behaviour

## 13.1 Desktop: 1440px and above

- full three-column Study Room;
- full header progress strip;
- all resize handles available;
- panel toggles visible.

## 13.2 Compact desktop/tablet: 1024px–1439px

Recommended behaviour:

- left panel becomes a drawer or collapsible rail;
- centre canvas remains primary;
- video panel remains visible where possible;
- mascot track shortens;
- user controls reduce to icons.

Do not shrink body text below specified sizes.

## 13.3 Mobile: below 768px

- show the mobile companion screen;
- do not render the full canvas/video/header panel architecture;
- provide desktop handoff;
- show only essential progress and session actions.

---

# 14. Empty, Loading, and Error States

## 14.1 Empty Gemma Headers

Copy:

> Add a document or create your first study node.

Actions:

- Upload file;
- Add node manually.

Use a subtle leaf/document illustration.

## 14.2 Empty Video Stamps

Copy:

> Video moments you save will appear here.

Action:

- Add Stamp.

## 14.3 Empty canvas

Show faint prompts such as:

- Type anywhere to begin;
- Drop a document, image, or link;
- Ask Gemma to create a starting structure.

Do not fill the canvas with a large onboarding modal.

## 14.4 Loading Gemma content

Use:

- subtle leaf/spark icon;
- lightweight skeleton rows;
- copy such as “Structuring your study material…”

Do not use a high-speed spinner as the only indication.

## 14.5 Recoverable error

Use calm, specific language:

> We could not create headings from this file. Try another file or add headings manually.

Actions:

- Try Again;
- Add Manually.

Do not blame the user.

---

# 15. Agent Implementation Rules

## 15.1 Required consistency

Every implementation agent must:

1. use the canonical colour tokens;
2. use the shared spacing scale;
3. use the specified green/gray progress grammar;
4. keep the Study Room timer hidden;
5. preserve video timestamps as content-navigation metadata;
6. keep mobile intentionally simpler than desktop;
7. use the same bottom-navigation order everywhere;
8. keep panel corners and borders consistent;
9. use only one primary CTA per mobile view;
10. support keyboard, screen-reader, and reduced-motion behaviour.

---

## 15.2 Forbidden deviations

Do not:

- replace the warm background with pure blue-gray;
- use bright emerald or neon green;
- use red for ending a study session;
- show elapsed study time in the main interface;
- add a circular countdown around the bunny;
- add points, XP, or streak flames to Study Room;
- turn the mobile screen into a squeezed desktop layout;
- use unrelated icon families;
- use different corner radii on every card;
- use strong drop shadows;
- introduce glass blur as a major visual treatment;
- make the bunny constantly jump or celebrate;
- colour future grass green;
- show green beyond the boulder.

---

# 16. Suggested Component Inventory

Use shared components rather than page-specific duplicates.

```text
AppShell
DesktopHeader
MobileHeader
StudyProgressTrack
BunnyBoulderIllustration
Panel
PanelHeader
PanelToggle
ResizablePanelDivider
SegmentedControl
GemmaHeadingList
GemmaHeadingRow
VideoStampList
VideoStampRow
SharedCanvas
CanvasToolbar
CanvasStickyNote
BrowserPreviewCard
VideoPlayerCard
ChapterTabs
ChapterList
ChapterRow
PrimaryButton
SecondaryButton
IconButton
DesktopHandoffCard
BottomNavigation
HelpBottomSheet
SessionEndBottomSheet
EmptyState
LoadingSkeleton
```

---

# 17. Recommended Design Tokens Object

Agents using JavaScript or TypeScript may share this token object.

```ts
export const designTokens = {
  color: {
    bgApp: "#FAF9F6",
    bgWarm: "#F7F1ED",
    bgCanvas: "#FFFDFC",
    surface: "#FFFFFF",
    surfaceSoft: "#F7F6F1",
    surfaceWarm: "#F6F0EB",
    surfaceGreen: "#EEF4E8",
    textPrimary: "#213A31",
    textBody: "#353A36",
    textSecondary: "#747772",
    textMuted: "#9A9C97",
    greenPrimary: "#6F8058",
    greenPrimaryHover: "#60704D",
    greenStrong: "#5C913B",
    greenProgress: "#6FA33F",
    greenLeaf: "#88AD58",
    greenPale: "#EAF2E2",
    border: "#E6E2DC",
    borderStrong: "#D6D1C9",
    progressInactive: "#CACCC8",
    grassInactive: "#C4C7C2",
    focusRing: "#7DA45F",
  },
  radius: {
    xs: 8,
    sm: 12,
    md: 16,
    lg: 20,
    xl: 28,
    pill: 999,
  },
  space: {
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    10: 40,
    12: 48,
    16: 64,
  },
  motion: {
    fast: 150,
    standard: 250,
    slow: 600,
    progress: 900,
  },
} as const;
```

---

# 18. Desktop Acceptance Criteria

The desktop Study Room is acceptable when:

- the Study Room title is aligned to the far-left page margin;
- the bunny progress strip is centred in the header;
- Toggle Panels and account controls appear on the right;
- no study timer or session duration is visible;
- completed grass is green;
- future grass after the boulder is gray;
- the left column contains Gemma Headers and Video Stamps;
- the centre contains the Shared Canvas;
- the right contains Video and Chapters/Notes;
- all major panels can be toggled;
- panel closure causes remaining panels to expand;
- the canvas supports text, drawings, sticky notes, links, and split view;
- video chapter timestamps remain visible;
- the interface remains calm, light, and predominantly neutral.

---

# 19. Mobile Acceptance Criteria

The mobile Study Room is acceptable when:

- the screen is substantially simpler than desktop;
- Help appears in the top-left;
- Settings appears in the top-right;
- the central focus is the bunny and boulder;
- completed grass is green;
- future grass is gray;
- no time, percentage, countdown, or streak is shown;
- there is one dominant Start Study Session button;
- there is a clear desktop recommendation card;
- the bottom navigation uses Home, Forest, Stats, Profile;
- the active navigation item is green;
- the page remains usable without opening the desktop version.

---

# 20. Final Design Summary

The HackathonGemma interface should feel like a quiet, nature-inspired place in which progress becomes visible gradually.

The design system is defined by:

- warm white backgrounds;
- dark forest-green typography;
- restrained moss and leaf-green accents;
- pale green selected states;
- gray future progress;
- generous spacing;
- lightly rounded white panels;
- editorial headings on desktop;
- simpler sans-serif hierarchy on mobile;
- a calm bunny-and-boulder progress metaphor;
- desktop depth and mobile simplicity.

The most important shared rule is:

> Everything begins neutral and becomes green only after the user has meaningfully progressed.

This rule applies equally to the Tree Map, the Study Room grass path, node completion, and future progress animations.
