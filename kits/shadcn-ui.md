# shadcn/ui kit (Obra Studio, Community Edition)

How Obra's free shadcn/ui kit becomes shadcn/ui code. Read against version 2.5.1 of the kit, "Nova", and shadcn's own
Nova components of December 30, 2026.

## The file

- The kit is [shadcn ui kit community edition](https://www.figma.com/community/file/1514746685758799870) by Obra Studio
  (CC BY 4.0), or a copy of it.
- One page per component. A page called "… PRO ONLY" is empty here: it belongs to the paid kit. The code has those
  components all the same (Sheet, Sidebar, Slider, Calendar and so on).
- Its look is shadcn's **Nova** style: `"style": "radix-nova"` or `"base-nova"` in the project's `components.json`. In a
  project with another style, take the component and its variant from here, never the sizes.
- Parts whose names begin with `.` build the others: code has no component of its own for them.

## Linking

- Only the accordion carries a documentation link. For the rest, the page is
  `https://ui.shadcn.com/docs/components/radix/<name>.md`, or `/base/` in a `base-` project, with the name as in the code
  below: `alert-dialog`, `dropdown-menu`, `input-group`, `radio-group`.
- `npx shadcn@latest view @shadcn/<name>` shows a component's files, `npx shadcn@latest add <name>` installs it.

## Tokens

### Colours

The variables in `shadcn colors` carry shadcn's names, with spaces: `general/muted foreground` is `text-muted-foreground`.

| Kit variable | Tailwind |
|---|---|
| `general/<name>`: background, foreground, primary, secondary, accent, muted, destructive, border, input, card, popover, and their "… foreground" | `bg-<name>`, `text-<name>`, `border-<name>` |
| `focus/ring` | `ring-ring`; the components bring it |
| `focus/ring error` | none: `aria-invalid` brings it |
| `sidebar/<name>` | `bg-sidebar`, `text-sidebar-foreground`, `bg-sidebar-accent` … |
| `chart colors/chart 1` … `chart 5` | `bg-chart-1` … `bg-chart-5` |
| `alpha/black/…/alpha-5`, `alpha/white/…` | `bg-black/5`, `bg-white/10` |
| `theme/…`, `tw-raw/red/600` | the colours behind the tokens: `bg-red-600` only where a layer uses one directly |

The kit has the light mode alone. Code written with the tokens has the dark one too.

### Corners, spacing, shadows

- `border radii`: `radius-sm` to `radius-4xl` are `rounded-sm` to `rounded-4xl`, and `radius-full` is `rounded-full`. The
  base, `radius-lg`, is 10 px, as `--radius: 0.625rem`. The kit's `radius-2xl` is 16 px, the code's 18: keep the class.
- `spacing`: the pixels by four are Tailwind's number, so `md`, 16 px, is `4` (`p-4`, `gap-4`), and 10 px is `2.5`.
- Effect styles `shadow-2xs` to `shadow-2xl` are the classes of the same names.

### Text styles

| Kit style | Tailwind |
|---|---|
| paragraph large | `text-lg` |
| paragraph | `text-base` |
| paragraph small | `text-sm` |
| paragraph mini | `text-xs` |
| … /medium, … /bold | `font-medium`, `font-semibold` |
| monospace, monospace small, monospace mini | `font-mono`, with `text-base`, `text-sm`, `text-xs` |
| heading 1, 2, 3, 4 | `text-[40px]/[40px] tracking-[-1.5px]`, `text-[26px]/[26px] tracking-[-1px]`, `text-[22px]/[26.4px] tracking-[-0.5px]`, `text-lg/[21.6px]`, each `font-medium` |
| caption | `text-[13px]/[20.5px] tracking-[1px] uppercase` |

The fonts are Geist and Geist Mono. In a project with other fonts, keep the project's.

### Icons

Every icon is a component `Lucide / <name>`: `Lucide / chevron-down` is `ChevronDownIcon` from `lucide-react`.

## Components

| Kit | Code |
|---|---|
| Button | `<Button variant size>`. Variant: Primary `default`, the others by their names in small letters. Size: Extra small `xs`, Small `sm`, Default none, Large `lg`. An icon in it gets `data-icon="inline-start"` or `"inline-end"`; Show spinner is `<Spinner data-icon="inline-start" />` |
| Icon Button | `<Button size>`: Extra small `icon-xs`, Small `icon-sm`, Default `icon`, Large `icon-lg`, with an `aria-label` |
| Accordion | `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`. Line is the code's own look, Bordered needs borders by `className` |
| Alert | `Alert` with `AlertTitle`, `AlertDescription`; Error is `variant="destructive"`, Show Button is `AlertAction` |
| Alert Dialog | `AlertDialog`; Small is `size="sm"` on `AlertDialogContent`, the decorative icon is `AlertDialogMedia`, Destructive is `variant="destructive"` on `AlertDialogAction` |
| Avatar | `Avatar` with `size="sm"`, none or `"lg"`; Placeholder is `AvatarFallback`, With Status Badge and With Icon are `AvatarBadge`, Stack is `AvatarGroup`, its count `AvatarGroupCount` |
| Badge | `<Badge variant>`: Primary is `default` |
| Breadcrumb | `Breadcrumb`, `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`; the active one is `BreadcrumbPage` |
| Card | `Card` with `CardHeader`, `CardContent`, `CardFooter`; put the slots' own content into them |
| Checkbox, Radio, Switch | `Checkbox`, `RadioGroup` with `RadioGroupItem`, `Switch` (Small is `size="sm"`). Indeterminate is `checked="indeterminate"` |
| … Group | the control beside its `FieldLabel` in a `<Field orientation="horizontal">`; Line 2 is `FieldDescription` |
| Rich … Container | a choice card: a `FieldLabel` around the whole `Field` |
| Dialog | `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogFooter`. Desktop and Mobile are one component; "Close only" is `DialogContent`'s own close button |
| Dropdown Menu | `DropdownMenu` and its items: Checkbox and Radio decorations are `DropdownMenuCheckboxItem` and `DropdownMenuRadioItem`, Group Label is `DropdownMenuLabel`, Destructive is `variant="destructive"`, Indented is `inset` |
| Vertical Field, Horizontal Field | `<Field orientation>` with `FieldLabel`, `FieldDescription`, `FieldError`; Error is `data-invalid` on the `Field` and `aria-invalid` on the control |
| Input | `Input`; with a decoration, prepended or appended text, `InputGroup` with `InputGroupInput` and `InputGroupAddon` (`InputGroupText` for text) |
| Kbd, kbd combo | `Kbd`, several in a `KbdGroup` |
| Pagination | `Pagination`, `PaginationContent`, `PaginationItem`, `PaginationLink` (`isActive`), `PaginationEllipsis` |
| Select & Combobox | `Select` with `SelectTrigger` (Small is `size="sm"`); with a search field, or as Multi Combobox, `Combobox`, whose tags are `ComboboxChip` |
| Separator | `Separator`; Vertical is `orientation="vertical"`, Spacing is margin around it |
| Spinner | `Spinner`; Small is `className="size-3"` |
| Table | `Table`, `TableHeader`, `TableRow`, `TableHead`, `TableBody`, `TableCell`; Right is `className="text-right"` |
| Tabs | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`; segmented is the code's own look |
| Textarea, Label, Aspect Ratio | the components of the same names |
| Tooltip | `Tooltip`, `TooltipTrigger`, `TooltipContent` with `side` |
| Backdrop, Decorative Icon | Obra's own: the overlay comes with each dialog, the icon is a `div` with the tokens |

## Code rules

- **State** is never a prop: Hover, Focus, Active and Disabled show what the component does by itself (`disabled`,
  `aria-invalid`). Draw nothing for them.
- **Sizes the code doesn't have**: Large inputs and selects (36 px) and Large tabs get `className="h-9"`. The kit's Extra
  small is 22 px high, the code's `xs` 24: keep the code's.
- A dropdown item of type Accent has no variant in code: it is the highlighted state.
- The purple **slots** mark where content goes. Read what stands in them, never build the slot itself.
- Never redraw a component from its layers: install it, set the variant, and lay it out with `gap-*` and the tokens.
