# Material 3 Design Kit

How Google's Material 3 kit becomes Jetpack Compose (`androidx.compose.material3`). Read from the kit and checked against
Android's reference on December 30, 2026.

## The file

- The kit is Google's [Material 3 Design Kit](https://www.figma.com/community/file/1035203688168086460), or a copy of it.
- One page per component. A name with **(baseline)** is the look before Material 3 Expressive, kept for apps that haven't
  moved: draw and build new screens with the one without it.
- `Building Blocks/…` build the others, and `XR/…` are for headsets: code has no component of its own for the first.

## Linking

- Nearly every component links its guideline page on m3.material.io, which only a browser can read. Its page about the code is plain Markdown:
  `https://developer.android.com/develop/ui/compose/components/<name>.md.txt`, with the names app-bars, badges, bottom-sheets,
  button, card, carousel, checkbox, chip, datepickers, dialog, divider, drawer, icon-button, menu, navigation-bar,
  navigation-rail, progress, radio-button, scaffold, search-bar, segmented-button, slider, snackbar, switch, tabs,
  time-pickers, tooltip.
- For the parameters: `https://developer.android.com/reference/kotlin/androidx/compose/material3/package-summary`.

## Tokens

### Colours

Variables `Schemes/<Name>` and colour styles `M3/sys/light/<name>`, `M3/sys/dark/<name>` are properties of
`MaterialTheme.colorScheme`, so one name serves light and dark:

| Kit | Compose |
|---|---|
| `Schemes/Primary`, `Schemes/On Primary Container` … | `colorScheme.primary`, `.onPrimaryContainer` … |
| `Schemes/Surface Container Low` … `Highest`, `Surface Dim`, `Surface Bright` | `.surfaceContainerLow` … `.surfaceContainerHighest`, `.surfaceDim`, `.surfaceBright` |
| `Schemes/Inverse On Surface`, `Schemes/Outline Variant` | `.inverseOnSurface`, `.outlineVariant` |
| `Schemes/Shadow`, `State Layers/…`, `Add-ons/…` | none: shadows and pressed states come with the components |

The other modes (Pink LT, Green DT, High Contrast …) are themes: the app's `ColorScheme` holds one, never the single layer.

### Text styles

`M3/<role>/<size>` is `MaterialTheme.typography.<role><Size>`: `M3/body/large` is `bodyLarge`, and with `-emphasized`
`bodyLargeEmphasized`. Roles: display, headline, title, body, label. Sizes: large, medium, small.

### Corners

| Kit variable | Compose |
|---|---|
| `Corner/Extra-small`, `Small`, `Medium`, `Large`, `Extra-large` | `MaterialTheme.shapes.extraSmall`, `.small`, `.medium`, `.large`, `.extraLarge` |
| `Corner/Large-increased`, `Extra-large-increased`, `Extra-extra-large` | `.largeIncreased`, `.extraLargeIncreased`, `.extraExtraLarge` |
| `Corner/None`, `Corner/Full` | `RectangleShape`, `CircleShape` |
| the Shape page (cookies, clovers, Arch, Boom …) | `MaterialShapes.Cookie9Sided.toShape()`, `.Clover4Leaf`, `.Arch`, `.Boom` … |

### Elevation

The effect styles `M3/Elevation Light/1` to `5` are 1, 3, 6, 8 and 12 dp. Components bring theirs; a plain `Surface` takes
it as `shadowElevation`.

## Components

