import { actions } from "common/actions";
import { toPlainError } from "common/butlerd/errors";
import {
  AdoptInstallParams,
  AdoptInstallResponse,
  ClearBrowsingDataParams,
  ClearBrowsingDataResponse,
  ExploreJsonParams,
  ExploreJsonResponse,
  ManageCaveParams,
  ManageCaveResponse,
  PickManifestActionParams,
  PickManifestActionResponse,
  ManageGameParams,
  ManageGameResponse,
  PlanInstallParams,
  PlanInstallResponse,
  PrereqsStateParams,
  PrereqsStateResponse,
  SecretSettingsParams,
  SecretSettingsResponse,
  SteamShortcutsParams,
  SteamShortcutsResponse,
  SendFeedbackParams,
  ShowErrorParams,
  ShowErrorResponse,
  SwitchVersionCaveParams,
  SwitchVersionCaveResponse,
  TwoFactorInputParams,
  TwoFactorInputResponse,
  PushBuildParams,
  PushBuildResponse,
  ConfirmQuitParams,
  ConfirmQuitResponse,
  ViewChangelogParams,
  ViewChangelogResponse,
  GameCollectionsParams,
  GameCollectionsResponse,
  EditCollectionParams,
  EditCollectionResponse,
  ConfirmDeleteCollectionParams,
  ConfirmDeleteCollectionResponse,
  OrderCollectionGamesParams,
  OrderCollectionGamesResponse,
} from "common/modals/types";
import { Action, Modal, ModalBase, ModalUpdate } from "common/types";

interface TypedModalBase<Params> extends ModalBase {
  widgetParams: Params;
}

export interface TypedModal<Params, Response> extends Modal {
  widgetParams: Params;
  widget?: any;
  /** phantom type carrier, always undefined at runtime */
  __response?: Response;
  /** always assigned by make() */
  id: string;
}

interface TypedModalUpdateBase<Params> extends ModalUpdate {
  widgetParams: Partial<Params>;
}

export interface TypedModalUpdate<Params> extends TypedModalUpdateBase<Params> {
  /** phantom type carrier, always undefined at runtime */
  __params?: Params;
}

export type ModalWidgetSpec<Params, Response> = {
  params?: Params;
  response?: Response;
  key: string;
  action: (response: Response) => Action<any>;
  make: (base: TypedModalBase<Params>) => TypedModal<Params, Response>;
  update: (update: TypedModalUpdateBase<Params>) => TypedModalUpdate<Params>;
};

export type ModalWidgetProps<Params, Response> = {
  modal: TypedModal<Params, Response>;
  updatePayload: (response: Response) => void;
};

interface ModalWidgetFactories {
  [key: string]: (key: string) => ModalWidgetSpec<any, any>;
}

function showErrorWidget(uuid: () => string) {
  const factory = widget<ShowErrorParams, ShowErrorResponse>(uuid);
  return (key: string): ModalWidgetSpec<ShowErrorParams, ShowErrorResponse> => {
    const spec = factory(key);
    return {
      ...spec,
      make: (base) => {
        const { rawError } = base.widgetParams;
        return spec.make({
          ...base,
          widgetParams: {
            ...base.widgetParams,
            rawError: rawError ? toPlainError(rawError) : rawError,
          },
        });
      },
    };
  };
}

type WiredWidgets<T extends ModalWidgetFactories> = {
  [K in keyof T]: ReturnType<T[K]>;
};

function widget<Params, Response>(
  uuid: () => string
): (key: string) => ModalWidgetSpec<Params, Response> {
  return (key) => ({
    key,
    action: (payload) => actions.modalResponse(payload),
    make: (base) => {
      return {
        ...base,
        widget: key,
        __response: undefined,
        id: uuid(),
      };
    },
    update: (payload) => {
      return {
        ...payload,
        __params: undefined,
      };
    },
  });
}

function wireWidgets<T extends ModalWidgetFactories>(mws: T): WiredWidgets<T> {
  const res = {} as any;
  for (const k of Object.keys(mws)) {
    res[k] = mws[k](k);
  }
  return res as WiredWidgets<T>;
}

export const prepModals = (uuid: () => string) => {
  return wireWidgets({
    clearBrowsingData: widget<
      ClearBrowsingDataParams,
      ClearBrowsingDataResponse
    >(uuid),
    exploreJson: widget<ExploreJsonParams, ExploreJsonResponse>(uuid),
    manageGame: widget<ManageGameParams, ManageGameResponse>(uuid),
    manageCave: widget<ManageCaveParams, ManageCaveResponse>(uuid),
    planInstall: widget<PlanInstallParams, PlanInstallResponse>(uuid),
    adoptInstall: widget<AdoptInstallParams, AdoptInstallResponse>(uuid),
    prereqsState: widget<PrereqsStateParams, PrereqsStateResponse>(uuid),
    switchVersionCave: widget<
      SwitchVersionCaveParams,
      SwitchVersionCaveResponse
    >(uuid),
    secretSettings: widget<SecretSettingsParams, SecretSettingsResponse>(uuid),
    steamShortcuts: widget<SteamShortcutsParams, SteamShortcutsResponse>(uuid),
    showError: showErrorWidget(uuid),
    twoFactorInput: widget<TwoFactorInputParams, TwoFactorInputResponse>(uuid),
    sendFeedback: widget<SendFeedbackParams, void>(uuid),
    pushBuild: widget<PushBuildParams, PushBuildResponse>(uuid),
    gameCollections: widget<GameCollectionsParams, GameCollectionsResponse>(
      uuid
    ),
    editCollection: widget<EditCollectionParams, EditCollectionResponse>(uuid),
    confirmDeleteCollection: widget<
      ConfirmDeleteCollectionParams,
      ConfirmDeleteCollectionResponse
    >(uuid),
    orderCollectionGames: widget<
      OrderCollectionGamesParams,
      OrderCollectionGamesResponse
    >(uuid),

    pickManifestAction: widget<
      PickManifestActionParams,
      PickManifestActionResponse
    >(uuid),

    // dummy widgets

    sandboxBlessing: widget<
      {},
      {
        /** whether or not to install the sandbox */
        sandboxBlessing?: boolean;
      }
    >(uuid),

    naked: widget<{} | null, {}>(uuid),

    confirmQuit: widget<ConfirmQuitParams, ConfirmQuitResponse>(uuid),

    viewChangelog: widget<ViewChangelogParams, ViewChangelogResponse>(uuid),
  });
};

export const modalShape = prepModals(() => "");
