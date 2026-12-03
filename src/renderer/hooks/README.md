# Renderer component conventions

Components are function components with hooks. The only class is the
error boundary in `scenes/HubScene/Meats/Meat.tsx`, since React has no hook
for catching render errors.

`pages/PreferencesPage`, `pages/GamePage.tsx` and
`modal-widgets/ConfirmQuit.tsx` are good examples to copy.

## Shape of a component

```tsx
interface Props {
  name: string;
}

const Thing = ({ name }: Props) => {
  const dispatch = useAppDispatch();
  const pkg = useAppSelector((rs) => rs.broth.packages[name]);
  const [expanded, setExpanded] = useState(false);

  const onClick = () => setExpanded((expanded) => !expanded);

  return <button onClick={onClick}>{pkg.version}</button>;
};

export default Thing;
```

- Arrow function, `Props` interface above it, default export at the bottom.
- Constants and pure helpers go at module scope, not inside the component.
- Split a big render into small components in the same file, not
  `renderFoo()` helpers.
- Handlers are plain functions. Reach for `useCallback`/`useMemo` only when
  something downstream depends on the identity.
- Use `React.memo` only where it matters: rows in a list, or a component
  with an expensive subtree.

## Which hook

| For                         | Hook                                               |
| --------------------------- | -------------------------------------------------- |
| Reading and updating state  | `useAppSelector`, `useAppDispatch` (`hooks/redux`) |
| Translated strings          | `useIntl()` from react-intl                        |
| Reacting to store actions   | `useWatcher()`                                     |
| State at the time of a call | `useStore()` from react-redux                      |

## Store

- One `useAppSelector` per value. Select the smallest thing you need, not a
  whole slice like `rs.system`.
- A selector must return the same reference for the same state. Don't build
  objects or arrays in it, and watch out for `NaN`.
- The id of the tab a component is in: `useTab()`.
- Tab state: `useAppSelector((rs) => ambientTab(rs, { tab }).location)`.
- The logged-in profile: `useProfile()`.
- Tab actions use the helpers in `helpers/tab-utils`:
  `dispatchTabPageUpdate({ tab, dispatch }, { label })`.

## butlerd

```tsx
const { loading, error, result } = useButlerd(messages.FetchGame, { gameId });
```

- `result` is undefined until the first fetch succeeds, and keeps the last
  good value while refetching. That includes after params change, so give
  the component a `key` if showing the previous result would be wrong.
- The component decides what loading and errors look like. For the plain
  case use `basics/LoadingState` and `basics/ErrorState`:
  `if (loading) return <LoadingState />`.
- Pass a page's `sequence` to refetch fresh on reload.
- `onResult` is for side effects like setting the tab label.
- Hooks can't be called conditionally. When a param might be missing, check
  it in the parent and render a child that takes it as a required prop
  (see `GamePage`).
