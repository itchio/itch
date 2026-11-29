import { MeatProps } from "renderer/scenes/HubScene/Meats/types";

// itch://crashy, for testing the error boundary around pages
const CrashyPage = (_props: MeatProps): JSX.Element | null => {
  throw new Error("Just testing error boundaries");
};

export default CrashyPage;
