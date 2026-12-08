import "electron";

declare global {
  namespace React {
    interface WebViewHTMLAttributes<T> extends HTMLAttributes<T> {
      allowFullScreen?: boolean;
      allowpopups?: boolean;
      autoFocus?: boolean;
      autosize?: boolean;
      blinkfeatures?: string;
      disableblinkfeatures?: string;
      disablewebsecurity?: boolean;
      guestinstance?: string;
      httpreferrer?: string;
      nodeintegration?: boolean;
      partition?: string;
      preload?: string;
      src?: string;
      useragent?: string;
      webpreferences?: string;
    }
  }
}
