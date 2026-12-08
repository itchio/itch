import { ModalsState } from "common/types";

import { actions } from "common/actions";
import reducer from "common/reducers/reducer";

const initialState: ModalsState = [];

export default reducer<ModalsState>(initialState, (on) => {
  on(actions.openModal, (state, action) => {
    const modal = action.payload;
    // an id that is already open only moves to the top, as it is: its
    // widget is still mounted and may have changed it since it opened
    const open = state.find((m) => m.id === modal.id);
    return [open ?? modal, ...state.filter((m) => m.id !== modal.id)];
  });

  on(actions.updateModalWidgetParams, (state, action) => {
    const { id, widgetParams } = action.payload;
    return state.map((modal) => {
      if (modal.id === id) {
        return { ...modal, widgetParams };
      }
      return modal;
    });
  });

  on(actions.setModalUnclosable, (state, action) => {
    const { id, unclosable } = action.payload;
    return state.map((modal) => {
      if (modal.id === id) {
        return { ...modal, unclosable };
      }
      return modal;
    });
  });

  on(actions.modalClosed, (state, action) => {
    const { id } = action.payload;
    return state.filter((modal) => modal.id !== id);
  });
});
