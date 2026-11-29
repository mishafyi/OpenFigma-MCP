# iOS and iPadOS 27 kit

How Apple's iOS and iPadOS 27 Figma kit becomes SwiftUI. Guideline text is never copied here: each kit element's
documentation link (`component.link` in node info) points to its page in Apple's Human Interface Guidelines, which the
Apple Docs MCP's `get_apple_doc_content` reads.

## The file

- The kit is Apple's "iOS and iPadOS 27" Figma file, or a copy of it.
- It has these pages: Cover, Getting Started, Examples, Colors, Materials, Text Styles and Dynamic Type, Layout Guides,
  Product Bezels, System, then one page per component: Action Sheets, Activity Views, Alerts, App Icons, Buttons, Color
  Pickers, Contextual Menus, Date and Time Pickers, Empty States, Face ID, Keyboards, Lists, Menus, Notifications, Page
  Controls, Popovers, Pop-up Buttons, Progress Indicators, Segmented Controls, Sheets, Sidebars, Sliders, Status Bars
  and Menu Bars, Steppers, Tab Bars, Text Fields, Toggles, Toolbars, Widgets and Windows.

## Linking

- A kit page's title matches a guideline page only in the Foundations group or in one of the Components groups:
  Content, Layout and organization, Menus and actions, Navigation and search, Presentation, Selection and input,
  Status, System experiences. Outside them, Keyboards would match the page about hardware keyboards.
- On a page that mixes topics, each element is matched by its own name, without the suffixes ` - iPhone`, ` - iPad`,
  ` - iPhone Duo` and `(iPad Only)`. A name that still doesn't match is tried without its qualifier: the part from
  ` - `, ` (` or `/` on ("Toolbars - Top", "Sheets (Modals)", "App Icon/iPhone").
- The Examples page's elements are matched by their names without `Examples/`.
- Apple's kit already links many elements. Those links are kept unless the user changes them.
- Kit names that differ from Apple's titles:

  | Kit name | Guideline page |
  |---|---|
  | Text Styles and Dynamic Type | Typography |
  | Layout Guides | Layout |
  | Color Pickers | Color wells |
  | Date and Time Pickers | Pickers |
  | Lists | Lists and tables |
  | Keyboards | Virtual keyboards |
  | Control Center | Controls |
  | Contextual Menus | Context menus |
  | Status Bars and Menu Bars | Status bars |

- Exceptions:
  - Empty States links to SwiftUI's `ContentUnavailableView` page, as Apple has no guideline page for it.
  - The Layout Guides page's iPhone Duo overlays link to Designing for iPhone Duo, and Home Screen Widgets to Widgets.
  - Product Bezels, Face ID, Wallpapers, the iPhone Duo hardware pictures, the Lock Screen and Home Screen pictures, and
    the parts named with `_` get no link.
- Styles: text styles link to Typography, colour styles to Color, effect styles to Materials. The kit has no effect
  styles today.

## Tokens

Every API named here exists in Apple's documentation (checked against the Apple Docs MCP's map).

### Text styles

A kit text style is `<Family>/<Variant>`. The family is a `Font.TextStyle`, so Dynamic Type scales the text:

| Kit family | SwiftUI |
|---|---|
| Large Title | `.font(.largeTitle)` |
| Title1 | `.font(.title)` |
| Title2 | `.font(.title2)` |
| Title3 | `.font(.title3)` |
| Headline | `.font(.headline)` |
| Body | `.font(.body)` |
| Callout | `.font(.callout)` |
| Subheadline | `.font(.subheadline)` |
| Footnote | `.font(.footnote)` |
| Caption1 | `.font(.caption)` |
| Caption2 | `.font(.caption2)` |

- Regular is the text style alone. Headline/Regular is already semibold.
- Emphasized adds the weight of the kit style's font: `.fontWeight(.bold)` for Large Title, Title1 and Title2,
  `.fontWeight(.semibold)` for the others.
- Italic adds `.italic()`; Emphasized Italic adds both.
- Kit quirks: Callout/Emphasized uses SF Pro Semibold Italic, and Subheadline's Emphasized Italic style is spelt
  "Emphaized Italic". Treat them as Emphasized and Emphasized Italic.

### Colours

The `Color Scheme` variables (modes Light and Dark) and the colour styles of the same names become system colours,
which follow dark mode, increased contrast and elevated contexts by themselves:

| Kit variable | SwiftUI |
|---|---|
| Labels/Primary, Secondary, Tertiary, Quaternary | `Color(uiColor: .label)`, `.secondaryLabel`, `.tertiaryLabel`, `.quaternaryLabel` |
| Backgrounds/Primary, Secondary, Tertiary, and their "- Elevated" twins | `Color(uiColor: .systemBackground)`, `.secondarySystemBackground`, `.tertiarySystemBackground` |
| Backgrounds – Grouped/Primary, Secondary, Tertiary, and their "- Elevated" twins | `Color(uiColor: .systemGroupedBackground)`, `.secondarySystemGroupedBackground`, `.tertiarySystemGroupedBackground` |
| Fills/Primary, Secondary, Tertiary, Quaternary | `Color(uiColor: .systemFill)`, `.secondarySystemFill`, `.tertiarySystemFill`, `.quaternarySystemFill` |
| Separators/Opaque, Separators/Non-opaque | `Color(uiColor: .opaqueSeparator)`, `.separator` |
| Grays/Gray, Gray 2 … Gray 6 | `Color(uiColor: .systemGray)`, `.systemGray2` … `.systemGray6` |
| Grays/Black, Grays/White | `Color.black`, `Color.white` |
| Accents/<Colour>, and the Colors/<Colour> styles | `Color.red`, `.orange`, `.yellow`, `.green`, `.mint`, `.teal`, `.cyan`, `.blue`, `.indigo`, `.purple`, `.pink`, `.brown` |
| Labels - Vibrant, Fills - Vibrant, Separators/Vibrant, and the Vibrant Labels and Vibrant Fills styles | `.foregroundStyle(.primary)`, `.secondary`, `.tertiary`, `.quaternary` on content over a material or glass, which makes it vibrant |
| Overlays, Mode and Miscellaneous | none: they belong to system controls, which draw them |

### Materials

| Kit element (Materials page) | SwiftUI |
|---|---|
| Liquid Glass - Regular - Large, Medium, Small | `.glassEffect(.regular, in: <shape>)` |
| Liquid Glass - Clear | `.glassEffect(.clear, in: <shape>)` |
| Scroll Edge Effect - Soft, Hard | `.scrollEdgeEffectStyle(.soft, for: <edges>)`, `.hard` |

## Code rules

- A kit element becomes its native SwiftUI control; the guideline page's SwiftUI links name the API. Never redraw a
  system control from its layers.
- The status bar, home indicator and keyboard are drawn by the system: leave them out of the code.
- Custom parts get stacks, spacing and padding from `layout`, or from `inferredLayout` where a frame has no auto layout.
- Colours and fonts go through the tokens above wherever one exists, never as hex values or fixed sizes.

## Elements

Notes for single elements, such as which variant becomes which modifier, go here when a screen first uses the element.
