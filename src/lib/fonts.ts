import localFont from "next/font/local";

/** Drawn from the Written Dearly wordmark by scripts/build-display-font.py. */
export const dearlyDisplay = localFont({
  src: "../fonts/written-dearly-display.ttf",
  weight: "400",
  variable: "--font-dearly",
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Arial Narrow", "Segoe UI", "sans-serif"],
});

/** The landing page's original editorial serif, used by the embossed hero. */
export const editorialSerif = localFont({
  src: "../../public/fonts/awesome-serif-desktop-fonts/Awesome Serif Desktop Fonts/Regular Fonts/Regular/AwesomeSerif-LightRegular.otf",
  weight: "400",
  variable: "--font-editorial",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});
export const editorialItalic = localFont({
  src: "../../public/fonts/awesome-serif-desktop-fonts/Awesome Serif Desktop Fonts/Regular Fonts/Italic/AwesomeSerifItalic-LightReg.otf",
  weight: "400",
  style: "italic",
  variable: "--font-editorial-italic",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});
