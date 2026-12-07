import { createGlobalStyle, themeVars } from "renderer/styles";

// the rest of the global styles are plain css, see index.css
export default createGlobalStyle`
    :root {
      ${themeVars}
    }
`;