| Kit | Compose |
|---|---|
| Button; - tonal, - elevated, - outline, - text | `Button`; `FilledTonalButton`, `ElevatedButton`, `OutlinedButton`, `TextButton` |
| Toggle button; the same suffixes | `ToggleButton`; `FilledTonalToggleButton`, `ElevatedToggleButton`, `OutlinedToggleButton` |
| Icon button (filled); - tonal, - outline, - standard | `FilledIconButton`; `FilledTonalIconButton`, `OutlinedIconButton`, `IconButton` |
| Icon button togglable; the same suffixes | `FilledIconToggleButton`; `FilledTonalIconToggleButton`, `OutlinedIconToggleButton`, `IconToggleButton` |
| Split button, FAB menu | `SplitButtonLayout`, `FloatingActionButtonMenu` with `ToggleFloatingActionButton` |
| Standard and Connected button group | `ButtonGroup`; connected, a `Row` of toggle buttons with `ButtonGroupDefaults.connectedLeadingButtonShapes()` and its siblings |
| Segmented button | `SingleChoiceSegmentedButtonRow`, `MultiChoiceSegmentedButtonRow` with `SegmentedButton` |
| FAB: Default, Medium, Large | `FloatingActionButton`, `MediumFloatingActionButton`, `LargeFloatingActionButton` |
| Extended FAB: Small, Medium, Large | `SmallExtendedFloatingActionButton`, `MediumExtendedFloatingActionButton`, `LargeExtendedFloatingActionButton` |
| App bar: Small, Small-centered, Medium, Large, Search | `TopAppBar`, `CenterAlignedTopAppBar`, `MediumFlexibleTopAppBar`, `LargeFlexibleTopAppBar`, `AppBarWithSearch`; On-scroll comes from a `scrollBehavior` |
| Bottom app bar, Toolbar | `BottomAppBar`; `HorizontalFloatingToolbar`, `VerticalFloatingToolbar`, and docked, `FlexibleBottomAppBar` |
| Navigation bar, rail, rail expanded, drawer | `ShortNavigationBar`, `WideNavigationRail`, the same with an expanded state, `ModalNavigationDrawer` |
| Badges | `BadgedBox` around the icon, with a `Badge`; Small is one without content |
| Cards: Filled, Elevated, Outlined | `Card`, `ElevatedCard`, `OutlinedCard` |
| Carousel: Multi-browse, Uncontained, Center-aligned hero | `HorizontalMultiBrowseCarousel`, `HorizontalUncontainedCarousel`, `HorizontalCenteredHeroCarousel` |
| Checkboxes, Radio, Switch | `Checkbox`, Indeterminate `TriStateCheckbox`; `RadioButton`; `Switch`, its icon as `thumbContent` |
| Chips: Assistive, Filter, Input, Suggestion | `AssistChip`, `FilterChip`, `InputChip`, `SuggestionChip`; Elevated `ElevatedAssistChip` and so on |
| Date pickers: Docked, Modal, Range | `DatePicker`, in a `DatePickerDialog`, `DateRangePicker` |
| Time pickers: Dial, Input, Scroll field | `TimePicker`, `TimeInput`, `ScrollField`, in a `TimePickerDialog` |
| Dialogs | `AlertDialog`; with a list or other content, `BasicAlertDialog` |
| Dividers | `HorizontalDivider`, `VerticalDivider`; the insets are padding |
| List, List item | `ListItem` in a `LazyColumn`; Segmented is `SegmentedListItem`, Swipe a `SwipeToDismissBox` around it |
| Progress: Flat, Wave; Loading | `LinearProgressIndicator`, `CircularProgressIndicator`; `LinearWavyProgressIndicator`, `CircularWavyProgressIndicator`; `LoadingIndicator`, with a container `ContainedLoadingIndicator` |
| Menu; with a text field | `DropdownMenuPopup` with `DropdownMenuGroup`, baseline `DropdownMenu` with `DropdownMenuItem`; `ExposedDropdownMenuBox` |
| Search bar; docked, full-screen | `SearchBar`; `ExpandedDockedSearchBar`, `ExpandedFullScreenSearchBar` |
| Bottom sheet, modal | `BottomSheetScaffold`, `ModalBottomSheet`. A side sheet has no component |
| Sliders: Standard, Range; Centered; Vertical | `Slider`, `RangeSlider`; `SliderDefaults.CenteredTrack` as the track; `VerticalSlider` |
| Snackbar | `Snackbar`, shown by a `SnackbarHost` |
| Tabs: Primary, Secondary, Scrollable | `PrimaryTabRow`, `SecondaryTabRow` with `Tab`, `LeadingIconTab`; `PrimaryScrollableTabRow`, `SecondaryScrollableTabRow` |
| Text field: Filled, Outlined | `TextField`, `OutlinedTextField`; Error is `isError` |
| Tooltips | `TooltipBox` with a `PlainTooltip` or `RichTooltip` |

## Code rules

- **State** is never drawn: Hovered, Focused, Pressed and Dragged come with the component, Disabled is `enabled = false`.
- **Sizes** of buttons: Small is the default. The others take their height from `ButtonDefaults`, and the rest follows it:
  `val size = ButtonDefaults.MediumContainerHeight`, then `Modifier.heightIn(size)`, `ButtonDefaults.contentPaddingFor(size)`,
  `ButtonDefaults.shapesFor(size)`, `ButtonDefaults.textStyleFor(size)`. XSmall, Large and XLarge are `ExtraSmallContainerHeight`,
  `LargeContainerHeight`, `ExtraLargeContainerHeight`. Icon buttons have `IconButtonDefaults.mediumContainerSize()` and its siblings.
- **Type Square** is `ButtonDefaults.squareShape`; Round is the default.
- Parts of Material 3 Expressive may ask for `@OptIn(ExperimentalMaterial3ExpressiveApi::class)`: add it when the compiler does.
- The page's frame is a `Scaffold`: app bar, navigation bar, FAB and snackbar go into its slots, never into a `Column`.
- Never redraw a component from its layers. Own parts get colours, texts and corners from the tokens above, not from hex values.
