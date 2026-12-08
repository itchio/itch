import { Action } from "common/types";

function derived<T>(
  reducer: (state: T | undefined, action: Action<any>) => T,
  derivedReducer: (state: any) => any
): (state: T | undefined, action: Action<any>) => T {
  return (state: T | undefined, action: Action<any>) => {
    const reducerFields = reducer(state, action);
    if (reducerFields === state) {
      // nothing changed, and state already has its derived fields
      return state;
    }
    if (state) {
      return {
        ...reducerFields,
        ...derivedReducer(reducerFields),
      };
    } else {
      return reducerFields;
    }
  };
}

export default derived;
