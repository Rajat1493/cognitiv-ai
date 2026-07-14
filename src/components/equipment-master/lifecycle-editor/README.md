# Lifecycle Template Editor — for QbDVision platform-ui

A React + SCSS implementation of **Stories #1B, #1D, #1E** of the
"Equipment & Materials Manager" epic: the **Lifecycle Template Editor**.

## What's in here

```
lifecycle-editor/
├── LifecycleTemplateEditor.jsx       ← top-level component (mount this)
├── LifecycleTemplateEditor.module.scss
├── api/
│   └── lifecycleApi.js                ← mock service — REPLACE WITH REAL API
├── hooks/
│   ├── useDraft.js                    ← load / save / publish / discard / archive
│   ├── useValidation.js               ← rules + auto-generated warnings
│   └── useStateDiagramLayout.js       ← dagre auto-layout for the diagram
└── components/
    ├── Tokens.module.scss             ← design tokens (colors, type, spacing)
    ├── EditorHeader.jsx               ← back, title, dirty state, save/publish/archive
    ├── ValidationBanner.jsx           ← warnings list with jump-to-element
    ├── StatesPanel.jsx                ← list of states + initial-state radio
    ├── PropertiesPanel.jsx            ← list of equipment properties
    ├── TransitionsPanel.jsx           ← list of transition cards
    ├── TransitionCard.jsx             ← from→to chips, expiry, inputs, forms-launched
    ├── TransitionMiniDiagram.jsx      ← inline svg preview per card
    ├── PublishDialog.jsx              ← reason + e-signature (Story #1B AC6)
    ├── ArchiveDialog.jsx              ← archive/reactivate friction (Story #1D)
    ├── StateDiagramModal.jsx          ← read-only SVG viz (Story #1E)
    └── ConfirmDialog.jsx              ← discard / unsaved-close prompts
```

## Mounting it

```jsx
import LifecycleTemplateEditor from './lifecycle-editor/LifecycleTemplateEditor.jsx';

<LifecycleTemplateEditor
  templateId={template.id}
  equipmentClass={{ id: 'EQ-CLEAN-V60', name: 'Clean-in-Place Vessel' }}
  currentRole={user.role}        // must be "TENANT_ADMIN"
  onClose={() => router.back()}
/>
```

## Wiring up real APIs

`api/lifecycleApi.js` is a mock — swap it for real calls. The component layer
is pure: hooks call into the API module and the API module returns shapes
documented at the top of the file.

Endpoints expected (see PRD §2.1.4 and §2.1.7):

- `GET /api/lifecycle-templates/:id`               → `{ template, draft? }`
- `PUT /api/lifecycle-templates/:id/draft`         → save draft (optimistic locking)
- `POST /api/lifecycle-templates/:id/publish`      → publish (requires reason + e-sig)
- `DELETE /api/lifecycle-templates/:id/draft`      → discard
- `POST /api/lifecycle-templates/:id/archive`      → archive
- `POST /api/lifecycle-templates/:id/reactivate`   → reactivate
- `GET /api/form-templates`                        → list of templates that can be launched

The mock seeds a sample CIP-vessel lifecycle (Available → In-Use → Cleaning →
Available, with a 24h Cleaning-expiry transition) so the demo is interesting.

## Design system alignment

All visual tokens come from `lifecycle-editor/components/Tokens.module.scss`,
which is mapped 1:1 to `platform-ui/colors_and_type.css`:

- Primary `#008aad` (QbD teal) for headers, focused states, and primary buttons
- Functional state colors (`success-bg`, `warn-bg`, `error-bg`) for chips and banners
- Roboto type stack (Roboto, Roboto Condensed) at the existing font-size scale
- 4-px spacing rhythm, 4 / 6 / 12-px radii, three-stop shadow scale
- All cards/panels follow the standard `surface` + `divider` + `shadow-1` recipe

If your codebase exposes these as CSS custom properties already, delete
`Tokens.module.scss` and the rest of the styles will inherit the host values.

## Validation rules (Story #1B AC5)

`useValidation.js` runs synchronously on every payload change and produces
non-blocking warnings. The server is the source of truth for hard errors at
publish time.

| Rule | Severity |
|---|---|
| Exactly one initial state | ERROR if 0 / >1 |
| No orphan states (no incoming, not initial) | WARNING |
| Dead-end states (no outgoing transitions) | WARNING |
| Transition references unknown state | ERROR |
| Duplicate state codes / property codes / transition names | ERROR |
| Property `expiry-with-transition` references unknown transition | ERROR |
| Form-launch references unknown form template | WARNING |

Click any warning row to jump and pulse-highlight the offending field.

## Permissioning (Story #1B AC7)

Only `TENANT_ADMIN` can open the editor. All other roles render an
"Access denied" message via the early return in `LifecycleTemplateEditor.jsx`.
The mock backend additionally enforces this on save / publish / archive.

## Demo

`Demo.html` is a self-contained showcase you can open in the browser. It
inlines the components so you can preview the design without bootstrapping
the full app.
