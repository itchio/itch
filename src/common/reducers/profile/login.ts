import { ProfileLoginState } from "common/types";
import { actions } from "common/actions";
import reducer from "common/reducers/reducer";

const initialState: ProfileLoginState = {
  blockingOperation: null,
};

export default reducer<ProfileLoginState>(initialState, (on) => {
  on(actions.initiateOAuthLogin, (state, action) => {
    return {
      ...state,
      error: undefined,
      oauthURL: undefined,
    };
  });

  on(actions.oauthURLGenerated, (state, action) => {
    return {
      ...state,
      oauthURL: action.payload.url,
    };
  });

  on(actions.cancelOAuthLogin, (state, action) => {
    return {
      ...state,
      error: undefined,
      oauthURL: undefined,
    };
  });

  on(actions.attemptLogin, (state, action) => {
    return {
      ...state,
      // an exchange uses up the browser step
      oauthURL: undefined,
      blockingOperation: {
        icon: "heart-filled",
        message: ["login.status.login"],
      },
    };
  });

  on(actions.loginFailed, (state, action) => {
    const { error, username } = action.payload;

    return {
      ...initialState,
      error,
      blockingOperation: null,
      lastUsername: username,
      // a failure before any attempt leaves the browser step waiting
      oauthURL: state.oauthURL,
    };
  });

  on(actions.loginSucceeded, (state, action) => {
    return initialState;
  });

  on(actions.loggedOut, (state, action) => {
    return initialState;
  });
});
