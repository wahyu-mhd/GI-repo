# Parents LMS design system

The interface uses a calm, editorial learning palette: deep ink for trust and
readability, learning teal for primary actions, and a warm sunrise accent for
attention and encouragement. The palette is defined once in `app/globals.css`
and consumed through semantic Tailwind utilities such as `bg-primary`,
`text-muted-foreground`, and `border-border`.

## Tokens

- `background` is the page canvas; `card` and `popover` are elevated surfaces.
- `foreground` is the main ink; `muted-foreground` is supporting copy.
- `primary` is reserved for the main action and active navigation state.
- `secondary` is for low-emphasis actions and supporting controls.
- `accent` highlights attention without competing with the primary action.
- `success`, `warning`, `info`, and `destructive` communicate state.
- `border`, `input`, and `ring` keep dividers, fields, and focus states
  consistent in both themes.

Light and dark mode change the token values, not component markup. Components
should use semantic utilities instead of literal colours or selectors that
rewrite unrelated descendants.

## Component usage

Use the primitives in `components/ui/` for shared interaction patterns:

- `Button` for actions; use `default` for the primary action, `secondary` or
  `outline` for supporting actions, `destructive` for irreversible actions,
  and `link` for text navigation.
- `Card` for grouped content. Use `CardHeader`, `CardTitle`,
  `CardDescription`, `CardContent`, and `CardFooter` to preserve hierarchy.
- `Input`, `Textarea`, and `Select` for fields. Pair each field with a
  `Label`, and allow the component focus ring to communicate keyboard focus.
- `Badge` for compact status. Use `success`, `warning`, `info`, or
  `destructive` when the status has meaning beyond simple categorisation.
- `Dialog` for focused decisions or short forms. Keep the title and
  description present so the modal remains understandable to assistive tech.

## Layout rhythm

The base radius is `0.75rem`; controls use a slightly tighter radius while
cards and dialogs use the larger `rounded-2xl` surface treatment. Use a
4-point spacing rhythm (`gap-2`, `gap-4`, `gap-6`, and `p-6`) and reserve
strong shadows for elevated surfaces or modal content.

When adding a new component, extend the semantic tokens or a reusable
primitive before adding page-specific colour rules.
